'use strict';

const nodemailer = require('nodemailer');

// Gmail SMTP (preferred). Use a Google App Password, not your Gmail login password.
const SMTP_HOST = String(process.env.SMTP_HOST || 'smtp.gmail.com').trim();
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_SECURE = String(process.env.SMTP_SECURE || 'true').trim().toLowerCase() !== 'false' && SMTP_PORT !== 587 ? true : String(process.env.SMTP_SECURE || '').trim().toLowerCase() === 'true' || SMTP_PORT === 465;
const SMTP_USER = String(process.env.GMAIL_USER || process.env.SMTP_USER || process.env.SMTP_USERNAME || '').trim();
const SMTP_PASS = String(process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS || process.env.SMTP_PASSWORD || '').replace(/\s+/g, '').trim();
const ADMIN_NOTIFY_EMAIL = String(process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const SMTP_FROM = String(process.env.SMTP_FROM || process.env.MAIL_FROM || SMTP_USER || ADMIN_NOTIFY_EMAIL).trim();
const SITE_URL = String(process.env.SITE_URL || process.env.APP_URL || process.env.PUBLIC_URL || 'https://as-1ysm.onrender.com').replace(/\/+$/, '');
const BREVO_API_KEY = String(process.env.BREVO_API_KEY || process.env.SENDINBLUE_API_KEY || '').trim();

let transporter = null;
const sentEnquiryIds = new Set(); // defense-in-depth against duplicate sends in this process

function isConfigured() {
  return Boolean((BREVO_API_KEY && ADMIN_NOTIFY_EMAIL) || (SMTP_HOST && SMTP_USER && SMTP_PASS && ADMIN_NOTIFY_EMAIL));
}

function getTransporter() {
  if (!isConfigured()) return null;
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
  return transporter;
}

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtTime(iso) {
  try {
    return new Date(iso || Date.now()).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true });
  } catch {
    return String(iso || '');
  }
}

function kindLabel(enquiry) {
  const type = String(enquiry && enquiry.enquiryType || '').toLowerCase();
  if (type === 'career') return 'Career application';
  if (type === 'partner') return 'Partner enquiry';
  return 'Loan enquiry';
}

function summaryLine(enquiry) {
  const parts = [enquiry && enquiry.name, enquiry && enquiry.phone, enquiry && enquiry.product].filter(Boolean);
  return parts.join(' - ').slice(0, 240);
}

function adminSubject(enquiry) {
  return `New ${kindLabel(enquiry).toLowerCase()}: ${String(enquiry && enquiry.product || 'General').slice(0, 60)}`;
}

function adminText(enquiry) {
  const e = enquiry || {};
  return [
    `New ${kindLabel(e).toLowerCase()} received`,
    '',
    `Enquiry ID: ${e.id || '-'}`,
    `Submission date: ${fmtTime(e.receivedAt)}`,
    `Name: ${e.name || '-'}`,
    `Phone: ${e.phone || '-'}`,
    `Email: ${e.email || '-'}`,
    `Loan type: ${e.product || e.enquiryType || '-'}`,
    `Requested amount: ${e.amount || '-'}`,
    `City: ${e.city || '-'}`,
    `Source: ${e.source || '-'}`,
    '',
    'Message:',
    String(e.message || '-').slice(0, 2000),
    '',
    `Admin: ${SITE_URL}/admin.html`
  ].join('\n');
}

