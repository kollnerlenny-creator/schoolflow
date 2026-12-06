import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getClientIp,
  checkRateLimit,
  escapeHtml,
  stripHeaderControlChars,
  isSafePublicHttpsUrl,
  hasValidImageMagicBytes,
  isValidWebmBuffer,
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

test('escapeHtml neutralizes XSS payloads in user-supplied display names', () => {
  const input = '<script>alert("xss")</script> & <img src=x onerror=alert(1)>';
  const out = escapeHtml(input);
  assert.equal(out.includes('<'), false);
  assert.equal(out.includes('>'), false);
  assert.equal(
    out,
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &lt;img src=x onerror=alert(1)&gt;'
  );
});

test('stripHeaderControlChars strips CR/LF and control characters from email subjects and names', () => {
  const dirty = "Max\r\nBcc: evil@attacker.com\x00\nSubject: Fake";
  const cleaned = stripHeaderControlChars(dirty);
  assert.equal(/[\r\n\x00]/.test(cleaned), false);
  assert.equal(cleaned, 'Max Bcc: evil@attacker.com Subject: Fake');
});

test('isSafePublicHttpsUrl blocks localhost, private IPs, metadata endpoints, and credentials', () => {
  const blocked = [
    'http://example.com/slide.png',
    'https://localhost/slide.png',
    'https://127.0.0.1/slide.png',
    'https://10.0.0.5/slide.png',
    'https://172.16.0.1/slide.png',
    'https://172.31.255.254/slide.png',
    'https://192.168.1.10/slide.png',
    'https://169.254.169.254/latest/meta-data/',
    'https://metadata.google.internal/computeMetadata/v1/',
    'https://[::1]/slide.png',
    'https://[fc00::1]/slide.png',
    'https://[fe80::1]/slide.png',
    'https://user:pass@example.com/slide.png',
    'https://internal.local/slide.png',
  ];
  for (const url of blocked) {
    assert.equal(isSafePublicHttpsUrl(url), false, `Expected blocked URL: ${url}`);
  }
  assert.equal(isSafePublicHttpsUrl('https://schooly-app.vercel.app/api/ig-temp-media?p=abc&sig=123'), true);
  assert.equal(isSafePublicHttpsUrl('https://github.com/kollnerlenny-creator/schoolflow/releases/latest/download/Schooly-Android.apk'), true);
});

test('hasValidImageMagicBytes accepts genuine JPEG/PNG headers and rejects spoofed SVG/HTML', () => {
  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  const validJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  const spoofedSvg = Buffer.from('<svg onload=alert(1)></svg>', 'utf8');
  const spoofedHtml = Buffer.from('<!DOCTYPE html><script>alert(1)</script>', 'utf8');

  assert.equal(hasValidImageMagicBytes(validPng, 'png'), true);
  assert.equal(hasValidImageMagicBytes(validJpg, 'jpg'), true);
  assert.equal(hasValidImageMagicBytes(validPng, 'jpg'), false);
  assert.equal(hasValidImageMagicBytes(spoofedSvg, 'png'), false);
  assert.equal(hasValidImageMagicBytes(spoofedHtml, 'jpg'), false);
});

test('isValidWebmBuffer accepts EBML/WebM headers and rejects non-WebM or playlist files', () => {
  const validWebm = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(32)]);
  const fakePlaylist = Buffer.from('#EXTM3U\n#EXT-X-MEDIA-SEQUENCE:0\n/etc/passwd', 'utf8');

  assert.equal(isValidWebmBuffer(validWebm), true);
  assert.equal(isValidWebmBuffer(fakePlaylist), false);
});

test('checkRateLimit enforces maxAttempts within window', () => {
  const key = `test-limit-${Date.now()}-${Math.random()}`;
  assert.equal(checkRateLimit(key, { maxAttempts: 2, windowMs: 10_000 }).allowed, true);
  assert.equal(checkRateLimit(key, { maxAttempts: 2, windowMs: 10_000 }).allowed, true);
  const blocked = checkRateLimit(key, { maxAttempts: 2, windowMs: 10_000 });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
});

