import {
  hasServiceAccountEnv,
  parseServiceAccount,
  getGoogleAccessToken,
  listRegisteredFirebaseAuthUsers,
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
  isActiveRegisteredAuthUser,
  classifyPublicProfilesAgainstAuth,
  buildRestorablePublicProfile,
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

    if (action === 'list_registered_members') {
      const validUidRe = /^[A-Za-z0-9_-]{6,128}$/;
      const [authRes, profileDocs, hiddenDoc, deletedDoc] = await Promise.all([
        listRegisteredFirebaseAuthUsers(projectId, sa),
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__DELETED_PROFILES__').catch(() => null),
      ]);
      const hiddenUidSet = new Set(
        Array.isArray(hiddenDoc?.uids) ? hiddenDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : []
      );
      const deletedUidSet = new Set(
        Array.isArray(deletedDoc?.uids) ? deletedDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : []
      );

      const classified = classifyPublicProfilesAgainstAuth(profileDocs, authRes.usersByUid, {
        authVerified: authRes.supported,
        adminUid: '',
        deletedUids: deletedUidSet,
      });

      let prunedCount = 0;
      const toDeleteProfileUids = Array.from(new Set([...classified.orphanProfileUids, ...classified.adminProfileUids]));
      if (authRes.supported && toDeleteProfileUids.length > 0) {
        await Promise.allSettled(
          toDeleteProfileUids.map(async (uid) => {
            await firestoreDeleteDoc(projectId, accessToken, `publicProfiles/${uid}`).catch(() => {});
            prunedCount += 1;
          })
        );
      }

      let registeredUids = [];
      if (authRes.supported) {
        for (const [uid, authUser] of authRes.usersByUid.entries()) {
          if (!validUidRe.test(uid)) continue;
          if (!isActiveRegisteredAuthUser(authUser)) continue;
          if (deletedUidSet.has(uid)) continue;
          registeredUids.push(uid);
        }
      } else {
        registeredUids = classified.validProfiles
          .map((p) => String(p?.id || '').trim())
          .filter((uid) => validUidRe.test(uid) && !deletedUidSet.has(uid));
      }

      const existingProfileUidSet = new Set(
        classified.validProfiles.map((p) => String(p?.id || '').trim()).filter(Boolean)
      );
      const missingPublicUids = authRes.supported
        ? registeredUids.filter(
            (uid) => !existingProfileUidSet.has(uid) && !hiddenUidSet.has(uid) && !deletedUidSet.has(uid)
          )
        : [];
      let autoRestoredCount = 0;
      if (authRes.supported && missingPublicUids.length > 0) {
        const batchSize = 15;
        for (let i = 0; i < missingPublicUids.length; i += batchSize) {
          const batch = missingPublicUids.slice(i, i + batchSize);
          const results = await Promise.allSettled(
            batch.map(async (uid) => {
              const authUser = authRes.usersByUid.get(uid) || null;
              const [uDoc, cfg] = await Promise.all([
                firestoreGetDoc(projectId, accessToken, `users/${uid}`).catch(() => null),
                firestoreGetDoc(projectId, accessToken, `users/${uid}/settings/config`).catch(() => null),
              ]);
              const restored = buildRestorablePublicProfile({
                uid,
                authUser,
                userDoc: uDoc,
                configDoc: cfg,
                existingPublicProfile: null,
                isHidden: hiddenUidSet.has(uid),
                isDeleted: deletedUidSet.has(uid),
              });
              if (!restored) return null;
              await firestoreSetDoc(projectId, accessToken, `publicProfiles/${uid}`, restored);
              return { id: uid, ...restored };
            })
          );
          for (const r of results) {
            if (r.status === 'fulfilled' && r.value) {
              classified.validProfiles.push(r.value);
              existingProfileUidSet.add(r.value.uid);
              autoRestoredCount += 1;
            }
          }
        }
      }

      const members = classified.validProfiles
        .filter((p) => {
          const uid = String(p?.id || '').trim();
          if (!uid || uid === caller.uid) return false;
          if (p?.isHiddenFromMembers === true || hiddenUidSet.has(uid) || deletedUidSet.has(uid)) return false;
          return true;
        })
        .map((p) => ({
          uid: String(p.id),
          displayName: String(p.displayName || 'Mitschüler'),
          currentClass: p.currentClass || '',
          photoUrl: p.photoUrl || p.userAvatar || '',
        }))
        .sort((a, b) => a.displayName.localeCompare(b.displayName));

      return res.status(200).json({
        ok: true,
        authVerified: authRes.supported,
        registeredUids,
        members,
        prunedCount,
        autoRestoredCount,
      });
    }

    if (action === 'admin_list_members') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Admin-E-Mail nicht verifiziert.' });
      }
      const validUidRe = /^[A-Za-z0-9_-]{6,128}$/;
      const [authRes, profileDocs, hiddenDoc, deletedDoc] = await Promise.all([
        listRegisteredFirebaseAuthUsers(projectId, sa),
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__DELETED_PROFILES__').catch(() => null),
      ]);

      const profileByUid = new Map();
      for (const p of profileDocs) {
        if (p?.id) profileByUid.set(p.id, p);
      }
      const rawHiddenUids = Array.isArray(hiddenDoc?.uids) ? hiddenDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : [];
      const hiddenUidSet = new Set(rawHiddenUids);
      const deletedUidSet = new Set(
        Array.isArray(deletedDoc?.uids) ? deletedDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : []
      );

      let prunedOrphanProfiles = 0;
      if (authRes.supported) {
        const classified = classifyPublicProfilesAgainstAuth(profileDocs, authRes.usersByUid, {
          authVerified: true,
          adminUid: caller.uid,
          deletedUids: deletedUidSet,
        });
        const deadProfileUids = Array.from(new Set([...classified.orphanProfileUids, ...classified.adminProfileUids]));
        if (deadProfileUids.length > 0) {
          await Promise.allSettled(
            deadProfileUids.map(async (uid) => {
              await firestoreDeleteDoc(projectId, accessToken, `publicProfiles/${uid}`).catch(() => {});
              profileByUid.delete(uid);
              prunedOrphanProfiles += 1;
            })
          );
        }
        // Keep __HIDDEN_PROFILES__ clean of UIDs whose Auth accounts no longer exist
        const cleanedHidden = rawHiddenUids.filter((u) => u === caller.uid || authRes.usersByUid.has(u));
        if (cleanedHidden.length !== rawHiddenUids.length) {
          await firestoreSetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__', {
            uids: cleanedHidden,
            updatedAt: new Date().toISOString(),
          }).catch(() => {});
        }
      }

      let candidateUids = [];
      if (authRes.supported) {
        for (const [uid, authUser] of authRes.usersByUid.entries()) {
          if (!validUidRe.test(uid)) continue;
          if (!isActiveRegisteredAuthUser(authUser, { excludeUid: caller.uid })) continue;
          if (deletedUidSet.has(uid) && !profileByUid.has(uid)) continue;
          candidateUids.push(uid);
        }
      } else {
        candidateUids = Array.from(profileByUid.keys()).filter((uid) => {
          if (!validUidRe.test(uid) || uid === caller.uid || uid.startsWith('demo_')) return false;
          const pub = profileByUid.get(uid);
          if (isAdminEmailAddress(pub?.email)) return false;
          if (deletedUidSet.has(uid)) return false;
          return true;
        });
      }

      // Fetch user doc / settings/config ONLY for verified registered candidate UIDs
      const userDocByUid = new Map();
      const missingConfigByUid = new Map();
      const cfgBatchSize = 15;
      for (let i = 0; i < candidateUids.length; i += cfgBatchSize) {
        const batch = candidateUids.slice(i, i + cfgBatchSize);
        const results = await Promise.allSettled(
          batch.map(async (uid) => {
            const [uDoc, cfg] = await Promise.all([
              firestoreGetDoc(projectId, accessToken, `users/${uid}`).catch(() => null),
              !profileByUid.has(uid)
                ? firestoreGetDoc(projectId, accessToken, `users/${uid}/settings/config`).catch(() => null)
                : Promise.resolve(null),
            ]);
            return { uid, uDoc, cfg };
          })
        );
        for (const r of results) {
          if (r.status === 'fulfilled') {
            if (r.value.uDoc) userDocByUid.set(r.value.uid, r.value.uDoc);
            if (r.value.cfg) missingConfigByUid.set(r.value.uid, r.value.cfg);
          }
        }
      }

      let autoRestoredProfiles = 0;
      const members = [];
      for (const uid of candidateUids) {
        const pub = profileByUid.get(uid) || null;
        const matchedUserDoc = userDocByUid.get(uid) || null;
        const cfg = missingConfigByUid.get(uid) || null;
        const authUser = authRes.supported ? (authRes.usersByUid.get(uid) || null) : null;

        const combinedEmail = authUser?.email || pub?.email || matchedUserDoc?.email || '';
        if (isAdminEmailAddress(combinedEmail)) {
          continue;
        }

        let effectivePub = pub;
        if (!effectivePub && authRes.supported) {
          const candidatePub = buildRestorablePublicProfile({
            uid,
            authUser,
            userDoc: matchedUserDoc,
            configDoc: cfg,
            existingPublicProfile: null,
            isHidden: hiddenUidSet.has(uid),
            isDeleted: deletedUidSet.has(uid),
            excludeUid: caller.uid,
          });
          if (candidatePub) {
            try {
              await firestoreSetDoc(projectId, accessToken, `publicProfiles/${uid}`, candidatePub);
              effectivePub = candidatePub;
              profileByUid.set(uid, candidatePub);
              autoRestoredProfiles += 1;
            } catch (_) {}
          }
        }

        const { id: _ignoreId, ...pubRest } = effectivePub || {};
        const fallbackEmailName = combinedEmail ? combinedEmail.split('@')[0] : '';
        const isHidden = Boolean(effectivePub?.isHiddenFromMembers) || hiddenUidSet.has(uid);
        members.push({
          ...pubRest,
          uid,
          displayName: effectivePub?.displayName || cfg?.displayName || authUser?.displayName || fallbackEmailName || 'Schüler',
          currentClass: effectivePub?.currentClass || cfg?.currentClass || '',
          photoUrl: effectivePub?.photoUrl || effectivePub?.userAvatar || cfg?.userAvatar || authUser?.photoUrl || '',
          email: combinedEmail,
          registeredInAuth: authRes.supported ? Boolean(authUser && !authUser.disabled) : true,
          onboardingIncomplete: !effectivePub && !cfg,
          isHiddenFromMembers: isHidden,
          missingPublicProfile: !effectivePub && !isHidden && Boolean(cfg),
          hasStaleUserAdminFlag: isStaleTestAdminProfile(matchedUserDoc, effectivePub),
        });
      }
      members.sort((a, b) => String(a.displayName || '').localeCompare(String(b.displayName || '')));
      return res.status(200).json({
        ok: true,
        authVerified: authRes.supported,
        prunedOrphanProfiles,
        autoRestoredProfiles,
        members,
        hiddenUids: Array.from(hiddenUidSet),
      });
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
      const [authRes, profileDocs, hiddenDoc, deletedDoc] = await Promise.all([
        listRegisteredFirebaseAuthUsers(projectId, sa),
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__DELETED_PROFILES__').catch(() => null),
      ]);
      const profileByUid = new Map();
      for (const p of profileDocs) if (p?.id && validUidRe.test(p.id)) profileByUid.set(p.id, p);

      const deletedUidSet = new Set(
        Array.isArray(deletedDoc?.uids) ? deletedDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : []
      );
      const prevHidden = Array.isArray(hiddenDoc?.uids) ? hiddenDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : [];

      const classified = classifyPublicProfilesAgainstAuth(profileDocs, authRes.usersByUid, {
        authVerified: authRes.supported,
        adminUid: caller.uid,
        deletedUids: deletedUidSet,
      });

      // Purge any orphan/deleted-Auth publicProfiles first so dead test users never get restored
      let purgedOrphans = 0;
      const deadProfileUids = Array.from(new Set([...classified.orphanProfileUids, ...classified.adminProfileUids]));
      for (const dUid of deadProfileUids) {
        await firestoreDeleteDoc(projectId, accessToken, `publicProfiles/${dUid}`).catch(() => {});
        profileByUid.delete(dUid);
        purgedOrphans += 1;
      }

      const activeStudentUids = [];
      if (authRes.supported) {
        for (const [uid, authUser] of authRes.usersByUid.entries()) {
          if (!validUidRe.test(uid)) continue;
          if (!isActiveRegisteredAuthUser(authUser, { excludeUid: caller.uid })) continue;
          if (deletedUidSet.has(uid)) continue;
          activeStudentUids.push(uid);
        }
      } else {
        for (const p of classified.validProfiles) {
          if (p?.id && validUidRe.test(p.id) && p.id !== caller.uid && !deletedUidSet.has(p.id)) {
            activeStudentUids.push(p.id);
          }
        }
      }

      const activeStudentSet = new Set(activeStudentUids);
      const nextHidden = prevHidden.filter((uid) => !activeStudentSet.has(uid) && !deadProfileUids.includes(uid));
      if (!nextHidden.includes(caller.uid)) nextHidden.unshift(caller.uid);
      await firestoreSetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__', {
        uids: Array.from(new Set(nextHidden)),
        updatedAt: new Date().toISOString(),
      });

      let restoredProfiles = 0;
      const unhiddenCount = Math.max(0, prevHidden.filter((u) => activeStudentSet.has(u)).length);
      const studentInfoByUid = new Map();
      const batchSize = 15;

      for (let i = 0; i < activeStudentUids.length; i += batchSize) {
        const batch = activeStudentUids.slice(i, i + batchSize);
        await Promise.allSettled(
          batch.map(async (uid) => {
            const pub = profileByUid.get(uid);
            const authUser = authRes.supported ? (authRes.usersByUid.get(uid) || null) : null;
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
                displayName: pub.displayName || authUser?.displayName || 'Mitschüler',
                email: authUser?.email || pub.email || '',
                currentClass: pub.currentClass || 11,
                photoUrl: pub.photoUrl || pub.userAvatar || '',
              });
              return;
            }
            if (!authRes.supported) return;
            const [uDoc, cfg] = await Promise.all([
              firestoreGetDoc(projectId, accessToken, `users/${uid}`).catch(() => null),
              firestoreGetDoc(projectId, accessToken, `users/${uid}/settings/config`).catch(() => null),
            ]);
            const restoredDoc = buildRestorablePublicProfile({
              uid,
              authUser,
              userDoc: uDoc,
              configDoc: cfg,
              existingPublicProfile: null,
              isHidden: false,
              isDeleted: deletedUidSet.has(uid),
              excludeUid: caller.uid,
            });
            if (restoredDoc) {
              await firestoreSetDoc(projectId, accessToken, `publicProfiles/${uid}`, restoredDoc).catch(() => {});
              studentInfoByUid.set(uid, restoredDoc);
              restoredProfiles += 1;
            }
          })
        );
      }

      // Heal asymmetric friendships ONLY between active registered Firebase Auth students
      const friendsMapByUid = new Map();
      for (let i = 0; i < activeStudentUids.length; i += batchSize) {
        const batch = activeStudentUids.slice(i, i + batchSize);
        await Promise.allSettled(
          batch.map(async (uid) => {
            const fDocs = await firestoreListCollection(projectId, accessToken, `users/${uid}/friends`).catch(() => []);
            const map = new Map();
            for (const f of fDocs) {
              if (f?.id && validUidRe.test(f.id) && activeStudentSet.has(f.id)) {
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
          if (!activeStudentSet.has(uidB)) continue;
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
        authVerified: authRes.supported,
        hiddenUids: Array.from(new Set(nextHidden)),
        unhiddenCount,
        restoredProfiles,
        healedFriendships,
        purgedOrphans,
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
      const [hiddenDoc, deletedDoc, profileDocs, userDocs, targetUserDoc] = await Promise.all([
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__DELETED_PROFILES__').catch(() => null),
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreListCollection(projectId, accessToken, 'users', { showMissing: true }).catch(() => []),
        firestoreGetDoc(projectId, accessToken, `users/${targetUid}`).catch(() => null),
      ]);
      const nextSet = new Set(Array.isArray(hiddenDoc?.uids) ? hiddenDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : []);
      nextSet.add(targetUid);
      const nextDeletedSet = new Set(Array.isArray(deletedDoc?.uids) ? deletedDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : []);
      nextDeletedSet.add(targetUid);
      await Promise.all([
        firestoreSetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__', {
          uids: Array.from(nextSet),
          updatedAt: new Date().toISOString(),
        }),
        firestoreSetDoc(projectId, accessToken, 'inviteCodes/__DELETED_PROFILES__', {
          uids: Array.from(nextDeletedSet),
          updatedAt: new Date().toISOString(),
        }),
      ]);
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
      const [authRes, profileDocs, userDocs, hiddenDoc, deletedDoc] = await Promise.all([
        listRegisteredFirebaseAuthUsers(projectId, sa),
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreListCollection(projectId, accessToken, 'users', { showMissing: true }).catch(() => []),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__DELETED_PROFILES__').catch(() => null),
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

      const deletedUidSet = new Set(
        Array.isArray(deletedDoc?.uids) ? deletedDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : []
      );
      const classified = classifyPublicProfilesAgainstAuth(profileDocs, authRes.usersByUid, {
        authVerified: authRes.supported,
        adminUid: caller.uid,
        deletedUids: deletedUidSet,
      });

      const adminUidSet = new Set([caller.uid]);
      const staleNonLennyAdminUids = new Set(classified.orphanProfileUids);

      for (const [uid, pair] of docsByUid.entries()) {
        const { userDoc, profileDoc } = pair;
        const authUser = authRes.supported ? (authRes.usersByUid.get(uid) || null) : null;
        if (uid === caller.uid || isTrueAdminAccountDoc(userDoc) || isTrueAdminAccountDoc(profileDoc) || isAdminEmailAddress(authUser?.email)) {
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

    if (action === 'admin_set_hefter_access') {
      if (!isCallerAdmin(caller)) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Nur Admins dürfen den Hefter-Rollout verwalten.' });
      }
      const mode = ['none', 'selected', 'all'].includes(body.mode) ? body.mode : 'none';
      const validUidRe = /^[A-Za-z0-9_-]{4,128}$/;
      const enabledUids = Array.isArray(body.enabledUids)
        ? Array.from(new Set(body.enabledUids.map((u) => String(u || '').trim()).filter((u) => validUidRe.test(u)))).slice(0, 500)
        : [];
      const payload = {
        mode,
        enabledUids,
        updatedAt: new Date().toISOString(),
        updatedByUid: caller.uid,
      };
      await firestoreSetDoc(projectId, accessToken, 'inviteCodes/SYSTEM_HEFTER_ACCESS', payload);
      return res.status(200).json({ ok: true, config: payload });
    }

    return res.status(400).json({ error: 'UNKNOWN_ACTION' });
  } catch (err) {
    console.error('[Schooly Push Notify] Fehler:', err?.message || err);
    return res.status(500).json({ error: err?.message || 'Push request failed' });
  }
}
