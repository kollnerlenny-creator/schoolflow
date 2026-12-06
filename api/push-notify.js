import {
  hasServiceAccountEnv,
  parseServiceAccount,
  getGoogleAccessToken,
  verifyFirebaseIdToken,
  firestoreGetDoc,
  firestoreListCollection,
  firestoreSetDoc,
  firestorePatchFields,
  firestoreDeleteDoc,
  extractTokensFromConfig,
  sendFcmWebPush,
  sendPushToUserConfig,
} from './_fcm.js';
import {
  getClientIp,
  checkRateLimit,
  isSafePublicHttpsUrl,
  stripHeaderControlChars,
} from './_rate-limit.js';
import {
  isAdminEmailAddress,
  hasAnyAdminFlag,
  isAdminDocRecord,
  isTrueAdminAccountDoc,
  isStaleTestAdminProfile,
  isCallerAdmin,
} from './_admin-auth.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ipLimit = checkRateLimit(`push:ip:${getClientIp(req)}`, { maxAttempts: 60, windowMs: 300_000 });
  if (!ipLimit.allowed) {
    res.setHeader('Retry-After', String(ipLimit.retryAfterSec));
    return res.status(429).json({ error: 'RATE_LIMITED' });
  }

  const sa = parseServiceAccount();
  if (!sa) {
    if (hasServiceAccountEnv()) {
      return res.status(503).json({
        error: 'PUSH_SERVER_INVALID_JSON',
        message: 'FIREBASE_SERVICE_ACCOUNT_JSON ist gesetzt, aber ungültig. Bitte kompletten Inhalt der Firebase-.json-Datei unverändert einfügen.',
      });
    }
    return res.status(503).json({
      error: 'PUSH_SERVER_NOT_CONFIGURED',
      message: 'FIREBASE_SERVICE_ACCOUNT_JSON fehlt noch in den Server-Umgebungsvariablen.',
    });
  }

  const authHeader = String(req.headers?.authorization || '');
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!idToken) {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }

  let caller;
  try {
    caller = await verifyFirebaseIdToken(idToken, sa.project_id);
  } catch (err) {
    return res.status(401).json({ error: 'INVALID_TOKEN', message: err?.message || 'Ungültige Anmeldung' });
  }

  const uidLimit = checkRateLimit(`push:uid:${caller.uid}`, { maxAttempts: 30, windowMs: 300_000 });
  if (!uidLimit.allowed) {
    res.setHeader('Retry-After', String(uidLimit.retryAfterSec));
    return res.status(429).json({ error: 'RATE_LIMITED' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const action = String(body.action || '');
  const envPublicUrl = String(process.env.APP_PUBLIC_URL || '').trim().replace(/\/+$/, '');
  const reqHost = String(req.headers?.['x-forwarded-host'] || req.headers?.host || '').split(',')[0].trim();
  const validHostFormat = /^[a-z0-9.-]+(:[0-9]{1,5})?$/i.test(reqHost);
  const safeOriginLink = (envPublicUrl && isSafePublicHttpsUrl(envPublicUrl))
    ? `${envPublicUrl}/`
    : (validHostFormat && isSafePublicHttpsUrl(`https://${reqHost}`) ? `https://${reqHost}/` : '/');

  try {
    const accessToken = await getGoogleAccessToken(sa);
    const projectId = sa.project_id;

    if (action === 'test') {
      const targetToken = typeof body.targetToken === 'string' ? body.targetToken.trim() : '';
      const rawDelay = Number(body.delayMs || 0);
      const delayMs = Number.isFinite(rawDelay) ? Math.max(0, Math.min(6000, Math.round(rawDelay))) : 0;

      const config = await firestoreGetDoc(projectId, accessToken, `users/${caller.uid}/settings/config`);
      const savedTokens = extractTokensFromConfig(config);
      if (!targetToken && savedTokens.length === 0) {
        return res.status(400).json({
          error: 'NO_DEVICE_TOKEN',
          message: 'Kein Push-Token für dieses Gerät gespeichert.',
        });
      }

      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }

      const payload = {
        title: 'Schooly Sperrbildschirm-Push aktiv',
        body: 'Benachrichtigungen funktionieren auch bei geschlossener App.',
        tag: `sf-test-${Date.now()}`,
        link: safeOriginLink,
        data: { type: 'test_push' },
      };

      if (targetToken) {
        if (targetToken.length > 4096) {
          return res.status(400).json({ error: 'INVALID_TOKEN_FORMAT' });
        }
        if (!savedTokens.includes(targetToken)) {
          return res.status(403).json({
            error: 'FORBIDDEN_TOKEN',
            message: 'Dieses Push-Token ist nicht für deinen Account registriert.',
          });
        }
        const singleRes = await sendFcmWebPush(projectId, accessToken, targetToken, payload);
        if (!singleRes.ok) {
          return res.status(502).json({
            error: 'PUSH_DELIVERY_FAILED',
            message: `Zustellung an dieses Gerät fehlgeschlagen (${singleRes.error || 'unbekannt'}). Bitte Push aus- und wieder einschalten.`,
          });
        }
        return res.status(200).json({ ok: true, sent: 1, deviceTargeted: true });
      }

      const pushRes = await sendPushToUserConfig(projectId, accessToken, caller.uid, config, payload);
      if (pushRes.sent === 0) {
        return res.status(502).json({
          error: 'PUSH_DELIVERY_FAILED',
          message: 'Zustellung an das Gerät fehlgeschlagen. Bitte Push einmal aus- und wieder einschalten.',
        });
      }
      return res.status(200).json({ ok: true, sent: pushRes.sent });
    }

    if (action === 'friend_event') {
      const targetUid = String(body.targetUid || '').trim();
      const eventType = String(body.eventType || '').trim();
      const validUidRe = /^[A-Za-z0-9_-]{6,128}$/;
      if (
        !validUidRe.test(targetUid) ||
        !validUidRe.test(caller.uid) ||
        targetUid === caller.uid ||
        (eventType !== 'friend_request' && eventType !== 'friend_accepted')
      ) {
        return res.status(400).json({ error: 'INVALID_PARAMS' });
      }

      // Verify server-side that the caller actually wrote the matching friend notification document
      const notifId = eventType === 'friend_request' ? `fr_${caller.uid}` : `fa_${caller.uid}`;
      const notifDoc = await firestoreGetDoc(projectId, accessToken, `users/${targetUid}/notifications/${notifId}`);
      if (!notifDoc || notifDoc.fromUid !== caller.uid || notifDoc.type !== eventType) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }

      const targetConfig = await firestoreGetDoc(projectId, accessToken, `users/${targetUid}/settings/config`);
      if (!targetConfig || extractTokensFromConfig(targetConfig).length === 0) {
        return res.status(200).json({ ok: true, skipped: true, reason: 'target_no_push_token' });
      }

      const senderName = stripHeaderControlChars(notifDoc.fromName || 'Jemand').slice(0, 60) || 'Jemand';
      const pushPayload = eventType === 'friend_request'
        ? {
            title: 'Neue Freundschaftsanfrage',
            body: `${senderName} möchte dich auf Schooly hinzufügen.`,
            tag: `sf-fr-${caller.uid}`,
            link: safeOriginLink,
            data: { type: 'friend_request', fromUid: caller.uid },
          }
        : {
            title: 'Freundschaftsanfrage angenommen',
            body: `${senderName} und du seid jetzt auf Schooly befreundet.`,
            tag: `sf-fa-${caller.uid}`,
            link: safeOriginLink,
            data: { type: 'friend_accepted', fromUid: caller.uid },
          };

      const pushRes = await sendPushToUserConfig(projectId, accessToken, targetUid, targetConfig, pushPayload);
      return res.status(200).json({ ok: true, sent: pushRes.sent });
    }

    if (action === 'admin_apk_broadcast') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Nur Admins dürfen Update-Nachrichten senden.' });
      }

      const title = stripHeaderControlChars(body.title || '').slice(0, 100);
      const message = stripHeaderControlChars(body.message || '').slice(0, 600);
      const versionLabel = stripHeaderControlChars(body.versionLabel || '').slice(0, 32);
      const downloadUrl = String(body.downloadUrl || '').trim().slice(0, 500);
      const targetAudience = body.targetAudience === 'android' ? 'android' : 'all';
      const sendPush = body.sendPush !== false;

      if (title.length < 3 || message.length < 3) {
        return res.status(400).json({
          error: 'INVALID_PARAMS',
          message: 'Bitte gib einen aussagekräftigen Titel und eine Nachricht (mind. 3 Zeichen) ein.',
        });
      }
      if (downloadUrl && !isSafePublicHttpsUrl(downloadUrl)) {
        return res.status(400).json({
          error: 'INVALID_DOWNLOAD_URL',
          message: 'Der APK-Download-Link muss eine gültige öffentliche https://-URL sein.',
        });
      }

      const announcementId = `apk_${Date.now()}`;
      const createdAt = new Date().toISOString();

      await firestoreSetDoc(projectId, accessToken, 'inviteCodes/SYSTEM_APK_UPDATE', {
        active: true,
        announcementId,
        title,
        message,
        versionLabel,
        downloadUrl,
        targetAudience,
        createdAt,
        updatedAt: createdAt,
        createdByUid: caller.uid,
      });

      const validUidRe = /^[A-Za-z0-9_-]{6,128}$/;
      const [profileDocs, userDocs] = await Promise.all([
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreListCollection(projectId, accessToken, 'users', { showMissing: true }).catch(() => []),
      ]);

      const excludedAdminUids = new Set([caller.uid]);
      const uidSet = new Set();
      for (const docItem of [...profileDocs, ...userDocs]) {
        const uid = String(docItem?.id || '').trim();
        if (!uid || !validUidRe.test(uid) || uid.startsWith('demo_') || docItem?.isDemo) continue;
        if (isAdminDocRecord(docItem)) {
          excludedAdminUids.add(uid);
          continue;
        }
        uidSet.add(uid);
      }
      for (const adminUid of excludedAdminUids) {
        uidSet.delete(adminUid);
      }

      const targetUids = Array.from(uidSet);
      let notifiedUsers = 0;
      let pushSent = 0;
      let pushFailed = 0;

      const apkOpenLink = safeOriginLink === '/'
        ? '/'
        : `${safeOriginLink.replace(/\/+$/, '')}/?tab=home`;
      const pushPayload = {
        title: versionLabel ? `${title} (${versionLabel})` : title,
        body: message,
        tag: `sf-apk-${announcementId}`,
        link: apkOpenLink,
        data: {
          type: 'apk_update',
          announcementId,
          downloadUrl,
          versionLabel,
        },
      };

      const batchSize = 10;
      for (let i = 0; i < targetUids.length; i += batchSize) {
        const batch = targetUids.slice(i, i + batchSize);
        const results = await Promise.allSettled(
          batch.map(async (uid) => {
            await firestoreSetDoc(projectId, accessToken, `users/${uid}/notifications/${announcementId}`, {
              type: 'apk_update',
              announcementId,
              title,
              message,
              versionLabel,
              downloadUrl,
              targetAudience,
              fromName: 'Schooly Update',
              fromUid: caller.uid,
              read: false,
              createdAt,
            });
            let sent = 0;
            let failed = 0;
            if (sendPush) {
              const cfg = await firestoreGetDoc(projectId, accessToken, `users/${uid}/settings/config`).catch(() => null);
              if (cfg && extractTokensFromConfig(cfg).length > 0) {
                const pushRes = await sendPushToUserConfig(projectId, accessToken, uid, cfg, pushPayload);
                sent = pushRes.sent || 0;
                failed = pushRes.failed || 0;
              }
            }
            return { sent, failed };
          })
        );
        for (const r of results) {
          if (r.status === 'fulfilled') {
            notifiedUsers += 1;
            pushSent += r.value.sent;
            pushFailed += r.value.failed;
          }
        }
      }

      return res.status(200).json({
        ok: true,
        announcementId,
        totalUsers: targetUids.length,
        notifiedUsers,
        pushSent,
        pushFailed,
      });
    }

    if (action === 'admin_apk_clear') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }
      await firestorePatchFields(projectId, accessToken, 'inviteCodes/SYSTEM_APK_UPDATE', {
        active: false,
        updatedAt: new Date().toISOString(),
      });
      return res.status(200).json({ ok: true });
    }

    if (action === 'admin_list_invite_codes') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Admin-E-Mail nicht verifiziert.' });
      }
      const docs = await firestoreListCollection(projectId, accessToken, 'inviteCodes');
      const codes = docs
        .filter((d) => d?.id && !d.id.startsWith('__') && !d.id.startsWith('SYSTEM_'))
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      return res.status(200).json({ ok: true, codes });
    }

    if (action === 'admin_create_invite_code') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Admin-E-Mail nicht verifiziert.' });
      }
      const codeId = String(body.code || '').trim().toUpperCase();
      if (!/^[A-Z0-9-]{4,64}$/.test(codeId) || codeId.startsWith('__') || codeId.startsWith('SYSTEM_')) {
        return res.status(400).json({ error: 'INVALID_CODE_FORMAT' });
      }
      await firestoreSetDoc(projectId, accessToken, `inviteCodes/${codeId}`, {
        used: false,
        usedBy: '',
        createdAt: new Date().toISOString(),
      });
      return res.status(200).json({ ok: true, id: codeId });
    }

    if (action === 'admin_delete_invite_code') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Admin-E-Mail nicht verifiziert.' });
      }
      const codeId = String(body.codeId || '').trim();
      if (!/^[A-Za-z0-9_-]{3,64}$/.test(codeId) || codeId.startsWith('__') || codeId.startsWith('SYSTEM_')) {
        return res.status(400).json({ error: 'INVALID_CODE_ID' });
      }
      await firestoreDeleteDoc(projectId, accessToken, `inviteCodes/${codeId}`);
      return res.status(200).json({ ok: true });
    }

    if (action === 'admin_toggle_invite_code') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Admin-E-Mail nicht verifiziert.' });
      }
      const codeId = String(body.codeId || '').trim();
      const nextUsed = Boolean(body.used);
      if (!/^[A-Za-z0-9_-]{3,64}$/.test(codeId) || codeId.startsWith('__') || codeId.startsWith('SYSTEM_')) {
        return res.status(400).json({ error: 'INVALID_CODE_ID' });
      }
      await firestorePatchFields(projectId, accessToken, `inviteCodes/${codeId}`, {
        used: nextUsed,
      });
      return res.status(200).json({ ok: true });
    }

    if (action === 'admin_list_members') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Admin-E-Mail nicht verifiziert.' });
      }
      const validUidRe = /^[A-Za-z0-9_-]{6,128}$/;
      const [profileDocs, userDocs, hiddenDoc] = await Promise.all([
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreListCollection(projectId, accessToken, 'users', { showMissing: true }).catch(() => []),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null),
      ]);
      const profileByUid = new Map();
      for (const p of profileDocs) {
        if (p?.id) profileByUid.set(p.id, p);
      }
      const userDocByUid = new Map();
      for (const uDoc of userDocs) {
        if (uDoc?.id) userDocByUid.set(uDoc.id, uDoc);
      }
      const hiddenUids = Array.isArray(hiddenDoc?.uids) ? hiddenDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : [];
      const hiddenUidSet = new Set(hiddenUids);

      const candidateUids = Array.from(
        new Set([
          ...profileByUid.keys(),
          ...userDocByUid.keys(),
          ...hiddenUidSet,
        ])
      ).filter((uid) => validUidRe.test(uid) && uid !== caller.uid && !uid.startsWith('demo_'));

      // Fetch settings/config for non-admin accounts that lack a publicProfiles entry (e.g. if accidentally purged)
      const missingConfigByUid = new Map();
      const uidsNeedingConfig = candidateUids.filter((uid) => !profileByUid.has(uid));
      const cfgBatchSize = 15;
      for (let i = 0; i < uidsNeedingConfig.length; i += cfgBatchSize) {
        const batch = uidsNeedingConfig.slice(i, i + cfgBatchSize);
        const results = await Promise.allSettled(
          batch.map(async (uid) => {
            const cfg = await firestoreGetDoc(projectId, accessToken, `users/${uid}/settings/config`).catch(() => null);
            return { uid, cfg };
          })
        );
        for (const r of results) {
          if (r.status === 'fulfilled' && r.value.cfg) {
            missingConfigByUid.set(r.value.uid, r.value.cfg);
          }
        }
      }

      const members = [];
      for (const uid of candidateUids) {
        const pub = profileByUid.get(uid) || null;
        const matchedUserDoc = userDocByUid.get(uid) || null;
        const cfg = missingConfigByUid.get(uid) || null;

        // If no public profile and no student settings/config exist (e.g. deleted account UID in __HIDDEN_PROFILES__), skip unless hidden/stale
        if (!pub && !cfg && !matchedUserDoc?.isAdmin) {
          continue;
        }
        const combinedEmail = pub?.email || matchedUserDoc?.email || '';
        if (isAdminEmailAddress(combinedEmail)) {
          continue;
        }
        const { id: _ignoreId, ...pubRest } = pub || {};
        members.push({
          ...pubRest,
          uid,
          displayName: pub?.displayName || cfg?.displayName || pub?.email || '',
          currentClass: pub?.currentClass || cfg?.currentClass || '',
          photoUrl: pub?.photoUrl || pub?.userAvatar || cfg?.userAvatar || '',
          email: combinedEmail,
          isHiddenFromMembers: Boolean(pub?.isHiddenFromMembers) || hiddenUidSet.has(uid),
          missingPublicProfile: !pub,
          hasStaleUserAdminFlag: isStaleTestAdminProfile(matchedUserDoc, pub),
        });
      }
      members.sort((a, b) => String(a.displayName || '').localeCompare(String(b.displayName || '')));
      return res.status(200).json({ ok: true, members, hiddenUids });
    }

    if (action === 'admin_toggle_hide_member') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }
      const targetUid = String(body.targetUid || '').trim();
      const hide = Boolean(body.hide);
      if (!/^[A-Za-z0-9_-]{6,128}$/.test(targetUid)) {
        return res.status(400).json({ error: 'INVALID_UID' });
      }
      const hiddenDoc = await firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null);
      const nextSet = new Set(Array.isArray(hiddenDoc?.uids) ? hiddenDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : []);
      if (hide) nextSet.add(targetUid);
      else nextSet.delete(targetUid);
      await firestoreSetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__', {
        uids: Array.from(nextSet),
        updatedAt: new Date().toISOString(),
      });
      const existingPub = await firestoreGetDoc(projectId, accessToken, `publicProfiles/${targetUid}`).catch(() => null);
      if (existingPub) {
        await firestorePatchFields(projectId, accessToken, `publicProfiles/${targetUid}`, {
          isHiddenFromMembers: hide,
        }).catch(() => {});
      } else if (!hide) {
        const cfg = await firestoreGetDoc(projectId, accessToken, `users/${targetUid}/settings/config`).catch(() => null);
        if (cfg && (cfg.displayName || cfg.currentClass)) {
          await firestoreSetDoc(projectId, accessToken, `publicProfiles/${targetUid}`, {
            uid: targetUid,
            displayName: String(cfg.displayName || 'Schüler').slice(0, 80),
            currentClass: Number(cfg.currentClass) || 11,
            photoUrl: typeof cfg.userAvatar === 'string' ? cfg.userAvatar : '',
            isHiddenFromMembers: false,
            updatedAt: new Date().toISOString(),
          }).catch(() => {});
        }
      }
      return res.status(200).json({ ok: true, hiddenUids: Array.from(nextSet) });
    }

    if (action === 'admin_restore_hidden_students') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }
      const validUidRe = /^[A-Za-z0-9_-]{6,128}$/;
      const [profileDocs, userDocs, hiddenDoc] = await Promise.all([
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreListCollection(projectId, accessToken, 'users', { showMissing: true }).catch(() => []),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null),
      ]);
      const profileByUid = new Map();
      for (const p of profileDocs) if (p?.id && validUidRe.test(p.id)) profileByUid.set(p.id, p);
      const userDocByUid = new Map();
      for (const u of userDocs) if (u?.id && validUidRe.test(u.id)) userDocByUid.set(u.id, u);

      const trueAdminUids = new Set([caller.uid]);
      for (const uid of new Set([...profileByUid.keys(), ...userDocByUid.keys()])) {
        const p = profileByUid.get(uid);
        const u = userDocByUid.get(uid);
        if (isTrueAdminAccountDoc(p) || isTrueAdminAccountDoc(u) || p?.isAdmin === true || u?.isAdmin === true) {
          trueAdminUids.add(uid);
        }
      }

      const prevHidden = Array.isArray(hiddenDoc?.uids) ? hiddenDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : [];
      const nextHidden = prevHidden.filter((uid) => trueAdminUids.has(uid));
      await firestoreSetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__', {
        uids: nextHidden,
        updatedAt: new Date().toISOString(),
      });

      const allStudentUids = Array.from(
        new Set([...profileByUid.keys(), ...userDocByUid.keys(), ...prevHidden])
      ).filter((uid) => validUidRe.test(uid) && !uid.startsWith('demo_') && !trueAdminUids.has(uid));

      let restoredProfiles = 0;
      let unhiddenCount = Math.max(0, prevHidden.length - nextHidden.length);

      const studentInfoByUid = new Map();
      const batchSize = 15;
      for (let i = 0; i < allStudentUids.length; i += batchSize) {
        const batch = allStudentUids.slice(i, i + batchSize);
        await Promise.allSettled(
          batch.map(async (uid) => {
            const pub = profileByUid.get(uid);
            if (pub) {
              if (pub.isHiddenFromMembers === true) {
                await firestorePatchFields(projectId, accessToken, `publicProfiles/${uid}`, {
                  isHiddenFromMembers: false,
                  updatedAt: new Date().toISOString(),
                }).catch(() => {});
                restoredProfiles += 1;
              }
              studentInfoByUid.set(uid, {
                uid,
                displayName: pub.displayName || 'Mitschüler',
                email: pub.email || '',
                currentClass: pub.currentClass || 11,
                photoUrl: pub.photoUrl || pub.userAvatar || '',
              });
              return;
            }
            const cfg = await firestoreGetDoc(projectId, accessToken, `users/${uid}/settings/config`).catch(() => null);
            if (cfg && (cfg.displayName || cfg.currentClass)) {
              const restoredDoc = {
                uid,
                displayName: String(cfg.displayName || 'Schüler').slice(0, 80),
                currentClass: Number(cfg.currentClass) || 11,
                photoUrl: typeof cfg.userAvatar === 'string' ? cfg.userAvatar : '',
                isHiddenFromMembers: false,
                updatedAt: new Date().toISOString(),
              };
              await firestoreSetDoc(projectId, accessToken, `publicProfiles/${uid}`, restoredDoc).catch(() => {});
              studentInfoByUid.set(uid, { ...restoredDoc, email: '' });
              restoredProfiles += 1;
            }
          })
        );
      }

      // Heal asymmetric friendships if one side still has the other in users/{uid}/friends/{otherUid}
      const friendsMapByUid = new Map();
      for (let i = 0; i < allStudentUids.length; i += batchSize) {
        const batch = allStudentUids.slice(i, i + batchSize);
        await Promise.allSettled(
          batch.map(async (uid) => {
            const fDocs = await firestoreListCollection(projectId, accessToken, `users/${uid}/friends`).catch(() => []);
            const map = new Map();
            for (const f of fDocs) {
              if (f?.id && validUidRe.test(f.id) && !trueAdminUids.has(f.id)) {
                map.set(f.id, f);
              }
            }
            friendsMapByUid.set(uid, map);
          })
        );
      }

      let healedFriendships = 0;
      for (const [uidA, mapA] of friendsMapByUid.entries()) {
        for (const [uidB] of mapA.entries()) {
          if (trueAdminUids.has(uidB)) continue;
          const mapB = friendsMapByUid.get(uidB);
          if (mapB && !mapB.has(uidA) && studentInfoByUid.has(uidA)) {
            const infoA = studentInfoByUid.get(uidA);
            await firestoreSetDoc(projectId, accessToken, `users/${uidB}/friends/${uidA}`, {
              uid: uidA,
              displayName: infoA.displayName || 'Mitschüler',
              email: infoA.email || '',
              currentClass: infoA.currentClass || 11,
              photoUrl: infoA.photoUrl || '',
            }).catch(() => {});
            mapB.set(uidA, infoA);
            healedFriendships += 1;
          }
        }
      }

      return res.status(200).json({
        ok: true,
        hiddenUids: nextHidden,
        unhiddenCount,
        restoredProfiles,
        healedFriendships,
      });
    }

    if (action === 'admin_delete_member') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }
      const targetUid = String(body.targetUid || '').trim();
      if (!/^[A-Za-z0-9_-]{6,128}$/.test(targetUid)) {
        return res.status(400).json({ error: 'INVALID_UID' });
      }
      const validUidRe = /^[A-Za-z0-9_-]{6,128}$/;
      const [hiddenDoc, profileDocs, userDocs, targetUserDoc] = await Promise.all([
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null),
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreListCollection(projectId, accessToken, 'users', { showMissing: true }).catch(() => []),
        firestoreGetDoc(projectId, accessToken, `users/${targetUid}`).catch(() => null),
      ]);
      const nextSet = new Set(Array.isArray(hiddenDoc?.uids) ? hiddenDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : []);
      nextSet.add(targetUid);
      await firestoreSetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__', {
        uids: Array.from(nextSet),
        updatedAt: new Date().toISOString(),
      });
      await firestoreDeleteDoc(projectId, accessToken, `publicProfiles/${targetUid}`).catch(() => {});
      if (targetUserDoc && targetUserDoc.isAdmin === true && !isAdminEmailAddress(targetUserDoc.email)) {
        await firestorePatchFields(projectId, accessToken, `users/${targetUid}`, {
          isAdmin: false,
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }

      const otherUids = Array.from(
        new Set(
          [...profileDocs, ...userDocs]
            .map((d) => String(d?.id || '').trim())
            .filter((uid) => uid && validUidRe.test(uid) && uid !== targetUid)
        )
      );
      const batchSize = 15;
      for (let i = 0; i < otherUids.length; i += batchSize) {
        const batch = otherUids.slice(i, i + batchSize);
        await Promise.allSettled(
          batch.flatMap((otherUid) => [
            firestoreDeleteDoc(projectId, accessToken, `users/${otherUid}/friends/${targetUid}`).catch(() => {}),
            firestoreDeleteDoc(projectId, accessToken, `users/${otherUid}/sentRequests/${targetUid}`).catch(() => {}),
            firestoreDeleteDoc(projectId, accessToken, `users/${otherUid}/declinedRequests/${targetUid}`).catch(() => {}),
            firestoreDeleteDoc(projectId, accessToken, `users/${otherUid}/notifications/fr_${targetUid}`).catch(() => {}),
            firestoreDeleteDoc(projectId, accessToken, `users/${otherUid}/notifications/fa_${targetUid}`).catch(() => {}),
          ])
        );
      }

      return res.status(200).json({ ok: true, hiddenUids: Array.from(nextSet) });
    }

    if (action === 'admin_purge_admin_student_profile') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }

      const validUidRe = /^[A-Za-z0-9_-]{6,128}$/;
      const [profileDocs, userDocs, hiddenDoc] = await Promise.all([
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreListCollection(projectId, accessToken, 'users', { showMissing: true }).catch(() => []),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null),
      ]);

      const docsByUid = new Map();
      for (const pDoc of profileDocs) {
        const uid = String(pDoc?.id || '').trim();
        if (!uid || !validUidRe.test(uid)) continue;
        docsByUid.set(uid, { ...(docsByUid.get(uid) || {}), profileDoc: pDoc });
      }
      for (const uDoc of userDocs) {
        const uid = String(uDoc?.id || '').trim();
        if (!uid || !validUidRe.test(uid)) continue;
        docsByUid.set(uid, { ...(docsByUid.get(uid) || {}), userDoc: uDoc });
      }

      const adminUidSet = new Set([caller.uid]);
      const staleNonLennyAdminUids = new Set();

      for (const [uid, pair] of docsByUid.entries()) {
        const { userDoc, profileDoc } = pair;
        if (uid === caller.uid || isTrueAdminAccountDoc(userDoc) || isTrueAdminAccountDoc(profileDoc)) {
          adminUidSet.add(uid);
          continue;
        }
        if (isStaleTestAdminProfile(userDoc, profileDoc)) {
          staleNonLennyAdminUids.add(uid);
        }
      }

      const existingHidden = Array.isArray(hiddenDoc?.uids) ? hiddenDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : [];
      const nextHidden = Array.from(new Set([...existingHidden, ...adminUidSet, ...staleNonLennyAdminUids]));
      await firestoreSetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__', {
        uids: nextHidden,
        updatedAt: new Date().toISOString(),
      });

      let demotedNonAdminUids = 0;
      let removedPublicProfiles = 0;
      let removedOwnStudentDocs = 0;
      let removedOtherUserLinks = 0;

      for (const staleUid of staleNonLennyAdminUids) {
        const pair = docsByUid.get(staleUid) || {};
        if (pair.userDoc && pair.userDoc.isAdmin === true) {
          await firestorePatchFields(projectId, accessToken, `users/${staleUid}`, {
            isAdmin: false,
            updatedAt: new Date().toISOString(),
          }).catch(() => {});
          demotedNonAdminUids += 1;
        }
        if (pair.profileDoc) {
          await firestoreDeleteDoc(projectId, accessToken, `publicProfiles/${staleUid}`).catch(() => {});
          removedPublicProfiles += 1;
        }
      }

      const allUserUidSet = new Set();
      for (const uid of docsByUid.keys()) {
        if (!adminUidSet.has(uid) && !staleNonLennyAdminUids.has(uid)) {
          allUserUidSet.add(uid);
        }
      }

      const ownSubcols = ['friends', 'sentRequests', 'declinedRequests', 'notifications', 'subjects', 'subjects_lower', 'tasks', 'abitur', 'settings'];
      for (const adminUid of adminUidSet) {
        const hasPublic = profileDocs.some((p) => p?.id === adminUid);
        if (hasPublic) {
          await firestoreDeleteDoc(projectId, accessToken, `publicProfiles/${adminUid}`).catch(() => {});
          removedPublicProfiles += 1;
        }
        for (const subcol of ownSubcols) {
          const docs = await firestoreListCollection(projectId, accessToken, `users/${adminUid}/${subcol}`).catch(() => []);
          for (const d of docs) {
            if (!d?.id) continue;
            await firestoreDeleteDoc(projectId, accessToken, `users/${adminUid}/${subcol}/${d.id}`).catch(() => {});
            removedOwnStudentDocs += 1;
          }
        }
        await firestoreSetDoc(projectId, accessToken, `users/${adminUid}`, {
          isAdmin: true,
          email: adminUid === caller.uid ? (caller.email || '') : undefined,
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }

      const unlinkTargetUids = Array.from(new Set([...adminUidSet, ...staleNonLennyAdminUids]));
      const otherUids = Array.from(allUserUidSet);
      const batchSize = 15;
      for (let i = 0; i < otherUids.length; i += batchSize) {
        const batch = otherUids.slice(i, i + batchSize);
        await Promise.allSettled(
          batch.flatMap((otherUid) =>
            unlinkTargetUids.flatMap((targetUid) => {
              const paths = [
                `users/${otherUid}/friends/${targetUid}`,
                `users/${otherUid}/sentRequests/${targetUid}`,
                `users/${otherUid}/declinedRequests/${targetUid}`,
                `users/${otherUid}/notifications/fr_${targetUid}`,
                `users/${otherUid}/notifications/fa_${targetUid}`,
              ];
              return paths.map(async (p) => {
                const existing = await firestoreGetDoc(projectId, accessToken, p).catch(() => null);
                if (existing) {
                  await firestoreDeleteDoc(projectId, accessToken, p).catch(() => {});
                  removedOtherUserLinks += 1;
                }
              });
            })
          )
        );
      }

      return res.status(200).json({
        ok: true,
        cleanedAdminUids: Array.from(adminUidSet),
        cleanedStaleTestUids: Array.from(staleNonLennyAdminUids),
        demotedNonAdminUids,
        removedPublicProfiles,
        removedOwnStudentDocs,
        removedOtherUserLinks,
      });
    }

    return res.status(400).json({ error: 'UNKNOWN_ACTION' });
  } catch (err) {
    console.error('[Schooly Push Notify] Fehler:', err?.message || err);
    return res.status(500).json({ error: err?.message || 'Push request failed' });
  }
}