test('getClientIp extracts first x-forwarded-for IP', () => {
  const ip = getClientIp({ headers: { 'x-forwarded-for': '203.0.113.5, 10.0.0.1' } });
  assert.equal(ip, '203.0.113.5');
});

test('isAdminEmailAddress and isCallerAdmin strictly allow verified admin gmail and block spoofed/stale accounts', () => {
  assert.equal(isAdminEmailAddress('kollnerlenny@gmail.com'), true);
  assert.equal(isAdminEmailAddress('koellnerlenny@googlemail.com'), true);
  assert.equal(isAdminEmailAddress('kollnerlenny@evil.com'), false);
  assert.equal(isAdminEmailAddress('jonas@gmail.com'), false);

  assert.equal(isCallerAdmin({ uid: 'u1', email: 'kollnerlenny@gmail.com', emailVerified: true }), true);
  assert.equal(isCallerAdmin({ uid: 'u2', email: 'kollnerlenny@gmail.com', emailVerified: false }), false);
  assert.equal(isCallerAdmin({ uid: 'u3', email: 'jonas@gmail.com', emailVerified: true, isAdminClaim: false }), false);
  assert.equal(isTrueAdminAccountDoc({ id: 'jonasUid', email: 'jonas@gmail.com', isAdmin: true }), false);
  assert.equal(isTrueAdminAccountDoc({ id: 'lennyUid', email: 'kollnerlenny@gmail.com' }), true);
});

test('isStaleTestAdminProfile only flags non-admin accounts with isAdmin: true and never regular students with isAdmin: false', () => {
  const activeStaleUser = { id: 'jonasUid', isAdmin: true, email: '' };
  const activeStalePublic = { id: 'jonasUid', displayName: 'Jonas', currentClass: 11, isAdmin: true };
  const demotedStudentUser = { id: 'studentA', isAdmin: false, updatedAt: '2026-12-06T00:00:00Z' };
  const demotedStudentPublic = { id: 'studentA', displayName: 'Max', currentClass: 12, isAdmin: false };
  const hiddenPublic = { id: 'hiddenUid', displayName: 'Hidden', isHiddenFromMembers: true };
  const normalStudentUser = { id: 'studentUid', email: 'max@example.com' };
  const normalStudentPublic = { id: 'studentUid', displayName: 'Max', email: 'max@example.com', currentClass: 11 };
  const trueAdminDoc = { id: 'lennyUid', email: 'kollnerlenny@gmail.com', isAdmin: true };

  assert.equal(hasAnyAdminFlag(activeStalePublic), true);
  assert.equal(hasAnyAdminFlag(demotedStudentPublic), false);
  assert.equal(isAdminDocRecord(demotedStudentPublic), false);
  assert.equal(isAdminDocRecord(hiddenPublic), false);
  assert.equal(isAdminDocRecord(activeStaleUser), true);
  assert.equal(isAdminDocRecord(trueAdminDoc), true);

  assert.equal(isStaleTestAdminProfile(activeStaleUser, null), true);
  assert.equal(isStaleTestAdminProfile(null, activeStalePublic), true);
  assert.equal(isStaleTestAdminProfile(demotedStudentUser, demotedStudentPublic), false);
  assert.equal(isStaleTestAdminProfile(null, hiddenPublic), false);

  assert.equal(isStaleTestAdminProfile(normalStudentUser, normalStudentPublic), false);
  assert.equal(isStaleTestAdminProfile(trueAdminDoc, null), false);
});

