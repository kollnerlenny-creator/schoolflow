export function isAdminEmailAddress(email) {
  return /^ko(e)?llnerlenny@(gmail|googlemail)\.com$/i.test(String(email || '').trim().toLowerCase());
}

export function isAdminDocRecord(docItem) {
  if (!docItem || typeof docItem !== 'object') return false;
  return docItem.isAdmin === true || docItem.isHiddenFromMembers === true || isAdminEmailAddress(docItem.email);
}

export function isTrueAdminAccountDoc(docItem) {
  if (!docItem || typeof docItem !== 'object') return false;
  return isAdminEmailAddress(docItem.email);
}

export function isCallerAdmin(caller) {
  if (!caller || !caller.uid) return false;
  if (caller.isAdminClaim === true) return true;
  return isAdminEmailAddress(caller.email) && caller.emailVerified === true;
}
