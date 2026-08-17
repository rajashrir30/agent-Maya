const express = require('express');
const bodyParser = require('body-parser');
const crypto = require('crypto');

const app = express();
app.use(bodyParser.json());

const PORT = Number(process.env.PORT || 3000);
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'maya-demo-shared-secret';

// Deliberately fake demo record. No debt data is returned by verification.
const customer = {
  customer_id: 'cust_rahul_sharma_001', name: 'Rahul Sharma', pin: '4827',
  loan_type: 'personal loan', overdue_amount: 8499, days_past_due: 12,
  due_date: '2026-08-04'
};
const verifiedSessions = new Set(); // call_id values that passed verification
const ptps = [], paymentLinks = [], escalations = [], dispositions = [];

function payload(req) {
  const value = req.body?.message?.functionCall?.parameters || req.body?.message?.toolCall?.function?.arguments || req.body?.parameters || req.body || {};
  if (typeof value === 'string') { try { return JSON.parse(value); } catch (_) { return {}; } }
  return value;
}
function callId(req) { return req.body?.message?.call?.id || req.body?.call?.id || req.body?.call_id || req.get('x-call-id') || 'unknown-call'; }
function requireAuth(req, res, next) {
  const supplied = req.get('x-maya-webhook-secret') || (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (supplied !== WEBHOOK_SECRET) return res.status(401).json({ error: 'unauthorized' });
  next();
}
function ok(res, result) { return res.json(result); }
function requireFields(data, fields, res) {
  const missing = fields.filter((field) => data[field] === undefined || data[field] === null || data[field] === '');
  if (missing.length) { res.status(400).json({ error: `missing required fields: ${missing.join(', ')}` }); return false; }
  return true;
}

app.get('/health', (_req, res) => res.json({ ok: true, service: 'maya-mock-backend' }));

// Vapi function: verify two factors. Keep account information out of this response.
app.post('/tools/verify_customer', requireAuth, (req, res) => {
  const data = payload(req), id = callId(req);
  if (!requireFields(data, ['name_spoken', 'dob_or_pin', 'phone_last4'], res)) return;
  const verified = String(data.name_spoken).trim().toLowerCase() === customer.name.toLowerCase()
    && String(data.dob_or_pin).trim() === customer.pin
    && String(data.phone_last4).trim() === customer.pin.slice(-4);
  if (verified) verifiedSessions.add(id);
  ok(res, { verified, customer_id: verified ? customer.customer_id : null, reason: verified ? 'identity verified' : 'details did not match' });
});

// Vapi function: disclosure gate. Verification is tied to the originating call_id.
app.post('/tools/get_account_details', requireAuth, (req, res) => {
  const data = payload(req);
  if (!requireFields(data, ['customer_id'], res)) return;
  if (data.customer_id !== customer.customer_id || !verifiedSessions.has(callId(req))) return res.status(403).json({ error: 'verification required' });
  ok(res, { loan_type: customer.loan_type, overdue_amount: customer.overdue_amount, days_past_due: customer.days_past_due, due_date: customer.due_date });
});

app.post('/tools/log_promise_to_pay', requireAuth, (req, res) => {
  const data = payload(req); if (!requireFields(data, ['customer_id', 'amount', 'promise_date', 'channel'], res)) return;
  const ptp_id = `ptp_${crypto.randomUUID()}`; ptps.push({ ptp_id, ...data, created_at: new Date().toISOString() }); ok(res, { logged: true, ptp_id });
});

app.post('/tools/send_payment_link', requireAuth, (req, res) => {
  const data = payload(req); if (!requireFields(data, ['customer_id', 'amount', 'channel'], res)) return;
  const link = 'https://pay.kapture.mock/xyz123'; paymentLinks.push({ ...data, link, created_at: new Date().toISOString() }); ok(res, { sent: true, link });
});

app.post('/tools/escalate_to_agent', requireAuth, (req, res) => {
  const data = payload(req); if (!requireFields(data, ['customer_id', 'reason', 'transcript_summary'], res)) return;
  const ticket_id = `ticket_${crypto.randomUUID()}`; escalations.push({ ticket_id, ...data, created_at: new Date().toISOString() }); ok(res, { escalated: true, ticket_id });
});

app.post('/tools/mark_disposition', requireAuth, (req, res) => {
  const data = payload(req); const allowed = ['promise_to_pay', 'already_paid', 'disputed', 'wrong_person', 'do_not_call', 'callback_requested', 'no_answer_voicemail', 'escalated_human', 'abusive_terminated'];
  if (!requireFields(data, ['customer_id', 'call_id', 'disposition', 'notes'], res)) return;
  if (!allowed.includes(data.disposition)) return res.status(400).json({ error: 'invalid disposition' });
  dispositions.push({ ...data, created_at: new Date().toISOString() }); ok(res, { logged: true });
});

app.get('/admin/logs', (_req, res) => res.json({ ptps, paymentLinks, escalations, dispositions }));
app.use((err, _req, res, _next) => res.status(400).json({ error: err.message || 'invalid request' }));
app.listen(PORT, () => console.log(`Maya mock backend listening on http://localhost:${PORT}`));
