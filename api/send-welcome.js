import nodemailer from 'nodemailer';
import {
    hasServiceAccountEnv,
    parseServiceAccount,
    verifyFirebaseIdToken,
} from './_fcm.js';
import {
    getClientIp,
    checkRateLimit,
    escapeHtml,
    stripHeaderControlChars,
} from './_rate-limit.js';

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"']+@([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`welcome:ip:${ip}`, { maxAttempts: 5, windowMs: 600_000 });
    if (!ipLimit.allowed) {
        res.setHeader('Retry-After', String(ipLimit.retryAfterSec));
        return res.status(429).json({ error: 'RATE_LIMITED', message: 'Zu viele Anfragen. Bitte kurz warten.' });
    }

    const sa = parseServiceAccount();
    if (!sa) {
        return res.status(503).json({
            error: hasServiceAccountEnv() ? 'MAIL_SERVER_INVALID_CONFIG' : 'MAIL_SERVER_NOT_CONFIGURED',
            message: 'Server-Konfiguration für den E-Mail-Versand ist unvollständig.',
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
    } catch {
        return res.status(401).json({ error: 'INVALID_TOKEN' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const cleanEmail = stripHeaderControlChars(body.email || '').toLowerCase();
    const rawName = stripHeaderControlChars(body.name || '');
    const isOberstufe = Boolean(body.isOberstufe);

    if (!cleanEmail || cleanEmail.length > 254 || !EMAIL_RE.test(cleanEmail)) {
        return res.status(400).json({ error: 'Ungültige E-Mail-Adresse' });
    }

    if (!caller.email || caller.email.toLowerCase() !== cleanEmail) {
        return res.status(403).json({ error: 'FORBIDDEN' });
    }

    const uidLimit = checkRateLimit(`welcome:uid:${caller.uid}`, { maxAttempts: 3, windowMs: 3_600_000 });
    if (!uidLimit.allowed) {
        res.setHeader('Retry-After', String(uidLimit.retryAfterSec));
        return res.status(429).json({ error: 'RATE_LIMITED' });
    }

    if (!process.env.GMAIL_USER || !process.env.GMAIL_PASS) {
        return res.status(200).json({ ok: true, skipped: true });
    }

    const displayRawName = (rawName || cleanEmail.split('@')[0] || 'Schüler').slice(0, 60);
    const safeHtmlName = escapeHtml(displayRawName);
    const safeSubjectName = stripHeaderControlChars(displayRawName).slice(0, 40);

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.GMAIL_USER,
            pass: process.env.GMAIL_PASS
        }
    });

    const stufenText = isOberstufe
        ? 'Viel Erfolg in der Oberstufe! Das Abitur packst du. 💪'
        : 'Viel Erfolg in der Schule! Du schaffst das. 💪';

    const stufenLabel = isOberstufe ? 'Gymnasiale Oberstufe' : 'Sekundarstufe I';

    const html = `
<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#07070f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:520px;margin:40px auto;padding:0 16px;">

    <!-- Header -->
    <div style="background:linear-gradient(135deg,#4f46e5 0%,#7c3aed 100%);border-radius:24px;padding:36px 32px;text-align:center;margin-bottom:16px;position:relative;overflow:hidden;">
      <div style="position:absolute;top:-40px;left:-20px;width:160px;height:160px;background:rgba(255,255,255,0.08);border-radius:50%;"></div>
      <div style="position:absolute;bottom:-60px;right:-20px;width:200px;height:200px;background:rgba(255,255,255,0.08);border-radius:50%;"></div>
      <div style="position:relative;z-index:1;">
        <div style="font-size:36px;margin-bottom:8px;">🎓</div>
        <h1 style="margin:0;font-size:26px;font-weight:900;color:white;letter-spacing:-0.5px;">SchoolFlow</h1>
        <p style="margin:6px 0 0;color:rgba(255,255,255,0.65);font-size:13px;font-weight:600;letter-spacing:2px;text-transform:uppercase;">${stufenLabel}</p>
      </div>
    </div>

    <!-- Main Card -->
    <div style="background:rgba(255,255,255,0.055);border:1px solid rgba(255,255,255,0.13);border-radius:24px;padding:32px;margin-bottom:16px;">
      <h2 style="margin:0 0 8px;font-size:24px;font-weight:900;color:#f1f5f9;">Hey ${safeHtmlName}! 👋</h2>
      <p style="margin:0 0 24px;color:#94a3b8;font-size:15px;line-height:1.6;">
        Willkommen bei SchoolFlow — du bist jetzt dabei. Dein Account ist eingerichtet und bereit. Hier ist alles was auf dich wartet:
      </p>

      <!-- Features -->
      <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:28px;">
        <div style="background:rgba(99,102,241,0.12);border:1px solid rgba(99,102,241,0.25);border-radius:14px;padding:14px 18px;display:flex;align-items:center;gap:16px;">
          <div style="font-size:26px;flex-shrink:0;width:36px;text-align:center;">📊</div>
          <div>
            <div style="color:#c7d2fe;font-weight:800;font-size:15px;margin-bottom:3px;">Notenverwaltung</div>
            <div style="color:#64748b;font-size:13px;line-height:1.5;">Trag deine Noten ein und behalte deinen Schnitt immer im Blick.</div>
          </div>
        </div>
        <div style="background:rgba(139,92,246,0.12);border:1px solid rgba(139,92,246,0.25);border-radius:14px;padding:14px 18px;display:flex;align-items:center;gap:16px;">
          <div style="font-size:26px;flex-shrink:0;width:36px;text-align:center;">📅</div>
          <div>
            <div style="color:#ddd6fe;font-weight:800;font-size:15px;margin-bottom:3px;">Planer & Kalender</div>
            <div style="color:#64748b;font-size:13px;line-height:1.5;">Klausuren, Tests und Aufgaben — alles an einem Ort.</div>
          </div>
        </div>
        <div style="background:rgba(56,189,248,0.10);border:1px solid rgba(56,189,248,0.2);border-radius:14px;padding:14px 18px;display:flex;align-items:center;gap:16px;">
          <div style="font-size:26px;flex-shrink:0;width:36px;text-align:center;">🎯</div>
          <div>
            <div style="color:#bae6fd;font-weight:800;font-size:15px;margin-bottom:3px;">${isOberstufe ? 'Abitur-Übersicht' : 'Lernübersicht'}</div>
            <div style="color:#64748b;font-size:13px;line-height:1.5;">${isOberstufe ? 'Simuliere deine Abiturnote und plane gezielt für die Prüfungen.' : 'Behalte den Überblick über alle Fächer und Prüfungen.'}</div>
          </div>
        </div>
      </div>

      <!-- Motivationstext -->
      <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:18px;margin-bottom:28px;text-align:center;">
        <p style="margin:0;color:#94a3b8;font-size:14px;line-height:1.7;font-style:italic;">
          ${stufenText}
        </p>
      </div>

      <!-- CTA -->
      <a href="https://schoolflow26.vercel.app" style="display:block;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:white;text-decoration:none;text-align:center;padding:18px;border-radius:50px;font-weight:900;font-size:15px;letter-spacing:0.5px;box-shadow:0 8px 24px rgba(99,102,241,0.4);">
        Jetzt loslegen →
      </a>
    </div>

    <!-- Footer -->
    <div style="text-align:center;padding:0 0 40px;">
      <p style="margin:0;color:#334155;font-size:12px;line-height:1.6;">
        SchoolFlow · Diese Mail wurde automatisch verschickt<br>
        <span style="color:#1e293b;">Du erhältst diese Mail weil du dich gerade registriert hast.</span>
      </p>
    </div>

  </div>
</body>
</html>`;

    try {
        await transporter.sendMail({
            from: `"SchoolFlow" <${process.env.GMAIL_USER}>`,
            to: cleanEmail,
            subject: `Hey ${safeSubjectName}, willkommen bei SchoolFlow! 🎓`,
            html
        });

        return res.status(200).json({ ok: true });
    } catch {
        return res.status(500).json({ error: 'E-Mail konnte nicht gesendet werden' });
    }
}
