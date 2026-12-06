export function isAdminEmailAddress(email) {
  return /^ko(e)?llnerlenny@(gmail|googlemail)\.com$/i.test(String(email || '').trim().toLowerCase());
}

export function hasAnyAdminFlag(docItem) {
  if (!docItem || typeof docItem !== 'object') return false;
  return docItem.isAdmin === true;
}

export function isAdminDocRecord(docItem) {
  if (!docItem || typeof docItem !== 'object') return false;
  return docItem.isAdmin === true || isAdminEmailAddress(docItem.email);
}

export function isTrueAdminAccountDoc(docItem) {
  if (!docItem || typeof docItem !== 'object') return false;
  return isAdminEmailAddress(docItem.email);
}

export function isStaleTestAdminProfile(userDoc, publicProfileDoc) {
  const docs = [userDoc, publicProfileDoc].filter((d) => d && typeof d === 'object');
  if (docs.length === 0) return false;
  if (docs.some((d) => isAdminEmailAddress(d.email))) return false;
  return docs.some((d) => d.isAdmin === true);
}

export function isCallerAdmin(caller) {
  if (!caller || !caller.uid) return false;
  if (caller.isAdminClaim === true) return true;
  return isAdminEmailAddress(caller.email) && caller.emailVerified === true;
}

export function isActiveRegisteredAuthUser(authUser, { excludeUid = '' } = {}) {
  if (!authUser || typeof authUser !== 'object') return false;
  const uid = String(authUser.uid || authUser.localId || '').trim();
  if (!uid || uid === excludeUid || uid.startsWith('demo_')) return false;
  if (authUser.disabled === true) return false;
  if (isAdminEmailAddress(authUser.email)) return false;
  return true;
}

export function classifyPublicProfilesAgainstAuth(
  profileDocs,
  authUsersByUid,
  { authVerified = true, adminUid = '', deletedUids = new Set() } = {}
) {
  const orphanProfileUids = [];
  const adminProfileUids = [];
  const validProfiles = [];

  for (const p of profileDocs || []) {
    const uid = String(p?.id || p?.uid || '').trim();
    if (!uid) continue;

    if (uid === adminUid || isAdminDocRecord(p)) {
      adminProfileUids.push(uid);
      continue;
    }

    if (uid.startsWith('demo_') || p?.isDemo === true) {
      orphanProfileUids.push(uid);
      continue;
    }

    if (deletedUids instanceof Set && deletedUids.has(uid)) {
      orphanProfileUids.push(uid);
      continue;
    }

    if (authVerified) {
      const authUser = authUsersByUid instanceof Map ? authUsersByUid.get(uid) : null;
      if (!authUser || authUser.disabled === true) {
        orphanProfileUids.push(uid);
        continue;
      }
      if (isAdminEmailAddress(authUser.email)) {
        adminProfileUids.push(uid);
        continue;
      }
    }

    validProfiles.push(p);
  }

  return { orphanProfileUids, adminProfileUids, validProfiles };
}

