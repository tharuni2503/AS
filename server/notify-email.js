'use strict';

const nodemailer = require('nodemailer');

const ADMIN_NOTIFY_EMAIL = String(process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL || 'tharunilodi@gmail.com').trim().toLowerCase();
const SMTP_HOST = String(process.env.SMTP_HOST || '').trim();
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_SECURE = String(process.env.SMTP_SECURE || '').trim().toLowerCase() === 'true' || SMTP_PORT === 465;
const SMTP_USER = String(process.env.SMTP_USER || '').trim();
const SMTP_PASS = String(process.env.SMTP_PASS || '').trim();
const SMTP_FROM = String(process.env.SMTP_FROM || process.env.MAIL_FROM || SMTP_USER || ADMIN_NOTIFY_EMAIL).trim();
const RESEND_API_KEY = String(process.env.RESEND_API_KEY || '').trim();
const SITE_URL = String(process.env.SITE_URL || 'https://as-1ysm.onrender.com').replace(/\/+$/, '');

let transporter = null;

function isConfigured() {
  return Boolean(RESEND_API_KEY || (SMTP_HOST && SMTP_FROM && (SMTP_PASS || SMTP_USER)));
}

function getTransporter() {
  if (!isConfigured()) return null;
  if (transporter) return transporter;
  const opts = {
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  };
  if (SMTP_USER || SMTP_PASS) {
    opts.auth = { user: SMTP_USER, pass: SMTP_PASS };
  }
  transporter = nodemailer.createTransport(opts);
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
  return parts.join(' · ').slice(0, 240);
}

function adminSubject(enquiry) {
  return `New ${kindLabel(enquiry).toLowerCase()}: ${String(enquiry && enquiry.product || 'General').slice(0, 60)}`;
}

function adminText(enquiry) {
  const e = enquiry || {};
  return [
    `New ${kindLabel(e).toLowerCase()} received`,
    '',
    `ID: ${e.id || '-'}`,
    `Name: ${e.name || '-'}`,
    `Phone: ${e.phone || '-'}`,
    `Email: ${e.email || '-'}`,
    `Product/Type: ${e.product || '-'}`,
    `Amount: ${e.amount || '-'}`,
    `City: ${e.city || '-'}`,
    `Source: ${e.source || '-'}`,
    `Received: ${fmtTime(e.receivedAt)}`,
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
    ['ID', e.id], ['Name', e.name], ['Phone', e.phone], ['Email', e.email],
    ['Product/Type', e.product], ['Amount', e.amount], ['City', e.city],
    ['Source', e.source], ['Received', fmtTime(e.receivedAt)]
  ].filter(([, v]) => String(v || '').trim());
  const rowsHtml = rows.map(([k, v]) => `<tr><td style="padding:8px 10px;border:1px solid #e6e1d8;font-weight:600;color:#24324a;white-space:nowrap">${esc(k)}</td><td style="padding:8px 10px;border:1px solid #e6e1d8;color:#334155">${esc(v)}</td></tr>`).join('');
  return `<!doctype html><html><body style="margin:0;background:#f8f7f2;font-family:Arial,sans-serif;color:#24324a">
  <div style="max-width:680px;margin:0 auto;padding:24px">
    <div style="background:#0B1F3B;color:#f8f7f2;padding:20px 24px;border-radius:12px 12px 0 0">
      <div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.8">AS Financial Services &amp; Solutions</div>
      <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3">New ${esc(kindLabel(e).toLowerCase())} received</h1>
    </div>
    <div style="background:#ffffff;padding:20px 24px;border:1px solid #e6e1d8;border-top:0;border-radius:0 0 12px 12px">
      <p style="margin:0 0 16px;color:#475569">A new ${esc(kindLabel(e).toLowerCase())} was submitted on the website.</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${rowsHtml}</table>
      <div style="margin-top:16px">
        <div style="font-weight:600;margin-bottom:6px;color:#24324a">Message</div>
        <div style="padding:12px 14px;background:#f8f7f2;border:1px solid #e6e1d8;border-radius:8px;white-space:pre-wrap">${esc(String(e.message || '-').slice(0, 2000))}</div>
      </div>
      <p style="margin:18px 0 0"><a href="${esc(SITE_URL)}/admin.html" style="display:inline-block;background:#0B1F3B;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600">Open admin dashboard</a></p>
    </div>
    <p style="margin:14px 4px 0;font-size:12px;color:#6b7280">Automated notification from AS Financial Services &amp; Solutions.</p>
  </div></body></html>`;
}

function customerSubject(enquiry) {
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

async function sendViaResend({ to, subject, text, html, replyTo }) {
  const payload = {
    from: SMTP_FROM,
    to: [to],
    subject,
    text,
    html
  };
  if (replyTo) payload.reply_to = replyTo;
  const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 15000) : null;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + RESEND_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (data && (data.message || data.error || data.name)) || ('HTTP ' + res.status);
      throw new Error('Resend: ' + msg);
    }
    console.log('[email] sent via Resend:', subject, '->', String(to).replace(/(.{2}).+(@.*)/, '$1***$2'));
    return { sent: true, id: data && data.id ? data.id : '' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function sendMail({ to, subject, text, html, replyTo }) {
  if (RESEND_API_KEY) {
    try {
      return await sendViaResend({ to, subject, text, html, replyTo });
    } catch (error) {
      console.warn('[email] Resend send failed:', error && error.message ? error.message : error);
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
    console.log('[email] sent:', subject, '->', String(to).replace(/(.{2}).+(@.*)/, '$1***$2'));
    return { sent: true, id: info && info.messageId };
  } catch (error) {
    console.warn('[email] send failed:', error && error.message ? error.message : error);
    return { sent: false, reason: 'send_failed', error: error && error.message ? String(error.message) : 'send_failed' };
  }
}

async function sendEnquiryAdminEmail(enquiry) {
  if (!isConfigured()) {
    console.log('[email] admin enquiry skipped (not configured)', enquiry && enquiry.id);
    return { sent: false, reason: 'not_configured' };
  }
  return sendMail({
    to: ADMIN_NOTIFY_EMAIL,
    subject: adminSubject(enquiry),
    text: adminText(enquiry),
    html: adminHtml(enquiry),
    replyTo: enquiry && enquiry.email ? String(enquiry.email) : undefined
  });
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
