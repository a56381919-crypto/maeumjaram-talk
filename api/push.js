/* 마음자람 톡 · 웹 푸시 알림 API
 * GET  /api/push?action=key      → VAPID 공개키 (구독용, 비밀 아님)
 * POST /api/push {action:...}    → key · subscribe · unsubscribe · read · unread · test
 * 모든 구독·읽음 RPC 는 토큰(세션)으로 본인을 확인한다. */
'use strict';

const L = require('./_lib.js');
const P = require('./_push.js');

function queryOf(req) {
  if (req && req.query && typeof req.query === 'object') return req.query;
  try {
    const u = new URL(req.url || '/', 'http://localhost');
    const q = {};
    u.searchParams.forEach(function (v, k) { q[k] = v; });
    return q;
  } catch (e) { return {}; }
}

async function run(body, req) {
  const action = L.str(body.action);
  const token = L.str(body.token).slice(0, 200);

  if (action === 'key') {
    return { ok: true, enabled: P.isConfigured(), publicKey: P.publicKey() };
  }

  if (action === 'subscribe') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const sub = (body.subscription && typeof body.subscription === 'object') ? body.subscription : {};
    const keys = (sub.keys && typeof sub.keys === 'object') ? sub.keys : {};
    const endpoint = L.str(body.endpoint || sub.endpoint).slice(0, 1024);
    const p256dh = L.str(body.p256dh || keys.p256dh).slice(0, 200);
    const auth = L.str(body.auth || keys.auth).slice(0, 200);
    if (!endpoint || !p256dh || !auth) return { ok: false, code: 'bad_request' };
    const ua = L.str((req && req.headers && req.headers['user-agent']) || body.user_agent).slice(0, 300);
    return await L.rpc('mt_save_push_sub', {
      p_token: token, p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth, p_user_agent: ua
    });
  }

  if (action === 'unsubscribe') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const endpoint = L.str(body.endpoint).slice(0, 1024);
    return await L.rpc('mt_delete_push_sub', { p_token: token, p_endpoint: endpoint || null });
  }

  if (action === 'read') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const raw = body.last_id != null ? body.last_id : body.message_id;
    const n = Number(raw);
    const id = (raw != null && raw !== '' && Number.isFinite(n) && n >= 0) ? Math.floor(n) : null;
    return await L.rpc('mt_mark_read', { p_token: token, p_message_id: id });
  }

  if (action === 'unread') {
    if (!token) return { ok: false, code: 'unauthorized' };
    return await L.rpc('mt_unread_count', { p_token: token });
  }

  if (action === 'test') {
    if (!token) return { ok: false, code: 'unauthorized' };
    try {
      return await P.notifyTest(token);
    } catch (e) {
      return { ok: false, code: 'push_failed' };
    }
  }

  return { ok: false, code: 'bad_action' };
}

module.exports = async function (req, res) {
  try {
    if (req.method === 'GET') {
      const q = queryOf(req);
      if (L.str(q.action) === 'key') {
        return L.json(res, 200, { ok: true, enabled: P.isConfigured(), publicKey: P.publicKey() });
      }
      return L.json(res, 200, { ok: false, code: 'bad_action' });
    }
    if (req.method !== 'POST') return L.json(res, 405, { ok: false, code: 'method_not_allowed' });
    const body = L.readBody(req);
    const out = await run(body, req);
    return L.json(res, 200, out);
  } catch (e) {
    const detail = e && e.detail ? e.detail : (e && e.message ? e.message : 'error');
    return L.json(res, 502, { ok: false, code: 'server_error', detail: String(detail).slice(0, 200) });
  }
};
