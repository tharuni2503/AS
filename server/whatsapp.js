'use strict';

/**
 * Best-effort WhatsApp notification for new enquiries.
 *
 * Supports Meta WhatsApp Cloud API when configured:
 *   WHATSAPP_TOKEN            - permanent/token access token
 *   WHATSAPP_PHONE_NUMBER_ID  - sender phone number id
 *   WHATSAPP_ADMIN_TO         - recipient number in international format, digits only (e.g. 919182703079)
 *
 * If not configured, the notification is skipped and the enquiry flow continues.
 */

const TOKEN = String(process.env.WHATSAPP_TOKEN || '').trim();
const PHONE_NUMBER_ID = String(process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
const ADMIN_TO = String(process.env.WHATSAPP_ADMIN_TO || process.env.ADMIN_WHATSAPP || '').trim().replace(/\D/g, '');

function isConfigured() {
  return Boolean(TOKEN && PHONE_NUMBER_ID && ADMIN_TO);
}

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

function buildMessage(enquiry) {
  const lines = [
    'New enquiry received',
    '',
    'Name: ' + (enquiry.name || '-'),
    'Phone: ' + (enquiry.phone || '-'),
    'Product: ' + (enquiry.product || '-'),
    'Amount: ' + (enquiry.amount || '-'),
    'City: ' + (enquiry.city || '-'),
    'Source: ' + (enquiry.source || '-'),
    'ID: ' + (enquiry.id || '-')
  ];
  if (enquiry.message) lines.push('', 'Message: ' + String(enquiry.message).slice(0,500));
  return lines.join('\n').slice(0, 1000);
}

async function sendEnquiryNotification(enquiry) {
  if (!isConfigured()) {
    console.log('[whatsapp] skipped (not configured) for enquiry', enquiry && enquiry.id);
    return { sent: false, reason: 'not_configured' };
  }
  const to = ADMIN_TO;
  const body = buildMessage(enquiry || {});
  const url = 'https://graph.facebook.com/v20.0/' + encodeURIComponent(PHONE_NUMBER_ID) + '/messages';
  const payload = {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { preview_url: false, body }
  };
  try {
    const ctrl = (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(10000) : undefined;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + TOKEN,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: ctrl
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data && data.error && data.error.message ? data.error.message : ('HTTP ' + res.status);
      console.warn('[whatsapp] send failed:', msg);
      return { sent: false, reason: 'send_failed', error: msg };
    }
    console.log('[whatsapp] enquiry notification sent', enquiry && enquiry.id);
    return { sent: true, id: data && data.messages && data.messages[0] && data.messages[0].id };
  } catch (error) {
    console.warn('[whatsapp] send error:', error && error.message ? error.message : error);
    return { sent: false, reason: 'send_error', error: error && error.message };
  }
}

module.exports = { isConfigured, sendEnquiryNotification, buildMessage };
