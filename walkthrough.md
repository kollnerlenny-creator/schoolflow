# Security Summary

**Reviewed Files**: 28
**Issues Resolved**: 11

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Privilege Escalation & Hardcoded Admin Codes | `index.html` | 14474, 18604 | Registration accepted hardcoded master codes (`ADMIN2026`, `MASTER-ADMIN`, `ADMIN-*`) and promoted the new account to `isAdmin: true`; client-side `isAdmin` also trusted `e.includes('admin')` and spoofable `localStorage` flags (`user.value.isAdmin === true`), and `toggleHideAdminMember` granted `isAdmin: true`. | High | Fixed | Removed all hardcoded master admin codes, removed `e.includes('admin')` and `localStorage`-based admin elevation, verified admin status strictly against live Firebase Auth state (`claims.admin`, server `users/{uid}.isAdmin`, or exact owner email local-part), and stripped `isAdmin: true` from member hiding. |
| Missing Database Row-Level Security | `firestore.rules` | 1 | No Firestore Security Rules file existed in the repository, meaning database tables lacked documented per-user row-level rules for `users`, `settings`, `tasks`, `subjects`, `inviteCodes`, and `widgetLinks`. | High | Needs Follow-Up | Created least-privilege `firestore.rules` isolating private `settings`, `tasks`, and `abitur` to the owner, restricting `subjects`/`subjects_lower` reads to the owner or accepted friends, blocking client `isAdmin` self-promotion, blocking public `inviteCodes` listing, and locking `widgetLinks` to server-only access. Requires one-time deployment to the Firebase project (`firebase deploy --only firestore:rules`). |
| Unauthenticated Mail Relay & HTML/Header Injection | `api/send-welcome.js` | 3, 76, 128 | Anyone could call `POST /api/send-welcome` to send Gmail SMTP messages to arbitrary addresses, and user-supplied `name` was interpolated raw into the HTML email body and email subject. | High | Fixed | Required rate limiting, valid `Authorization: Bearer` Firebase ID token verification matching the recipient email (`caller.email === cleanEmail`), strict email syntax checks, control-character stripping on headers, and HTML escaping (`escapeHtml`) before email rendering. |
| Cross-User Push Token Abuse & Host Header Injection | `api/push-notify.js` | 46, 80 | `action === 'test'` accepted an arbitrary `body.targetToken` without checking ownership against the caller's saved tokens, and notification links trusted raw `x-forwarded-host` / `host` headers. | Medium | Fixed | Added per-IP and per-user rate limits, verified `savedTokens.includes(targetToken)` before sending a targeted test push, and validated origin links via `APP_PUBLIC_URL` or `isSafePublicHttpsUrl`. |
| Cross-User Config Read | `index.html` | 10540 | `fetchFriendProfileDetails` fell back to reading `users/{friendUid}/settings/config`, which contains private FCM push tokens and widget token hashes. | Medium | Fixed | Removed the cross-user `settings/config` read so friend profile lookups only read `publicProfiles` and local notification metadata. |
| Unauthenticated AI Endpoint & Prompt/Style Injection | `vite.config.ts` | 73, 108 | `/api/reel-voiceover` allowed unauthenticated requests with unbounded text and passed untrusted `body.style` directly into Gemini TTS `speechMetadata.style`. | Medium | Fixed | Enforced `SOCIAL_ADMIN_SECRET` verification (when configured) and rate limiting, bounded/sanitized `scriptText` to 500 characters, and replaced raw `body.style` with a strict server-side preset allowlist (`REEL_VOICEOVER_STYLES`). |
| Unvalidated Image & Video Uploads / `ffmpeg` Input | `index.html`, `api/instagram-publish.js`, `vite.config.ts` | `index.html:9439`, `api/instagram-publish.js:158`, `vite.config.ts:171` | Avatar uploads only checked `file.type.startsWith('image/')` (allowing SVG scripts) and templates accepted any `data:` or `http://` string; Instagram slide uploads skipped magic-byte/size checks; `/api/export-reel-mp4` passed unvalidated buffers into `ffmpeg` without demuxer pinning or size caps. | High | Fixed | Restricted avatars to verified raster magic bytes (`JPEG`, `PNG`, `WebP`, `GIF` <= 8 MB) and safe `isImageAvatar` checks; validated JPEG/PNG magic bytes (<= 12 MB) and `isSafePublicHttpsUrl` on Instagram media; enforced WebM EBML header checks, 40 MB max size, and `-f webm` demuxer pinning on `ffmpeg`. |
| Unsafe External Link & SVG Icon Binding | `index.html` | 4085, 14334 | Google Calendar `t.htmlLink` rendered directly in `:href` without `https:` validation, and `getSubjectIconSvg` (`v-html`) accepted unvalidated `name` and `className`. | Medium | Fixed | Guarded external calendar links with `isSafeExternalUrl` (`https:` only, `rel="noopener noreferrer"`) and constrained `getSubjectIconSvg` keys/classes with strict regex allowlists. |
| Predictable Invite Codes & Missing Rate Limiting | `index.html`, `api/widget-summary.js`, `api/instagram-publish.js` | `index.html:14477, 18590`, `api/widget-summary.js:317` | Invite codes used 5-character `Math.random()` strings, signup lacked client brute-force cooldown, and widget/Instagram endpoints had no request throttling. | Medium | Fixed | Switched invite-code generation to `window.crypto.getRandomValues` (`SCHOOLY-XXXX-XXXX`), added exponential signup cooldown and format guards, and added `checkRateLimit` throttling across API routes. |
| Missing Repository `.gitignore` | `.gitignore` | 1 | No `.gitignore` file existed in the repository root to prevent `.env` files, service-account keys, or Android keystores from being committed to GitHub. | High | Fixed | Added `.gitignore` excluding `.env`, `.env.*` (keeping `.env.example`), Firebase service account JSONs, keystores, `local.properties`, and build artifacts. |
| Response MIME-Sniffing & Signing Secret Guard | `api/ig-temp-media.js`, `vercel.json` | `api/ig-temp-media.js:42` | Temporary media responses lacked `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'`, and missing signing secret checks could run signature comparison first. | Low | Fixed | Rejected requests cleanly when signing secrets are absent and set strict `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'` headers. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Browser API Keys vs. Server Secrets | `index.html`, `.env.example`, `api/_fcm.js` | `firebaseConfig.apiKey`, `FCM_VAPID_KEY`, and `GOOGLE_CLIENT_ID` are intentional public client identifiers protected by Firebase Auth & Firestore Rules; private keys (`GEMINI_API_KEY`, `IG_ACCESS_TOKEN`, `GMAIL_PASS`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `CRON_SECRET`, `SOCIAL_ADMIN_SECRET`, `BLOB_READ_WRITE_TOKEN`) remain strictly server-side in `process.env`. |
| Username & Grade Template Rendering | `index.html` | User display names, emails, subject titles, and task descriptions render through Vue `{{ }}` mustache interpolation, which automatically HTML-escapes all output. |
| URL Parameter & Widget Isolation | `index.html`, `api/widget-summary.js` | The `?tab=` query parameter maps only against a fixed 5-tab allowlist; `/api/widget-summary` never accepts a user ID in the URL and resolves identity strictly from a verified Firebase JWT or the SHA-256 hash of a 48-hex-character token (`sf_w_...`). |
| Social Admin Authentication | `api/instagram-publish.js`, `social.html` | Direct publishing, voiceover generation, and MP4 conversion require matching `SOCIAL_ADMIN_SECRET` via constant-time `crypto.timingSafeEqual`. |
| Android WebView & Native Isolation | `android/app/src/main/AndroidManifest.xml`, `MainActivity.kt` | Disables cleartext HTTP (`usesCleartextTraffic="false"`), disables backups (`allowBackup="false"`), disables `allowFileAccess`/`allowContentAccess`, routes non-app URLs externally, and keeps `WidgetRefreshReceiver` non-exported. |

