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

function isAdminEmailAddress(email) {
  return /^ko(e)?llnerlenny@(gmail|googlemail)\.com$/i.test(String(email || '').trim().toLowerCase());
}

function isAdminDocRecord(docItem) {
  if (!docItem || typeof docItem !== 'object') return false;
  return docItem.isAdmin === true || docItem.isHiddenFromMembers === true || isAdminEmailAddress(docItem.email);
}

async function isCallerAdmin(projectId, accessToken, caller) {
  if (!caller || !caller.uid) return false;
  if (caller.isAdminClaim === true) return true;
  if (isAdminEmailAddress(caller.email) && caller.emailVerified === true) {
    return true;
  }
  const userDoc = await firestoreGetDoc(projectId, accessToken, `users/${caller.uid}`).catch(() => null);
  return userDoc?.isAdmin === true;
}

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
      const adminOk = await isCallerAdmin(projectId, accessToken, caller);
      if (!adminOk) {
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
      const adminOk = await isCallerAdmin(projectId, accessToken, caller);
      if (!adminOk) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }
      await firestorePatchFields(projectId, accessToken, 'inviteCodes/SYSTEM_APK_UPDATE', {
        active: false,
        updatedAt: new Date().toISOString(),
      });
      return res.status(200).json({ ok: true });
    }

    if (action === 'admin_purge_admin_student_profile') {
      const adminOk = await isCallerAdmin(projectId, accessToken, caller);
      if (!adminOk) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }

      const validUidRe = /^[A-Za-z0-9_-]{6,128}$/;
      const [profileDocs, userDocs, hiddenDoc] = await Promise.all([
        firestoreListCollection(projectId, accessToken, 'publicProfiles').catch(() => []),
        firestoreListCollection(projectId, accessToken, 'users', { showMissing: true }).catch(() => []),
        firestoreGetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__').catch(() => null),
      ]);

      const adminUidSet = new Set([caller.uid]);
      for (const docItem of [...profileDocs, ...userDocs]) {
        const uid = String(docItem?.id || '').trim();
        if (!uid || !validUidRe.test(uid)) continue;
        if (isAdminDocRecord(docItem)) {
          adminUidSet.add(uid);
        }
      }

      const existingHidden = Array.isArray(hiddenDoc?.uids) ? hiddenDoc.uids.filter((u) => typeof u === 'string' && u.trim()) : [];
      const nextHidden = Array.from(new Set([...existingHidden, ...adminUidSet]));
      await firestoreSetDoc(projectId, accessToken, 'inviteCodes/__HIDDEN_PROFILES__', {
        uids: nextHidden,
        updatedAt: new Date().toISOString(),
      });

      const allUserUidSet = new Set();
      for (const docItem of [...profileDocs, ...userDocs]) {
        const uid = String(docItem?.id || '').trim();
        if (uid && validUidRe.test(uid) && !adminUidSet.has(uid)) {
          allUserUidSet.add(uid);
        }
      }

      let removedPublicProfiles = 0;
      let removedOwnStudentDocs = 0;
      let removedOtherUserLinks = 0;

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

      const otherUids = Array.from(allUserUidSet);
      const batchSize = 15;
      for (let i = 0; i < otherUids.length; i += batchSize) {
        const batch = otherUids.slice(i, i + batchSize);
        await Promise.allSettled(
          batch.flatMap((otherUid) =>
            Array.from(adminUidSet).flatMap((adminUid) => {
              const paths = [
                `users/${otherUid}/friends/${adminUid}`,
                `users/${otherUid}/sentRequests/${adminUid}`,
                `users/${otherUid}/declinedRequests/${adminUid}`,
                `users/${otherUid}/notifications/fr_${adminUid}`,
                `users/${otherUid}/notifications/fa_${adminUid}`,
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