function adminHtml(enquiry) {
  const e = enquiry || {};
  const rows = [
    ['Enquiry ID', e.id],
    ['Submission date', fmtTime(e.receivedAt)],
    ['Name', e.name],
    ['Phone number', e.phone],
    ['Email', e.email],
    ['Loan type', e.product || e.enquiryType],
    ['Requested amount', e.amount],
    ['City', e.city],
    ['Source', e.source]
  ].filter(([, v]) => String(v || '').trim());
  const rowsHtml = rows.map(([k, v]) => `<tr><td style="padding:8px 10px;border:1px solid #e6e1d8;font-weight:600;color:#24324a;white-space:nowrap">${esc(k)}</td><td style="padding:8px 10px;border:1px solid #e6e1d8;color:#334155">${esc(v)}</td></tr>`).join('');
  return `<!doctype html><html><body style="margin:0;background:#f8f7f2;font-family:Arial,sans-serif;color:#24324a">
  <div style="max-width:680px;margin:0 auto;padding:24px">
    <div style="background:#0B1F3B;color:#f8f7f2;padding:20px 24px;border-radius:12px 12px 0 0">
      <div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.8">AS Financial Services &amp; Solutions</div>
      <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3">New ${esc(kindLabel(e).toLowerCase())} received</h1>
    </div>
    <div style="background:#ffffff;padding:20px 24px;border:1px solid #e6e1d8;border-top:0;border-radius:0 0 12px 12px">
      <p style="margin:0 0 16px;color:#475569">A new ${esc(kindLabel(e).toLowerCase())} was saved successfully.</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${rowsHtml}</table>
      <div style="margin-top:16px">
        <div style="font-weight:600;margin-bottom:6px;color:#24324a">Message</div>
        <div style="padding:12px 14px;background:#f8f7f2;border:1px solid #e6e1d8;border-radius:8px;white-space:pre-wrap">${esc(String(e.message || '-').slice(0, 2000))}</div>
      </div>
      <p style="margin:18px 0 0"><a href="${esc(SITE_URL)}/admin.html" style="display:inline-block;background:#0B1F3B;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600">Open admin dashboard</a></p>
    </div>
    <p style="margin:14px 4px 0;font-size:12px;color:#6b7280">Automated notification from AS Financial Services &amp; Solutions. Contains customer enquiry data for internal use only.</p>
  </div></body></html>`;
}

function customerSubject() {
  return 'We received your enquiry - AS Financial Services & Solutions';
}

function customerText(enquiry) {
  const e = enquiry || {};
  return [
    `Hello ${e.name || 'there'},`,
    '',
    `Thank you for contacting AS Financial Services & Solutions. We have received your ${kindLabel(e).toLowerCase()}${e.product ? ` for ${e.product}` : ''}.`,
    '',
    `Reference: ${e.id || '-'}`,
    `Received: ${fmtTime(e.receivedAt)}`,
    '',
    'Our team will review your details and contact you during business hours.',
    'Loan approval, eligibility, rates, and terms are determined by the respective lender.',
    '',
    'Contact us:',
    '+91 91827 03079',
    'asfinancialservicesandsolution@gmail.com',
    SITE_URL
  ].join('\n');
}

function customerHtml(enquiry) {
  const e = enquiry || {};
  return `<!doctype html><html><body style="margin:0;background:#f8f7f2;font-family:Arial,sans-serif;color:#24324a">
  <div style="max-width:680px;margin:0 auto;padding:24px">
    <div style="background:#0B1F3B;color:#f8f7f2;padding:20px 24px;border-radius:12px 12px 0 0">
      <div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.8">AS Financial Services &amp; Solutions</div>
      <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3">We received your enquiry</h1>
    </div>
    <div style="background:#ffffff;padding:20px 24px;border:1px solid #e6e1d8;border-top:0;border-radius:0 0 12px 12px">
      <p style="margin:0 0 12px">Hello ${esc(e.name || 'there')},</p>
      <p style="margin:0 0 12px;color:#475569">Thank you for contacting AS Financial Services &amp; Solutions. We have received your ${esc(kindLabel(e).toLowerCase())}${e.product ? ` for <strong>${esc(e.product)}</strong>` : ''}.</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:14px 0">
        <tr><td style="padding:8px 10px;border:1px solid #e6e1d8;font-weight:600;color:#24324a">Reference</td><td style="padding:8px 10px;border:1px solid #e6e1d8;color:#334155">${esc(e.id || '-')}</td></tr>
        <tr><td style="padding:8px 10px;border:1px solid #e6e1d8;font-weight:600;color:#24324a">Received</td><td style="padding:8px 10px;border:1px solid #e6e1d8;color:#334155">${esc(fmtTime(e.receivedAt))}</td></tr>
      </table>
      <p style="margin:0 0 10px;color:#475569">Our team will review your details and contact you during business hours.</p>
      <p style="margin:0 0 16px;font-size:13px;color:#6b7280">Loan approval, eligibility, rates, and terms are determined by the respective lender.</p>
      <p style="margin:0;color:#334155"><strong>Contact:</strong> +91 91827 03079<br><strong>Email:</strong> asfinancialservicesandsolution@gmail.com<br><a href="${esc(SITE_URL)}" style="color:#0B1F3B">${esc(SITE_URL)}</a></p>
    </div>
    <p style="margin:14px 4px 0;font-size:12px;color:#6b7280">This is an automated confirmation. Please do not share sensitive passwords or OTPs by email.</p>
  </div></body></html>`;
}

