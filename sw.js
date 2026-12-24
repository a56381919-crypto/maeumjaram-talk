/* 마음자람 톡 · Service Worker
 * - 웹 푸시(push) 수신 → 알림 표시 + 홈 화면 아이콘 숫자 배지(Badging API)
 * - 알림을 누르면 이미 열린 앱 창을 포커스(없으면 '/' 열기)
 * - 정적 파일은 network-first(네트워크 우선): 새 배포가 즉시 반영되고,
 *   오프라인일 때만 마지막으로 받은 응답을 캐시에서 꺼내 쓴다.
 * - /api/* 요청은 절대 가로채지 않는다.
 */
'use strict';

const MT_SW_VERSION = 'mt-sw-v1';
const MT_CACHE = 'mt-sw-runtime-v1';

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter(function (k) { return k.indexOf('mt-sw-') === 0 && k !== MT_CACHE; })
        .map(function (k) { return caches.delete(k); }));
    } catch (e) {}
    if (self.clients && self.clients.claim) await self.clients.claim();
  })());
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (!req || req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/api/') === 0) return; // API 는 항상 네트워크로
  event.respondWith((async function () {
    try {
      const res = await fetch(req, { cache: 'no-store' });
      if (res && res.ok && res.type === 'basic') {
        try {
          const cache = await caches.open(MT_CACHE);
          await cache.put(req, res.clone());
        } catch (e) {}
      }
      return res;
    } catch (err) {
      try {
        const cache = await caches.open(MT_CACHE);
        const hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
      } catch (e) {}
      throw err;
    }
  })());
});

function parsePushData(event) {
  let data = {};
  try {
    if (event.data) data = event.data.json();
  } catch (e) {
    try { data = { body: event.data.text() }; } catch (e2) { data = {}; }
  }
  if (!data || typeof data !== 'object') data = {};
  return data;
}

function setBadgeCount(count) {
  try {
    const nav = self.navigator;
    if (!nav || !('setAppBadge' in nav)) return false;
    if (count > 0) {
      if (typeof nav.setAppBadge === 'function') nav.setAppBadge(count);
    } else {
      if (typeof nav.clearAppBadge === 'function') nav.clearAppBadge();
    }
    return true;
  } catch (e) { return false; }
}

self.addEventListener('push', function (event) {
  const data = parsePushData(event);
  const title = data.title || '마음자람 톡';
  const body = data.body || '새 메시지가 도착했어요.';
  let unread = Math.floor(Number(data.unreadCount));
  if (!isFinite(unread) || unread < 0) unread = 0;
  // 같은 tag 로 덮어쓰면 iOS 가 배너를 조용히 생략하므로 메시지마다 고유 tag 를 쓰고,
  // renotify:true 로 같은 tag 로 교체되는 경우에도 소리·배너를 다시 띄우게 한다.
  const tag = data.tag || ('mt-msg-' + (data.messageId != null ? data.messageId : Date.now()));
  const url = data.url || '/';

  // 홈 화면 아이콘의 빨간 숫자 배지: 안 읽은 개수
  setBadgeCount(unread);

  const opts = {
    body: body,
    icon: '/assets/icon-192.png',
    badge: '/assets/icon-192.png',
    tag: tag,
    renotify: true,
    data: { url: url }
  };
  event.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function (event) {
  const n = event.notification;
  const data = (n && n.data) || {};
  const target = data.url || '/';
  try { n.close(); } catch (e) {}
  event.waitUntil((async function () {
    let list = [];
    try { list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); } catch (e) { list = []; }
    const origin = self.location.origin;
    let absTarget;
    try { absTarget = new URL(target, origin).href; } catch (e) { absTarget = origin + '/'; }
    for (const c of list) {
      try {
        const cu = new URL(c.url);
        if (cu.origin === origin) {
          if (c.focus) { try { await c.focus(); } catch (e) {} }
          if (typeof c.navigate === 'function' && c.url !== absTarget) {
            try { await c.navigate(absTarget); } catch (e) {}
          }
          return;
        }
      } catch (e) {}
    }
    if (self.clients && self.clients.openWindow) {
      await self.clients.openWindow(absTarget);
    }
  })());
});