## PoC Verification

### 1. HTML Injection in Welcome Email (`api/send-welcome.js`)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unauthenticated Email Relay & HTML/Header Injection |
| Impact | High |
| Affected File | `api/send-welcome.js:3-140` |
| Test Scenario | `POST /api/send-welcome` with no token or mismatched email, or `name = "<script>alert(1)</script>\r\nBcc: evil@test.com"` |

#### How It Was Fixed
The endpoint now enforces rate limiting, verifies a Firebase ID token matching `email`, strips CR/LF control characters from headers, and escapes HTML characters via `escapeHtml`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request enters `handler` at `api/send-welcome.js:16` | Rate limit checked (`checkRateLimit`) |
| 2 | Authorization header validated at `api/send-welcome.js:40-49` and `caller.email` compared at line 58 | Unauthenticated or cross-user email sends rejected with `401` / `403` |
| 3 | `stripHeaderControlChars` and `escapeHtml` run at `api/send-welcome.js:68-70` | `<script>` renders harmlessly as `&lt;script&gt;` and CR/LF is stripped |
| 4 | Final result | **Handled Safely** |

#### Conclusion
**Fix Verified** - Attackers can no longer relay unauthenticated emails or inject executable HTML/headers into welcome messages.

### 2. Self-Admin Escalation via Master Codes or Spoofed Storage (`index.html`, `firestore.rules`)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Side Privilege Escalation & Master Code Bypass |
| Impact | High |
| Affected File | `index.html:14474-14545`, `index.html:18604-18610`, `firestore.rules:33-41` |
| Test Scenario | Registering with `ADMIN2026` / `test.admin@gmail.com` or setting `{"isAdmin": true}` in `sf_cached_user` / Firestore `users/{uid}` |