function parseFrom(value) {
  const raw = String(value || '').trim();
  const m = raw.match(/^(.*)<([^>]+)>$/);
  if (m) return { name: m[1].trim().replace(/^"|"$/g, ''), email: m[2].trim() };
  return { name: '', email: raw };
}

async function sendViaBrevo({ to, subject, text, html, replyTo }) {
  const from = parseFrom(SMTP_FROM);
  const payload = {
    sender: from.email ? { name: from.name || undefined, email: from.email } : { email: SMTP_FROM },
    to: [{ email: to }],
    subject,
    textContent: text,
    htmlContent: html
  };
  if (replyTo) {
    const r = parseFrom(replyTo);
    payload.replyTo = r.email ? { email: r.email, name: r.name || undefined } : { email: replyTo };
  }
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json', 'accept': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data && (data.message || data.code || data.error)) || ('HTTP ' + res.status);
    throw new Error('Brevo: ' + msg);
  }
  return { id: data && data.messageId ? data.messageId : '' };
}

async function sendMail({ to, subject, text, html, replyTo }) {
  if (BREVO_API_KEY && ADMIN_NOTIFY_EMAIL) {
    try {
      const info = await sendViaBrevo({ to, subject, text, html, replyTo });
      console.log('[email] sent via Brevo:', subject, '-> configured recipient');
      return { sent: true, id: info && info.id };
    } catch (error) {
      console.warn('[email] Brevo send failed:', error && error.message ? error.message : error);
      return { sent: false, reason: 'send_failed', error: error && error.message ? String(error.message) : 'send_failed' };
    }
  }

  const tx = getTransporter();
  if (!tx) {
    console.log('[email] skipped (not configured):', subject);
    return { sent: false, reason: 'not_configured' };
  }
  const msg = {
    from: SMTP_FROM,
    to,
    subject,
    text,
    html
  };
  if (replyTo) msg.replyTo = replyTo;
  try {
    const info = await tx.sendMail(msg);
    console.log('[email] sent:', subject, '-> configured recipient');
    return { sent: true, id: info && info.messageId };
  } catch (error) {
    console.warn('[email] send failed:', error && error.message ? error.message : error);
    return { sent: false, reason: 'send_failed', error: error && error.message ? String(error.message) : 'send_failed' };
  }
}

async function sendEnquiryAdminEmail(enquiry) {
  const id = String(enquiry && enquiry.id || '').trim();
  if (!id) return { sent: false, reason: 'missing_enquiry_id' };
  if (sentEnquiryIds.has(id)) {
    console.log('[email] admin enquiry skipped (duplicate send guard)', id);
    return { sent: false, reason: 'duplicate' };
  }
  if (!isConfigured()) {
    console.log('[email] admin enquiry skipped (not configured)', id);
    return { sent: false, reason: 'not_configured' };
  }
  const result = await sendMail({
    to: ADMIN_NOTIFY_EMAIL,
    subject: adminSubject(enquiry),
    text: adminText(enquiry),
    html: adminHtml(enquiry),
    replyTo: enquiry && enquiry.email ? String(enquiry.email) : undefined
  });
  if (result && result.sent) sentEnquiryIds.add(id);
  return result;
}

async function sendEnquiryCustomerEmail(enquiry) {
  const to = String(enquiry && enquiry.email || '').trim().toLowerCase();
  if (!to) return { sent: false, reason: 'no_customer_email' };
  if (!isConfigured()) {
    console.log('[email] customer confirmation skipped (not configured)', enquiry && enquiry.id);
    return { sent: false, reason: 'not_configured' };
  }
  return sendMail({
    to,
    subject: customerSubject(enquiry),
    text: customerText(enquiry),
    html: customerHtml(enquiry)
  });
}

async function sendEnquiryNotifications(enquiry) {
  const result = { admin: null, customer: null };
  try { result.admin = await sendEnquiryAdminEmail(enquiry); }
  catch (e) { result.admin = { sent: false, reason: 'error', error: e && e.message }; }
  // Customer confirmation remains optional/best-effort and never blocks admin notification.
  try { result.customer = await sendEnquiryCustomerEmail(enquiry); }
  catch (e) { result.customer = { sent: false, reason: 'error', error: e && e.message }; }
  return result;
}

module.exports = {
  isConfigured,
  sendEnquiryAdminEmail,
  sendEnquiryCustomerEmail,
  sendEnquiryNotifications,
  adminSubject,
  customerSubject
};
