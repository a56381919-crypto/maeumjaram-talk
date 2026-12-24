/* 마음자람 톡 · 웹 푸시 발송 도우미 (Vercel 서버리스 전용)
 * VAPID 개인키는 Vercel 환경변수(VAPID_PRIVATE_KEY)에만 있고 응답·로그·소스에 쓰지 않는다.
 * 푸시 발송 실패는 메시지 전송·저장에 영향을 주지 않도록 모든 호출을 안전하게 감싼다. */
'use strict';

const L = require('./_lib.js');

let webpush = null;
let vapidReady = false;

function lib() {
  if (!webpush) webpush = require('web-push');
  return webpush;
}

function envVapid() {
  const publicKey = L.str(process.env.VAPID_PUBLIC_KEY).trim();
  const privateKey = L.str(process.env.VAPID_PRIVATE_KEY).trim();
  const subject = L.str(process.env.VAPID_SUBJECT).trim() || 'mailto:admin@maeumjaram-talk.local';
  if (!publicKey || !privateKey) return null;
  return { publicKey: publicKey, privateKey: privateKey, subject: subject };
}

function ensureVapid() {
  const v = envVapid();
  if (!v) return null;
  if (!vapidReady) {
    lib().setVapidDetails(v.subject, v.publicKey, v.privateKey);
    vapidReady = true;
  }
  return v;
}

function isConfigured() { return !!envVapid(); }
function publicKey() { const v = envVapid(); return v ? v.publicKey : ''; }

function preview(message) {
  let t = L.str(message && message.body).replace(/\s+/g, ' ').trim();
  if (t.length > 80) t = t.slice(0, 80) + '…';
  if (!t) {
    if (message && message.photo_path) return '📷 사진';
    return '새 메시지가 도착했어요.';
  }
  return t;
}

const DEFAULT_ROOM = '마음자람 톡';
function roomTitle(roomName) {
  const t = L.str(roomName).trim();
  return t || DEFAULT_ROOM;
}

// 모든 기기가 같은 모양의 payload 를 받는다 (unreadCount 는 받는 사람마다 다름)
// title 은 단톡방 이름(room_name), 없으면 기본 이름.
function buildPayload(message, unreadCount, roomName) {
  const name = L.str(message && message.display_name) || '가족';
  const n = Math.max(0, Math.floor(Number(unreadCount) || 0));
  // iOS 는 같은 tag 로 알림을 덮어쓸 때 배너를 조용히 생략하므로 메시지마다 고유 tag 를 쓴다.
  const mid = message && message.id != null && String(message.id) !== ''
    ? String(message.id)
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return {
    title: roomTitle(roomName),
    body: name + ': ' + preview(message),
    unreadCount: n,
    tag: 'mt-msg-' + mid,
    url: '/'
  };
}

async function sendOne(target, payload) {
  const wp = lib();
  const subscription = {
    endpoint: target.endpoint,
    keys: { p256dh: target.p256dh, auth: target.auth }
  };
  return await wp.sendNotification(subscription, JSON.stringify(payload), { TTL: 86400, urgency: 'high' });
}

// targets: [{endpoint, p256dh, auth, ...}], payloadFor(target) -> payload
// 만료(404/410) 구독은 mt_prune_push_sub 로 정리한다. 실패해도 throw 하지 않는다.
async function sendToTargets(targets, payloadFor) {
  const stats = { total: 0, sent: 0, failed: 0, pruned: 0 };
  if (!Array.isArray(targets) || !targets.length) return stats;
  stats.total = targets.length;
  if (!ensureVapid()) { stats.failed = targets.length; return stats; }
  const results = await Promise.allSettled(targets.map(async function (t) {
    try {
      const payload = payloadFor(t);
      await sendOne(t, payload);
      return { ok: true, endpoint: t.endpoint };
    } catch (e) {
      return { ok: false, endpoint: t.endpoint, statusCode: e && e.statusCode ? Number(e.statusCode) : 0 };
    }
  }));
  for (const r of results) {
    const v = r.status === 'fulfilled' ? r.value : { ok: false, statusCode: 0 };
    if (v.ok) { stats.sent++; continue; }
    stats.failed++;
    if (v.statusCode === 404 || v.statusCode === 410) {
      try {
        await L.rpc('mt_prune_push_sub', { p_endpoint: v.endpoint });
        stats.pruned++;
      } catch (e) { /* 정리 실패는 다음 발송 때 다시 시도한다 */ }
    }
  }
  return stats;
}

// 새 메시지: 보낸 사람을 뺀 가족 가운데 푸시 구독이 있는 기기로 보낸다.
// 받는 사람마다 실제 안 읽은 개수(unread_count)를 payload 에 담는다.
async function notifyNewMessage(token, message) {
  const list = await L.rpc('mt_list_push_targets', { p_token: token, p_include_self: false });
  if (!list || !list.ok || !Array.isArray(list.targets) || !list.targets.length) {
    return { total: 0, sent: 0, failed: 0, pruned: 0 };
  }
  const payloads = {};
  list.targets.forEach(function (t) {
    const key = String(t.member_id);
    if (!payloads[key]) payloads[key] = buildPayload(message, t.unread_count, list.room_name);
  });
  return await sendToTargets(list.targets, function (t) { return payloads[String(t.member_id)]; });
}

// 테스트 알림: 본인 기기 구독으로만 보낸다.
async function notifyTest(token) {
  const list = await L.rpc('mt_list_push_targets', { p_token: token, p_include_self: true });
  if (!list || !list.ok) return { ok: false, code: (list && list.code) || 'failed' };
  const me = list.me || {};
  const mine = (list.targets || []).filter(function (t) { return String(t.member_id) === String(me.id); });
  if (!mine.length) return { ok: true, total: 0, sent: 0, failed: 0, pruned: 0, none: true };
  const payload = {
    title: roomTitle(list.room_name),
    body: '테스트 알림이에요. 새 메시지가 오면 숫자 배지와 함께 알려 드려요.',
    unreadCount: Math.max(0, Math.floor(Number(mine[0].unread_count) || 0)),
    tag: 'mt-test-' + Date.now(),
    url: '/'
  };
  const stats = await sendToTargets(mine, function () { return payload; });
  return Object.assign({ ok: true }, stats);
}

module.exports = {
  isConfigured: isConfigured,
  publicKey: publicKey,
  preview: preview,
  roomTitle: roomTitle,
  buildPayload: buildPayload,
  sendOne: sendOne,
  sendToTargets: sendToTargets,
  notifyNewMessage: notifyNewMessage,
  notifyTest: notifyTest
};