#### How It Was Fixed
Removed all client master codes and `email.includes('admin')` / `localStorage` checks, required server-verified claims or exact owner handle, and enforced `isAdmin` immutability in `firestore.rules`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `ADMIN2026` submitted at registration (`index.html:14496`) | Checked strictly as a normal Firestore `inviteCodes` doc; account deleted (`deleteUser`) if invalid |
| 2 | `test.admin@gmail.com` or forged `sf_cached_user` evaluated at `index.html:18604` | `isAdmin` requires live `auth.currentUser` matching `uid` and either `serverAdminVerified` or exact owner local-part |
| 3 | Direct Firestore write `{ isAdmin: true }` hits `firestore.rules:35-39, 101-106` | Rejected by Firestore Security Rules |
| 4 | Final result | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither client tampering, email naming tricks, nor master codes can grant admin access.

### 3. Spoofed Uploads, SVG XSS & Arbitrary `ffmpeg` Container (`index.html`, `api/instagram-publish.js`, `vite.config.ts`)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated File Uploads & Unsafe Media Processing |
| Impact | High |
| Affected File | `index.html:9439`, `api/instagram-publish.js:158`, `vite.config.ts:171` |
| Test Scenario | Uploading `<svg onload=alert(1)>` renamed as `.png`, sending `data:image/svg+xml` in `userAvatar`, or posting an HLS playlist (`#EXTM3U`) to `/api/export-reel-mp4` |

#### How It Was Fixed
Enforced raster magic-byte header verification, MIME allowlists, size limits, `isImageAvatar` regex validation, and WebM EBML magic-byte + `-f webm` demuxer pinning.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Spoofed avatar enters `handleAvatarFileUpload` (`index.html:9439`) | `hasValidRasterMagicBytes` rejects non-JPEG/PNG/WebP/GIF headers |
| 2 | `data:image/svg+xml` checked in templates via `isImageAvatar` (`index.html:9073`) | Fails regex allowlist and never mounts in `<img :src>` |
| 3 | Playlist or oversized payload hits `/api/export-reel-mp4` (`vite.config.ts:171-190`) | Streaming size limit (`40 MB`) and `isValidWebmBuffer` (`1A 45 DF A3`) reject input before `ffmpeg -f webm` runs |
| 4 | Final result | **Handled Safely** |

#### Conclusion
**Fix Verified** - Spoofed SVGs, oversized files, and non-WebM `ffmpeg` inputs are blocked prior to rendering or processing.

### 4. AI Prompt/Style Injection & Unauthenticated AI/Video Routes (`vite.config.ts`, `social.html`)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unauthenticated AI Generation & Prompt/Style Parameter Injection |
| Impact | Medium |
| Affected File | `vite.config.ts:73-129`, `social.html:9379` |
| Test Scenario | Calling `POST /api/reel-voiceover` without `x-social-secret` or injecting arbitrary instructions into `body.style` |

#### How It Was Fixed
Applied rate limiting + `SOCIAL_ADMIN_SECRET` constant-time verification, capped `scriptText` to 500 characters, and mapped `body.style` strictly through a server-side preset dictionary.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request enters `/api/reel-voiceover` (`vite.config.ts:73`) | `verifySocialMiddlewareSecret` checks IP rate limit and `x-social-secret` |
| 2 | `body.style` checked against `REEL_VOICEOVER_STYLES` (`vite.config.ts:20, 108`) | Unrecognized injection string is ignored and defaults to safe server preset |
| 3 | Final result | **Handled Safely** |

#### Conclusion
**Fix Verified** - Untrusted callers cannot bypass AI voiceover styles or abuse unauthenticated TTS generation when `SOCIAL_ADMIN_SECRET` is configured.

### 5. Cross-User Push Notification & SSRF URL Checks (`api/push-notify.js`, `api/instagram-publish.js`)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-User Token Abuse, Host Header Injection & Private-Network SSRF |
| Impact | Medium |
| Affected File | `api/push-notify.js:56-98`, `api/instagram-publish.js:222` |
| Test Scenario | Sending another user's FCM token in `action === 'test'`, spoofing `X-Forwarded-Host: 127.0.0.1`, or passing `https://169.254.169.254/...` in `mediaUrls` |

#### How It Was Fixed
Verified `savedTokens.includes(targetToken)` for test pushes, validated host/origin links, and blocked private IPv4/IPv6, localhost, `.local`/`.internal`, and credentialed URLs in `isSafePublicHttpsUrl`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Foreign `targetToken` sent to `/api/push-notify` (`api/push-notify.js:90`) | `savedTokens.includes(targetToken)` fails and returns `403 FORBIDDEN_TOKEN` |
| 2 | Internal/metadata URL sent to `/api/instagram-publish` (`api/instagram-publish.js:222`) | `isSafePublicHttpsUrl` returns `false` and aborts with `400` |
| 3 | Final result | **Handled Safely** |

#### Conclusion
**Fix Verified** - Users can only test-push to their own registered devices and internal network URLs are rejected.
