export function isAdminEmailAddress(email) {
  return /^ko(e)?llnerlenny@(gmail|googlemail)\.com$/i.test(String(email || '').trim().toLowerCase());
}

export function hasAnyAdminFlag(docItem) {
  if (!docItem || typeof docItem !== 'object') return false;
  return Object.prototype.hasOwnProperty.call(docItem, 'isAdmin');
}

export function isAdminDocRecord(docItem) {
  if (!docItem || typeof docItem !== 'object') return false;
  return docItem.isAdmin === true || hasAnyAdminFlag(docItem) || docItem.isHiddenFromMembers === true || isAdminEmailAddress(docItem.email);
}

export function isTrueAdminAccountDoc(docItem) {
  if (!docItem || typeof docItem !== 'object') return false;
  return isAdminEmailAddress(docItem.email);
}

export function isStaleTestAdminProfile(userDoc, publicProfileDoc) {
  const docs = [userDoc, publicProfileDoc].filter((d) => d && typeof d === 'object');
  if (docs.length === 0) return false;
  if (docs.some((d) => isAdminEmailAddress(d.email))) return false;
  return docs.some(
    (d) =>
      d.isAdmin === true ||
      hasAnyAdminFlag(d) ||
      d.isHiddenFromMembers === true
  );
}

export function isCallerAdmin(caller) {
  if (!caller || !caller.uid) return false;
  if (caller.isAdminClaim === true) return true;
  return isAdminEmailAddress(caller.email) && caller.emailVerified === true;
}