test('classifyPublicProfilesAgainstAuth filters out deleted Auth users, disabled users, admin accounts, and deletedUid markers', () => {
  const authUsersByUid = new Map([
    ['realStudent1', { uid: 'realStudent1', email: 'anna@school.de', disabled: false }],
    ['disabledUser', { uid: 'disabledUser', email: 'old@school.de', disabled: true }],
    ['lennyAdmin', { uid: 'lennyAdmin', email: 'kollnerlenny@gmail.com', disabled: false }],
    ['deletedTestUser', { uid: 'deletedTestUser', email: 'test@school.de', disabled: false }],
  ]);

  assert.equal(isActiveRegisteredAuthUser(authUsersByUid.get('realStudent1')), true);
  assert.equal(isActiveRegisteredAuthUser(authUsersByUid.get('disabledUser')), false);
  assert.equal(isActiveRegisteredAuthUser(authUsersByUid.get('lennyAdmin')), false);

  const profileDocs = [
    { id: 'realStudent1', displayName: 'Anna', currentClass: 12 },
    { id: 'jonasGhost', displayName: 'Jonas', currentClass: 11 }, // not in Firebase Auth anymore
    { id: 'disabledUser', displayName: 'Old', currentClass: 11 },
    { id: 'lennyAdmin', displayName: 'Lenny', currentClass: 12 },
    { id: 'deletedTestUser', displayName: 'DeletedTest', currentClass: 11 },
    { id: 'demo_123', displayName: 'Demo', isDemo: true },
  ];

  const classified = classifyPublicProfilesAgainstAuth(profileDocs, authUsersByUid, {
    authVerified: true,
    adminUid: 'lennyAdmin',
    deletedUids: new Set(['deletedTestUser']),
  });

  assert.deepEqual(classified.validProfiles.map((p) => p.id), ['realStudent1']);
  assert.deepEqual(classified.adminProfileUids, ['lennyAdmin']);
  assert.deepEqual(classified.orphanProfileUids.sort(), ['deletedTestUser', 'demo_123', 'disabledUser', 'jonasGhost']);
});

test('buildRestorablePublicProfile auto-heals missing publicProfiles only for active configured non-hidden students', () => {
  const activeAuth = { uid: 'luiseUid', email: 'luise@school.de', displayName: 'Luise Auth', photoUrl: '🌿', disabled: false };
  const validConfig = { displayName: 'Luise', currentClass: 12, userAvatar: '🌿', onboardingComplete: true };

  const healed = buildRestorablePublicProfile({
    uid: 'luiseUid',
    authUser: activeAuth,
    userDoc: { id: 'luiseUid' },
    configDoc: validConfig,
    existingPublicProfile: null,
    isHidden: false,
    isDeleted: false,
    excludeUid: 'lennyAdmin',
    nowIso: '2026-12-06T10:00:00.000Z',
  });
  assert.deepEqual(healed, {
    uid: 'luiseUid',
    displayName: 'Luise',
    email: 'luise@school.de',
    currentClass: 12,
    photoUrl: '🌿',
    isHiddenFromMembers: false,
    updatedAt: '2026-12-06T10:00:00.000Z',
  });

  // Never restore when hidden, deleted, disabled, admin, stale test-admin, demo, already present, or unconfigured
  assert.equal(buildRestorablePublicProfile({ uid: 'luiseUid', authUser: activeAuth, configDoc: validConfig, isHidden: true }), null);
  assert.equal(buildRestorablePublicProfile({ uid: 'luiseUid', authUser: activeAuth, configDoc: validConfig, isDeleted: true }), null);
  assert.equal(buildRestorablePublicProfile({ uid: 'luiseUid', authUser: { ...activeAuth, disabled: true }, configDoc: validConfig }), null);
  assert.equal(buildRestorablePublicProfile({ uid: 'luiseUid', authUser: { ...activeAuth, email: 'kollnerlenny@gmail.com' }, configDoc: validConfig }), null);
  assert.equal(buildRestorablePublicProfile({ uid: 'luiseUid', authUser: activeAuth, userDoc: { isAdmin: true }, configDoc: validConfig }), null);
  assert.equal(buildRestorablePublicProfile({ uid: 'luiseUid', authUser: activeAuth, configDoc: null }), null);
  assert.equal(buildRestorablePublicProfile({ uid: 'luiseUid', authUser: activeAuth, configDoc: {} }), null);
  assert.equal(buildRestorablePublicProfile({ uid: 'luiseUid', authUser: activeAuth, configDoc: validConfig, existingPublicProfile: { uid: 'luiseUid' } }), null);
});

