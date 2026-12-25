/* 마음자람 톡 — 가족 단톡방 (바닐라 JS, 빌드 없음) */
(function () {
  'use strict';

  var TOKEN_KEY = 'mt.token.v1';
  var THEME_KEY = 'mt.theme.v1';
  var PUSH_EP_KEY = 'mt.push.endpoint.v1';
  var BG_KEY = 'mt.bg.v1';
  var NOTICE_OPEN_KEY = 'mt.notice.open.v1';
  var SHARE_KEY = 'mt.share.draft.v1';
  var LINK_META_KEY = 'mt.linkmeta.v1';
  var MAX_DRAFT_PHOTOS = 10;
  var ALBUM_GAP_MS = 120000; // 사진 묶음: 같은 발신자가 2분 이내 연속 전송하면 한 격자로
  var DEFAULT_ROOM = '마음자람 톡';
  var DEFAULT_TITLE = '마음자람 톡 · 우리 가족만의 작은 이야기 공간';
  var POLL_MS = 3500;
  // 채팅 배경색 프리셋 — 저자극 소프트 톤
  var BG_PRESETS = [
    { name: '민트', color: '#eef7f3' },
    { name: '오트밀', color: '#f6f2ea' },
    { name: '스카이', color: '#eaf2fb' },
    { name: '라벤더', color: '#f2eef9' },
    { name: '피치', color: '#fcf0ea' },
    { name: '화이트', color: '#f7f9f8' }
  ];
  var AVATAR_SIZE = 256; // 프로필 사진 256×256 JPEG
  var AVATAR_MAX_BYTES = 1048576; // 1MB (실제는 15~30KB)

  var EMOJIS = ['❤️', '👍', '😊', '😂', '🎉'];
  var ROLE_META = {
    mom: { name: '엄마', initial: '엄', color: '#6FC2A0' },
    dad: { name: '아빠', initial: '아', color: '#4E9E8A' },
    hamin: { name: '하민', initial: '민', color: '#9CCB7E' },
    hayul: { name: '하율', initial: '율', color: '#F0C76E' }
  };

  var SVG_LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="9" width="48" height="36" rx="10" fill="#2f8f6f"/><path d="M15 38 L14.5 55 Q14.4 57 16.4 55.8 L29.5 43.5 Z" fill="#2f8f6f"/><ellipse cx="20" cy="15.5" rx="8" ry="3.4" fill="#3fab87"/><path d="M32 43.5 C31.2 43.5 30.5 43.2 30 42.7 L20.4 33.4 C16.3 29.4 16.3 22.9 20.4 19 C23.9 15.7 29.3 16.2 32 20 C34.7 16.2 40.1 15.7 43.6 19 C47.7 22.9 47.7 29.4 43.6 33.4 L34 42.7 C33.5 43.2 32.8 43.5 32 43.5 Z" fill="#f5fffb"/><path d="M32 33.6 C31.4 33.6 30.9 33.4 30.5 33 L27.4 30 C25.7 28.3 25.7 25.7 27.4 24.1 C28.9 22.7 31.1 23 32 24.6 C32.9 23 35.1 22.7 36.6 24.1 C38.3 25.7 38.3 28.3 36.6 30 L33.5 33 C33.1 33.4 32.6 33.6 32 33.6 Z" fill="#8ce4c2"/></svg>';
  var SVG_SEARCH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
  var SVG_SEARCH_SM = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
  var SVG_CAMERA = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.7A1.5 1.5 0 0 1 10.1 3.6h3.8a1.5 1.5 0 0 1 1.3.7L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8z"/><circle cx="12" cy="12.3" r="3.3"/></svg>';
  var SVG_SEND = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3L10.5 13.5"/><path d="M21 3l-6.5 18-4-8.5L2 8.5 21 3z"/></svg>';
  var SVG_CLOSE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var SVG_BACK = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  var SVG_PHOTO = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="8.6" cy="9.6" r="1.5"/><path d="M4 17l4.8-4.6a1.5 1.5 0 0 1 2 0l2.7 2.5 2-1.8a1.5 1.5 0 0 1 2 0L20 15.6"/></svg>';
  var SVG_CHEV = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
  var SVG_TRASH_SM = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5h16"/><path d="M9 6.5V4.6h6v1.9"/><path d="M6.5 6.5l.9 12.2A1.6 1.6 0 0 0 9 20.2h6a1.6 1.6 0 0 0 1.6-1.5l.9-12.2"/><path d="M10 10.5v6M14 10.5v6"/></svg>';
  var SVG_BELL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10a6 6 0 0 1 12 0c0 4 1.6 5.5 2.2 6.2a.6.6 0 0 1-.45 1H4.25a.6.6 0 0 1-.45-1C4.4 15.5 6 14 6 10z"/><path d="M10 20.2a2.2 2.2 0 0 0 4 0"/></svg>';
  var SVG_CALENDAR = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17"/><path d="M8 3.5v3M16 3.5v3"/><circle cx="8.4" cy="13.5" r="1.05" fill="currentColor" stroke="none"/><circle cx="12" cy="13.5" r="1.05" fill="currentColor" stroke="none"/><circle cx="15.6" cy="13.5" r="1.05" fill="currentColor" stroke="none"/></svg>';

  var S = {
    view: 'boot',
    token: '',
    me: null,
    roles: [],
    members: [],
    messages: [],
    pinned: null,
    pending: [],
    photos: [],
    photoTotal: { count: 0, bytes: 0 },
    loadingPhotos: false,
    urls: {},
    urlSkip: {},
    urlsPending: false,
    blobUrls: {},
    blobPending: {},
    blobFail: {},
    hash: '',
    connected: null,
    pollTimer: null,
    authTab: 'login',
    signupRole: '',
    searchOpen: false,
    query: '',
    noticeOpen: false,
    noticeBusy: false,
    menuId: null,
    menuAnchor: null,
    lightbox: null,
    reopenPhotos: false,
    openSettings: false,
    settingsView: 'main',
    theme: 'system',
    sending: false,
    compressing: false,
    draftPhotos: [],
    compressProgress: null,
    shareDraft: '',
    linkMeta: {},
    replyTo: null,
    flashTimer: null,
    roomName: '마음자람 톡',
    bg: '',
    bgBusy: false,
    avatarBusy: false,
    needScrollBottom: true,
    stickBottom: true,
    kbScrollUntil: 0,
    kbScrollTimers: [],
    reactSeq: {},
    reactChain: {},
    longPress: { timer: null, fired: false, x: 0, y: 0 },
    confirmCb: null,
    toastTimer: null,
    pushReady: false,
    pushPublicKey: '',
    pushBusy: false,
    pushConfigured: false,
    unreadCount: 0,
    lastReadSent: null,
    calOpen: false,
    calMonth: null,
    calSelected: '',
    calEvents: [],
    calLoaded: false,
    calLoading: false,
    calEditing: null,
    calFormOpen: false,
    calDraft: null,
    calBusy: false
  };

  /* ───────────── 작은 도우미 ───────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function escRe(v) { return String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function sameId(a, b) { return String(a) === String(b); }
  function initialOf(role) { return (ROLE_META[role] && ROLE_META[role].initial) || (role ? String(role).slice(0, 1) : '?'); }
  // 기본 이름(엄마·아빠·하민·하율)은 기존 글자(엄·아·민·율), 새 이름으로 바꿨으면 첫 글자
  function initialOfMember(role, displayName) {
    var meta = ROLE_META[role];
    var dn = String(displayName || '').trim();
    if (dn && (!meta || dn !== meta.name)) return dn.charAt(0);
    return initialOf(role);
  }
  function isHexColor(v) { return /^#[0-9a-f]{6}$/i.test(String(v || '')); }
  // 프로필 사진(data-av-path)이 있으면 동그란 사진으로 그립니다. blob 이 늦게 와도 paintAvatars 가 채웁니다.
  function avatarHTML(path, color, initial, opts) {
    opts = opts || {};
    var url = path ? photoSrc(path) : '';
    var cls = 'avatar' + (url ? ' has-photo' : '') + (opts.cls ? ' ' + opts.cls : '');
    var inner = url ? '<img class="avatar-img" src="' + esc(url) + '" alt="">' : esc(initial);
    return '<div class="' + cls + '" style="background:' + esc(color) + '" data-av-path="' + esc(path || '') + '"' +
      (opts.attrs || '') + '>' + inner + '</div>';
  }
  function paintAvatars() {
    var els = document.querySelectorAll('[data-av-path]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var p = el.getAttribute('data-av-path');
      if (!p) continue;
      var url = photoSrc(p);
      if (!url || el.getAttribute('data-av-painted') === url) continue;
      el.setAttribute('data-av-painted', url);
      el.classList.add('has-photo');
      el.innerHTML = '<img class="avatar-img" src="' + esc(url) + '" alt="">';
    }
    var btn = $('#settingsBtn');
    if (btn && S.me && S.me.avatar_path) {
      var bu = photoSrc(S.me.avatar_path);
      if (bu && btn.getAttribute('data-av-painted') !== bu) {
        btn.setAttribute('data-av-painted', bu);
        btn.classList.add('has-photo');
        btn.innerHTML = '<img class="avatar-img" src="' + esc(bu) + '" alt="">';
      }
    }
  }
  function colorOf(role) {
    var m = memberByRole(role);
    if (S.roles) { for (var i = 0; i < S.roles.length; i++) { if (S.roles[i].role === role) return S.roles[i].avatar_color; } }
    return (m && m.avatar_color) || (ROLE_META[role] && ROLE_META[role].color) || '#9CCB7E';
  }
  function nameOf(role) {
    var m = memberByRole(role);
    if (m) return m.display_name;
    if (S.roles) { for (var i = 0; i < S.roles.length; i++) { if (S.roles[i].role === role) return S.roles[i].display_name; } }
    return (ROLE_META[role] && ROLE_META[role].name) || role;
  }
  function memberByRole(role) {
    for (var i = 0; i < S.members.length; i++) { if (S.members[i].role === role) return S.members[i]; }
    return null;
  }
  function findMsg(id) {
    if (id == null) return null;
    var s = String(id), i;
    for (i = 0; i < S.messages.length; i++) { if (String(S.messages[i].id) === s) return S.messages[i]; }
    for (i = 0; i < S.pending.length; i++) { if (String(S.pending[i].tmpId) === s) return S.pending[i]; }
    for (i = 0; i < S.photos.length; i++) { if (String(S.photos[i].id) === s) return S.photos[i]; }
    return null;
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function dayKey(iso) { var d = new Date(iso); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fmtTime(iso) {
    var d = new Date(iso); if (isNaN(d.getTime())) return '';
    var h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? '오전' : '오후'; var hh = h % 12; if (hh === 0) hh = 12;
    return ap + ' ' + hh + ':' + pad2(m);
  }
  function fmtDateFull(iso) {
    var d = new Date(iso); if (isNaN(d.getTime())) return '';
    var wd = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][d.getDay()];
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + wd;
  }
  function fmtShortDate(iso) {
    var d = new Date(iso); if (isNaN(d.getTime())) return '';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }
  function fmtDateShortTime(iso) { return fmtShortDate(iso) + ' ' + fmtTime(iso); }
  function fmtBytes(b) {
    b = Number(b) || 0;
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' KB';
    return (b / 1048576).toFixed(1) + ' MB';
  }
  function fmtMB(b) {
    b = Number(b) || 0;
    if (b <= 0) return '0 MB';
    var mb = b / 1048576;
    return (mb < 1 ? mb.toFixed(2) : mb.toFixed(1)) + ' MB';
  }

  async function api(path, body) {
    var r = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    var text = await r.text();
    var d = null;
    try { d = text ? JSON.parse(text) : null; } catch (e) { d = null; }
    if (!d || typeof d !== 'object') { var err = new Error('bad_response'); err.code = 'network'; throw err; }
    return d;
  }
  function apiError(code) { var e = new Error(code || 'failed'); e.code = code || 'failed'; return e; }

  /* ───────────── 웹 푸시 알림 · 숫자 배지 ───────────── */
  function pushSupported() {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') return false;
      var ua = navigator.userAgent || '';
      var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      // 아이폰은 홈 화면에 추가한 앱(standalone)에서만 웹 푸시와 숫자 배지가 켜진다
      if (ios && navigator.standalone !== true) return false;
      return true;
    } catch (e) { return false; }
  }
  function pushPermission() {
    try { return (typeof Notification !== 'undefined' && Notification.permission) || 'default'; } catch (e) { return 'default'; }
  }
  function pushGuidance() {
    if (!pushSupported()) return '아이폰은 공유 → 홈 화면에 추가한 앱에서 열면 알림과 숫자 배지가 켜져요.';
    if (pushPermission() === 'denied') return '기기 설정 → 알림에서 마음자람 톡 알림을 허용해 주세요.';
    if (S.pushReady) return '앱이 닫혀 있어도 새 메시지 알림과 아이콘 숫자 배지가 떠요.';
    return '새 메시지가 오면 알림과 홈 화면 아이콘 숫자 배지로 알려 드려요.';
  }
  function pushState() {
    if (!pushSupported()) return 'unsupported';
    if (pushPermission() === 'denied') return 'denied';
    if (S.pushReady) return 'on';
    return 'off';
  }
  function urlBase64ToUint8Array(base64String) {
    var padding = '='.repeat((4 - base64String.length % 4) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(base64);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function setAppBadgeSafe(n) {
    try {
      if (n > 0) { if (typeof navigator.setAppBadge === 'function') navigator.setAppBadge(n); }
      else if (typeof navigator.clearAppBadge === 'function') navigator.clearAppBadge();
    } catch (e) {}
  }
  function clearAppBadgeSafe() {
    try { if (typeof navigator.clearAppBadge === 'function') navigator.clearAppBadge(); } catch (e) {}
  }
  async function swRegistration() {
    if (!('serviceWorker' in navigator)) return null;
    try { return await navigator.serviceWorker.ready; } catch (e) { return null; }
  }
  function closePushNotifications() {
    try {
      if (!('serviceWorker' in navigator) || !navigator.serviceWorker.getRegistration) return;
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (!reg || !reg.getNotifications) return;
        reg.getNotifications().then(function (list) {
          (list || []).forEach(function (n) { try { n.close(); } catch (e) {} });
        }).catch(function () {});
      }).catch(function () {});
    } catch (e) {}
  }
  async function registerSW() {
    if (!('serviceWorker' in navigator)) return null;
    try { return await navigator.serviceWorker.register('/sw.js', { scope: '/' }); } catch (e) { return null; }
  }
  async function fetchPushKey() {
    try {
      var res = await api('/api/push', { action: 'key' });
      if (res && res.ok) { S.pushPublicKey = res.publicKey || ''; S.pushConfigured = !!res.enabled; }
    } catch (e) {}
    return S.pushPublicKey;
  }
  async function refreshPushState(quiet) {
    if (!S.token) return;
    if (pushSupported()) {
      try {
        var reg = await swRegistration();
        var sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
        S.pushReady = !!(sub && pushPermission() === 'granted');
        if (sub && sub.endpoint) { try { localStorage.setItem(PUSH_EP_KEY, sub.endpoint); } catch (e) {} }
      } catch (e) { S.pushReady = false; }
    } else {
      S.pushReady = false;
    }
    if (!quiet && S.openSettings && S.settingsView === 'main') refreshSheetIfIdle();
  }
  var markingRead = false;
  async function markReadAndClear(lastId) {
    if (!S.token || S.view !== 'chat' || document.hidden) return;
    if (markingRead) return;
    markingRead = true;
    try {
      var last = lastId;
      if (last == null) last = S.messages.length ? Number(S.messages[S.messages.length - 1].id) : null;
      var res = await api('/api/push', { action: 'read', token: S.token, last_id: last });
      if (res && res.ok) S.unreadCount = Number(res.unread_count) || 0;
      else if (res && res.code === 'unauthorized') handleUnauthorized();
    } catch (e) {}
    markingRead = false;
    // 읽음 처리와 함께 홈 화면 숫자 배지·열린 알림을 지운다
    clearAppBadgeSafe();
    closePushNotifications();
  }
  async function syncHiddenBadge() {
    if (!S.token || S.view !== 'chat') return;
    try {
      var res = await api('/api/push', { action: 'unread', token: S.token });
      if (res && res.ok) {
        S.unreadCount = Number(res.unread_count) || 0;
        // 숨김 상태에서는 배지를 지우지 않고 안 읽은 개수로 유지한다
        if (S.unreadCount > 0) setAppBadgeSafe(S.unreadCount);
      }
    } catch (e) {}
  }
  async function enablePush() {
    if (S.pushBusy) return;
    if (!pushSupported()) { toast('홈 화면에 추가한 앱에서 열면 알림을 켤 수 있어요.'); return; }
    S.pushBusy = true;
    if (S.openSettings) { detachToastFrom($('#sheet')); renderSheet(); }
    try {
      var perm = pushPermission();
      if (perm === 'denied') { toast('기기 설정 → 알림에서 마음자람 톡 알림을 허용해 주세요.'); return; }
      if (perm === 'default') perm = await Notification.requestPermission();
      if (perm !== 'granted') { toast('알림 권한을 허용해야 새 메시지를 알려 드릴 수 있어요.'); return; }
      var key = S.pushPublicKey || await fetchPushKey();
      if (!key) { toast('알림 서버 설정을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.', 'err'); return; }
      var reg = await swRegistration();
      if (!reg || !reg.pushManager) { toast('알림을 준비하지 못했어요. 잠시 후 다시 시도해 주세요.', 'err'); return; }
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) });
      var json = typeof sub.toJSON === 'function' ? sub.toJSON() : { endpoint: sub.endpoint, keys: {} };
      var keys = (json && json.keys) || {};
      var res = await api('/api/push', {
        action: 'subscribe', token: S.token, endpoint: sub.endpoint,
        p256dh: keys.p256dh || '', auth: keys.auth || '', subscription: json
      });
      if (!res || !res.ok) {
        try { await sub.unsubscribe(); } catch (e) {}
        throw apiError((res && res.code) || 'subscribe_failed');
      }
      try { localStorage.setItem(PUSH_EP_KEY, sub.endpoint); } catch (e) {}
      S.pushReady = true;
      toast('새 메시지 알림을 켰어요.');
      clearAppBadgeSafe();
      closePushNotifications();
      markReadAndClear();
    } catch (err) {
      if (err && err.name === 'NotAllowedError') toast('알림 권한을 허용해야 새 메시지를 알려 드릴 수 있어요.');
      else if (err && err.code === 'unauthorized') handleUnauthorized();
      else toast('알림을 켜지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
    } finally {
      S.pushBusy = false;
      if (S.openSettings) { detachToastFrom($('#sheet')); renderSheet(); }
    }
  }
  async function disablePush() {
    if (S.pushBusy) return;
    S.pushBusy = true;
    if (S.openSettings) { detachToastFrom($('#sheet')); renderSheet(); }
    try {
      var endpoint = '';
      try { endpoint = localStorage.getItem(PUSH_EP_KEY) || ''; } catch (e) {}
      var reg = await swRegistration();
      var sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
      if (sub && sub.endpoint) endpoint = sub.endpoint;
      if (endpoint) { try { await api('/api/push', { action: 'unsubscribe', token: S.token, endpoint: endpoint }); } catch (e) {} }
      if (sub) { try { await sub.unsubscribe(); } catch (e) {} }
      try { localStorage.removeItem(PUSH_EP_KEY); } catch (e) {}
      S.pushReady = false;
      clearAppBadgeSafe();
      closePushNotifications();
      toast('새 메시지 알림을 껐어요.');
    } catch (e) {
      toast('알림을 끄지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
    } finally {
      S.pushBusy = false;
      if (S.openSettings) { detachToastFrom($('#sheet')); renderSheet(); }
    }
  }
  async function sendTestPush() {
    if (S.pushBusy) return;
    if (!S.pushReady) { toast('알림을 먼저 켜 주세요.'); return; }
    S.pushBusy = true;
    try {
      var res = await api('/api/push', { action: 'test', token: S.token });
      if (res && res.ok && (Number(res.sent) || 0) > 0) toast('테스트 알림을 보냈어요.');
      else if (res && res.ok && res.none) toast('알림을 먼저 켜 주세요.');
      else toast('테스트 알림을 보내지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
    } catch (e) { toast('테스트 알림을 보내지 못했어요. 잠시 후 다시 시도해 주세요.', 'err'); }
    finally { S.pushBusy = false; }
  }

  function topDialog() {
    var order = ['#confirmDlg', '#noticeDlg', '#lightboxDlg', '#calendarDlg', '#sheet'];
    for (var i = 0; i < order.length; i++) { var d = $(order[i]); if (d && d.open) return d; }
    return document.body;
  }
  function toast(msg, type) {
    var t = $('#toast'); if (!t) return;
    var host = topDialog();
    if (t.parentNode !== host) host.appendChild(t);
    t.textContent = msg;
    t.className = type === 'err' ? 'err' : '';
    t.hidden = false;
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () {
      t.hidden = true;
      if (t.parentNode !== document.body) document.body.appendChild(t);
    }, 2700);
  }
  function detachToastFrom(el) {
    var t = $('#toast');
    if (t && el.contains(t)) document.body.appendChild(t);
  }

  /* ───────────── 테마 · 화면 높이 ───────────── */
  function resolveTheme() {
    if (S.theme === 'light' || S.theme === 'dark') return S.theme;
    try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { return 'light'; }
  }
  function applyTheme() {
    var t = resolveTheme();
    document.documentElement.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0f1f1a' : '#eef7f3');
    applyChatBg();
  }
  /* 채팅 배경색: 고른 색이 있으면 --chat-bg 로 칠하고, 다크 테마에서는 어두운 톤으로 부드럽게 낮춥니다. */
  function mixHex(a, b, t) {
    function ch(h, i) { return parseInt(h.slice(i, i + 2), 16); }
    var out = '#';
    for (var i = 1; i <= 5; i += 2) {
      var v = Math.round(ch(a, i) * (1 - t) + ch(b, i) * t);
      out += (v < 16 ? '0' : '') + v.toString(16);
    }
    return out;
  }
  function applyChatBg() {
    var root = document.documentElement;
    if (!isHexColor(S.bg)) {
      root.style.removeProperty('--chat-bg');
      root.style.removeProperty('--chat-bg-deep');
    } else {
      var dark = resolveTheme() === 'dark';
      var c = String(S.bg).toLowerCase();
      root.style.setProperty('--chat-bg', dark ? mixHex(c, '#0f1f1a', 0.86) : c);
      root.style.setProperty('--chat-bg-deep', dark ? mixHex(c, '#0a1612', 0.9) : mixHex(c, '#94a89f', 0.16));
    }
    updateBgControls();
  }
  function updateBgControls() {
    var cur = String(S.bg || '').toLowerCase();
    var btns = document.querySelectorAll('.bg-swatch');
    for (var i = 0; i < btns.length; i++) {
      var c = String(btns[i].getAttribute('data-color') || '').toLowerCase();
      var on = cur ? (c === cur) : (c === '#eef7f3');
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var picker = $('#bgPicker');
    if (picker) picker.value = cur || '#eef7f3';
    var dot = $('#bgPickDot');
    if (dot) dot.style.background = cur || '#eef7f3';
    var curEl = $('#bgCurrent');
    if (curEl) curEl.textContent = cur ? cur.toUpperCase() : '기본 민트';
  }
  function syncBgFromServer(bg) {
    var srv = isHexColor(bg) ? String(bg).toLowerCase() : '';
    if (srv === String(S.bg || '').toLowerCase()) return;
    S.bg = srv;
    try { if (srv) localStorage.setItem(BG_KEY, srv); else localStorage.removeItem(BG_KEY); } catch (e) {}
    applyChatBg();
  }
  async function setChatBg(color) {
    var c = String(color || '').toLowerCase();
    if (c && !isHexColor(c)) return;
    S.bg = c;
    try { if (c) localStorage.setItem(BG_KEY, c); else localStorage.removeItem(BG_KEY); } catch (e) {}
    applyChatBg();
    if (S.bgBusy) return;
    S.bgBusy = true;
    try {
      var res = await api('/api/chat', { action: 'chat_bg', token: S.token, bg: c });
      if (res && res.ok) {
        if (S.me) S.me.chat_bg = res.chat_bg || null;
      } else if (res && res.code === 'unauthorized') handleUnauthorized();
      else toast('배경색을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
    } catch (e) {
      toast('배경색을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
    } finally { S.bgBusy = false; }
  }
  function applyRoomName() {
    var name = S.roomName || DEFAULT_ROOM;
    var t = $('#roomTitle'); if (t) t.textContent = name;
    if (S.view === 'chat') document.title = name + ' · 우리 가족만의 작은 이야기 공간';
  }
  function setTheme(v) {
    S.theme = v;
    try { localStorage.setItem(THEME_KEY, v); } catch (e) {}
    applyTheme();
    var btns = document.querySelectorAll('.theme-seg button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-v') === v ? 'true' : 'false');
    }
  }
  /* 화면 높이: 평소에는 body(뷰포트) 100% 그대로. 키보드가 확실히 열렸을 때만
     (입력창 focus + innerHeight 와 visualViewport 높이 차이가 120px 초과) 보이는
     영역 높이로 줄이고, 닫히거나 focus 가 없으면 무조건 100% / top 0 으로 복귀. */
  var vvRaf = 0;
  var vvTimers = [];
  function typingFocused() {
    var el = document.activeElement;
    if (!el) return false;
    if (el.id === 'msgInput') return true;
    var tag = (el.tagName || '').toLowerCase();
    if (tag === 'textarea') return true;
    if (tag === 'input') {
      var t = (el.type || 'text').toLowerCase();
      return t !== 'file' && t !== 'checkbox' && t !== 'radio' && t !== 'button' && t !== 'submit' && t !== 'hidden';
    }
    return false;
  }
  function resetViewport() {
    var root = document.documentElement;
    root.style.removeProperty('--app-h');
    root.style.removeProperty('--app-top');
    root.classList.remove('kb-open');
    try {
      if (window.scrollY || window.pageYOffset || root.scrollTop || (document.body && document.body.scrollTop)) window.scrollTo(0, 0);
    } catch (e) {}
  }
  function applyVH() {
    var root = document.documentElement;
    var vv = window.visualViewport;
    if (!vv) { resetViewport(); return; }
    var ih = window.innerHeight || root.clientHeight || 0;
    var vh = vv.height || ih;
    var gap = ih - vh;
    var distBefore = distFromBottom();
    if (typingFocused() && gap > 120) {
      var h = Math.max(200, Math.round(vh));
      var top = Math.max(0, Math.round(vv.offsetTop || 0));
      var prevH = root.style.getPropertyValue('--app-h');
      var prevTop = root.style.getPropertyValue('--app-top');
      var wasOpen = root.classList.contains('kb-open');
      root.style.setProperty('--app-h', h + 'px');
      root.style.setProperty('--app-top', top + 'px');
      root.classList.add('kb-open');
      var changed = !wasOpen || prevH !== (h + 'px') || prevTop !== (top + 'px');
      /* 키보드가 열리며 메시지 영역이 줄어들 때 scrollTop 이 예전 값에 머물면
         마지막 메시지가 입력창 뒤로 숨어 버린다. 포커스 직후이거나 줄기 전
         바닥 근처(350px 이내)였다면 줄어든 높이에서도 맨 아래를 다시 맞춘다. */
      if (changed && (Date.now() < S.kbScrollUntil || distBefore < 350)) {
        S.stickBottom = true;
        scrollBottom();
        if (window.requestAnimationFrame) {
          window.requestAnimationFrame(function () {
            if (S.view === 'chat' && root.classList.contains('kb-open')) scrollBottom();
          });
        }
      }
    } else {
      resetViewport();
    }
  }
  function syncVH() {
    if (vvRaf) return;
    var run = function () { vvRaf = 0; applyVH(); };
    if (window.requestAnimationFrame) vvRaf = window.requestAnimationFrame(run) || 1;
    else { vvRaf = 1; setTimeout(run, 16); }
  }
  /* 키보드 애니메이션·blur 직후 지연 이벤트까지 몇 번 더 보정 */
  function syncVHSoon() {
    applyVH();
    for (var i = 0; i < vvTimers.length; i++) clearTimeout(vvTimers[i]);
    vvTimers = [80, 200, 380].map(function (ms) { return setTimeout(function () { applyVH(); }, ms); });
  }

  /* ───────────── 공유(share_target) · 클립보드 붙여넣기 ───────────── */
  function parseShareParams() {
    var out = {};
    try {
      var sp = new URLSearchParams(location.search || '');
      ['title', 'text', 'url', 'share'].forEach(function (k) {
        var v = sp.get(k);
        if (v != null) { v = String(v).replace(/\r\n/g, '\n').trim(); if (v) out[k] = v; }
      });
    } catch (e) {}
    return out;
  }
  // 안드로이드 share_target(?title=&text=&url=) · 아이폰 단축어(?text= / ?share=) 공통
  // 같은 내용이 title·text·url 에 겹쳐 오므로 중복을 빼고 깔끔하게 한 덩어리로 만든다.
  function composeShareText(p) {
    var title = String(p.title || '').trim();
    var text = String(p.text || '').trim();
    var share = String(p.share || '').trim();
    var url = String(p.url || '').trim();
    if (!text && share) text = share;
    function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
    function contains(hay, needle) {
      var h = norm(hay), n = norm(needle);
      if (!n) return true;
      if (h.indexOf(n) >= 0) return true;
      // 프로토콜을 뺀 주소끼리도 비교 (text="youtu.be/abc", url="https://youtu.be/abc")
      var n2 = n.replace(/^https?:\/\//, '').replace(/\/+$/, '');
      var h2 = h.replace(/https?:\/\//g, '').replace(/\/+/g, '/');
      return !!n2 && h2.indexOf(n2) >= 0;
    }
    var parts = [];
    if (title && !contains(text, title) && !(url && contains(url, title))) parts.push(title);
    if (text && !(parts.length && contains(parts.join(' '), text))) parts.push(text);
    if (url && !contains(text, url) && !contains(title, url)) parts.push(url);
    return parts.join('\n').slice(0, 2000);
  }
  function clearShareQuery() {
    try {
      var sp = new URLSearchParams(location.search || '');
      ['title', 'text', 'url', 'share'].forEach(function (k) { sp.delete(k); });
      var qs = sp.toString();
      var clean = location.pathname + (qs ? '?' + qs : '') + (location.hash || '');
      history.replaceState(history.state, '', clean);
    } catch (e) {}
  }
  function captureShareFromUrl() {
    var p = parseShareParams();
    if (!Object.keys(p).length) return '';
    var composed = composeShareText(p);
    if (composed) {
      S.shareDraft = composed;
      try { sessionStorage.setItem(SHARE_KEY, composed); } catch (e) {}
    }
    clearShareQuery();
    return composed;
  }
  function fillComposerText(text, opts) {
    opts = opts || {};
    var ta = $('#msgInput'); if (!ta) return false;
    var t = String(text || '').replace(/\r\n/g, '\n').slice(0, 2000);
    if (!t.trim()) return false;
    var cur = ta.value || '';
    if (cur.trim()) ta.value = cur.replace(/\s+$/, '') + '\n' + t;
    else ta.value = t;
    autoGrow(); updateSendBtn();
    try { ta.selectionStart = ta.selectionEnd = ta.value.length; } catch (e) {}
    if (opts.focus !== false) { try { ta.focus({ preventScroll: true }); } catch (e) { try { ta.focus(); } catch (e2) {} } }
    if (S.view === 'chat') pinBottom();
    return true;
  }
  // 로그인(또는 토큰 확인) 후 채팅 화면이 그려지면 공유받은 내용을 입력창에 채운다.
  function applyPendingShare() {
    if (S.view !== 'chat') return false;
    var draft = S.shareDraft;
    if (!draft) { try { draft = sessionStorage.getItem(SHARE_KEY) || ''; } catch (e) { draft = ''; } }
    if (!draft) return false;
    S.shareDraft = '';
    try { sessionStorage.removeItem(SHARE_KEY); } catch (e) {}
    return fillComposerText(draft);
  }
  async function pasteFromClipboard() {
    var ta = $('#msgInput'); if (!ta) return;
    var txt = '';
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') throw new Error('unsupported');
      txt = await navigator.clipboard.readText();
    } catch (e) {
      // iOS Safari 는 권한을 거부하거나 시스템 '붙여넣기' 팝업을 띄운다
      toast('입력창을 길게 눌러 붙여넣기 해 주세요.');
      try { ta.focus(); } catch (e2) {}
      return;
    }
    txt = String(txt || '').replace(/\r\n/g, '\n').trim();
    if (!txt) { toast('클립보드가 비어 있어요.'); return; }
    fillComposerText(txt);
  }

  /* ───────────── 부팅 ───────────── */
  async function boot() {
    captureShareFromUrl();
    try { S.theme = localStorage.getItem(THEME_KEY) || 'system'; } catch (e) { S.theme = 'system'; }
    try { S.token = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { S.token = ''; }
    try { var savedBg = localStorage.getItem(BG_KEY) || ''; S.bg = isHexColor(savedBg) ? savedBg.toLowerCase() : ''; } catch (e) { S.bg = ''; }
    applyTheme(); syncVH();
    registerSW();
    try {
      var res = await api('/api/auth', { action: 'roles' });
      if (res.ok) S.roles = res.roles || [];
    } catch (e) { S.roles = defaultRoles(); }
    if (S.token) {
      try {
        var me = await api('/api/auth', { action: 'me', token: S.token });
        if (me.ok && me.member) { S.me = me.member; enterChat(); return; }
      } catch (e) {}
      S.token = '';
      try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
    }
    renderLogin();
  }
  function defaultRoles() {
    return ['mom', 'dad', 'hamin', 'hayul'].map(function (r) {
      return { role: r, display_name: ROLE_META[r].name, avatar_color: ROLE_META[r].color, taken: false };
    });
  }

  /* ───────────── 로그인 / 가입 화면 ───────────── */
  function renderLogin() {
    S.view = 'login';
    S.authTab = 'login';
    S.signupRole = '';
    document.title = DEFAULT_TITLE;
    var roleList = S.roles && S.roles.length ? S.roles : defaultRoles();
    var app = $('#app');
    app.innerHTML =
      '<div class="login-screen"><div class="login-inner">' +
        '<div class="brand-hero"><div class="brand-logo">' + SVG_LOGO + '</div>' +
        '<h1>마음자람 톡</h1><p>우리 가족만의 작은 이야기 공간</p></div>' +
        '<div class="card">' +
          '<div class="tabs" role="tablist">' +
            '<button class="tab" type="button" role="tab" id="tabLogin" aria-selected="true">로그인</button>' +
            '<button class="tab" type="button" role="tab" id="tabSignup" aria-selected="false">내 계정 만들기</button>' +
          '</div>' +
          '<form id="loginForm" autocomplete="on" novalidate>' +
            '<div class="field"><label for="loginUser">아이디</label><input id="loginUser" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" placeholder="내 아이디" maxlength="20"></div>' +
            '<div class="field"><label for="loginPw">비밀번호</label><input id="loginPw" name="password" type="password" autocomplete="current-password" placeholder="비밀번호" maxlength="100"></div>' +
            '<p class="form-msg" id="loginMsg" role="alert"></p>' +
            '<button class="btn-primary" type="submit" id="loginBtn">들어가기</button>' +
          '</form>' +
          '<form id="signupForm" autocomplete="on" hidden novalidate>' +
            '<div class="field"><label>내 역할</label><div class="role-grid" id="roleGrid">' + roleCardsHTML(roleList) + '</div>' +
            '<p class="hint">역할마다 계정은 하나씩만 만들 수 있어요.</p></div>' +
            '<div class="field"><label for="suUser">아이디</label><input id="suUser" autocomplete="username" autocapitalize="none" autocorrect="off" placeholder="예: eomma01" maxlength="20"><p class="hint">한글·영문·숫자 2~20자</p></div>' +
            '<div class="field"><label for="suPw">비밀번호</label><input id="suPw" type="password" autocomplete="new-password" placeholder="4자 이상" maxlength="100"></div>' +
            '<div class="field"><label for="suPw2">비밀번호 확인</label><input id="suPw2" type="password" autocomplete="new-password" placeholder="한 번 더 입력" maxlength="100"></div>' +
            '<p class="form-msg" id="signupMsg" role="alert"></p>' +
            '<button class="btn-primary" type="submit" id="signupBtn">계정 만들기</button>' +
          '</form>' +
        '</div>' +
        '<p class="login-foot">가족 모두 각자 아이디로 들어와요 · 사진은 가족만 볼 수 있어요</p>' +
      '</div></div>';

    var tabLogin = $('#tabLogin'), tabSignup = $('#tabSignup');
    var loginForm = $('#loginForm'), signupForm = $('#signupForm');
    function showTab(tab) {
      S.authTab = tab;
      var isLogin = tab === 'login';
      tabLogin.setAttribute('aria-selected', isLogin ? 'true' : 'false');
      tabSignup.setAttribute('aria-selected', isLogin ? 'false' : 'true');
      loginForm.hidden = !isLogin;
      signupForm.hidden = isLogin;
      if (!isLogin) refreshRoles();
      var first = isLogin ? $('#loginUser') : $('#suUser');
      if (first) try { first.focus(); } catch (e) {}
    }
    tabLogin.addEventListener('click', function () { showTab('login'); });
    tabSignup.addEventListener('click', function () { showTab('signup'); });

    $('#roleGrid').addEventListener('click', function (ev) {
      var btn = ev.target.closest('.role-card');
      if (!btn || btn.disabled) return;
      S.signupRole = btn.getAttribute('data-role');
      var grid = $('#roleGrid');
      if (grid) grid.innerHTML = roleCardsHTML(currentRoles());
      $('#signupMsg').textContent = '';
    });

    loginForm.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var user = $('#loginUser').value.trim();
      var pw = $('#loginPw').value;
      var msg = $('#loginMsg'); msg.className = 'form-msg'; msg.textContent = '';
      if (!user || !pw) { msg.textContent = '아이디와 비밀번호를 모두 입력해 주세요.'; return; }
      var btn = $('#loginBtn'); btn.disabled = true;
      try {
        var res = await api('/api/auth', { action: 'login', username: user, password: pw });
        if (res.ok) { finishAuth(res); return; }
        if (res.code === 'invalid_credentials') msg.textContent = '아이디나 비밀번호가 맞지 않아요.';
        else msg.textContent = '들어가지 못했어요. 잠시 후 다시 시도해 주세요.';
      } catch (e) { msg.textContent = '연결이 잘 안 돼요. 잠시 후 다시 시도해 주세요.'; }
      finally { var b = $('#loginBtn'); if (b) b.disabled = false; }
    });

    signupForm.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var role = S.signupRole;
      var user = $('#suUser').value.trim();
      var pw = $('#suPw').value, pw2 = $('#suPw2').value;
      var msg = $('#signupMsg'); msg.className = 'form-msg'; msg.textContent = '';
      if (!role) { msg.textContent = '내 역할을 먼저 골라 주세요.'; return; }
      if (!/^[가-힣a-zA-Z0-9]{2,20}$/.test(user)) { msg.textContent = '아이디는 한글·영문·숫자 2~20자로 만들어 주세요.'; return; }
      if (pw.length < 4) { msg.textContent = '비밀번호는 4자 이상으로 정해 주세요.'; return; }
      if (pw !== pw2) { msg.textContent = '비밀번호가 서로 달라요. 같은 비밀번호를 한 번 더 입력해 주세요.'; return; }
      var btn = $('#signupBtn'); btn.disabled = true;
      try {
        var res = await api('/api/auth', { action: 'signup', role: role, username: user, password: pw });
        if (res.ok) { finishAuth(res); return; }
        if (res.code === 'role_taken') { msg.textContent = '이미 가입된 역할이에요. 다른 역할을 골라 주세요.'; refreshRoles(); }
        else if (res.code === 'username_taken') msg.textContent = '이미 쓰고 있는 아이디예요. 다른 아이디로 해 주세요.';
        else if (res.code === 'bad_username') msg.textContent = '아이디는 한글·영문·숫자 2~20자로 만들어 주세요.';
        else if (res.code === 'bad_password') msg.textContent = '비밀번호는 4자 이상으로 정해 주세요.';
        else msg.textContent = '계정을 만들지 못했어요. 잠시 후 다시 시도해 주세요.';
      } catch (e) { msg.textContent = '연결이 잘 안 돼요. 잠시 후 다시 시도해 주세요.'; }
      finally { var b = $('#signupBtn'); if (b) b.disabled = false; }
    });
  }
  function currentRoles() { return S.roles && S.roles.length ? S.roles : defaultRoles(); }
  function roleCardsHTML(roles) {
    return roles.map(function (r) {
      var sel = S.signupRole === r.role;
      var state = r.taken ? '가입됨' : (sel ? '✓ 선택' : '');
      return '<button type="button" class="role-card" data-role="' + esc(r.role) + '" aria-pressed="' + (sel ? 'true' : 'false') + '"' + (r.taken ? ' disabled' : '') + '>' +
        '<span class="avatar" style="background:' + esc(r.avatar_color || colorOf(r.role)) + '">' + esc(initialOf(r.role)) + '</span>' +
        '<span class="rc-name">' + esc(r.display_name) + '</span>' +
        '<span class="rc-state">' + esc(state) + '</span></button>';
    }).join('');
  }
  async function refreshRoles() {
    try {
      var res = await api('/api/auth', { action: 'roles' });
      if (res.ok && res.roles) {
        S.roles = res.roles;
        var grid = $('#roleGrid');
        if (grid && S.view === 'login') {
          if (S.signupRole) {
            var still = S.roles.some(function (r) { return r.role === S.signupRole && !r.taken; });
            if (!still) S.signupRole = '';
          }
          grid.innerHTML = roleCardsHTML(S.roles);
        }
      }
    } catch (e) {}
  }
  function finishAuth(res) {
    S.token = res.token;
    S.me = res.member;
    try { localStorage.setItem(TOKEN_KEY, res.token); } catch (e) {}
    enterChat();
  }

  /* ───────────── 채팅 화면 ───────────── */
  function enterChat() {
    S.view = 'chat';
    S.hash = '';
    S.messages = [];
    S.members = [];
    S.pinned = null;
    S.pending = [];
    S.photos = [];
    S.photoTotal = { count: 0, bytes: 0 };
    S.urls = {};
    S.urlSkip = {};
    S.blobUrls = {};
    S.blobPending = {};
    S.blobFail = {};
    S.searchOpen = false;
    S.query = '';
    S.noticeOpen = loadNoticeOpen();
    S.noticeBusy = false;
    S.menuId = null;
    S.lightbox = null;
    S.openSettings = false;
    S.settingsView = 'main';
    S.draftPhotos = [];
    S.compressProgress = null;
    S.linkMeta = {};
    loadLinkMetaCache();
    S.replyTo = null;
    S.reactSeq = {};
    S.reactChain = {};
    S.calOpen = false;
    S.calMonth = null;
    S.calSelected = '';
    S.calEvents = [];
    S.calLoaded = false;
    S.calLoading = false;
    S.calEditing = null;
    S.calFormOpen = false;
    S.calDraft = null;
    S.calBusy = false;
    S.needScrollBottom = true;
    S.stickBottom = true;
    S.connected = null;
    S.sending = false;
    S.roomName = DEFAULT_ROOM;
    renderChatSkeleton();
    bindChat();
    applyPendingShare();
    refresh(true);
    refreshPushState(true);
    startPolling();
  }
  function resetChatState() {
    S.messages = []; S.members = []; S.pinned = null; S.pending = []; S.photos = [];
    S.photoTotal = { count: 0, bytes: 0 }; S.urls = {}; S.blobUrls = {}; S.blobPending = {}; S.blobFail = {}; S.hash = ''; S.searchOpen = false; S.query = '';
    S.draftPhotos = []; S.compressProgress = null; S.menuId = null; S.lightbox = null; S.openSettings = false; S.settingsView = 'main';
    S.lastReadSent = null; S.unreadCount = 0; S.replyTo = null; S.flashTimer = null;
    S.calOpen = false; S.calMonth = null; S.calSelected = ''; S.calEvents = []; S.calLoaded = false;
    S.calLoading = false; S.calEditing = null; S.calFormOpen = false; S.calDraft = null; S.calBusy = false;
    S.roomName = DEFAULT_ROOM;
  }
  function renderChatSkeleton() {
    var me = S.me || { role: 'mom', avatar_color: '#6FC2A0' };
    $('#app').innerHTML =
      '<div class="chat-screen">' +
        '<header class="topbar">' +
          '<div class="top-brand">' +
            '<span class="top-logo">' + SVG_LOGO + '</span>' +
            '<div class="top-titles"><h1 id="roomTitle">' + esc(S.roomName || DEFAULT_ROOM) + '</h1></div>' +
          '</div>' +
          '<div class="top-actions">' +
            '<button class="top-btn" id="searchBtn" type="button" aria-label="메시지 검색" title="메시지 검색">' + SVG_SEARCH + '</button>' +
            '<button class="top-btn" id="calBtn" type="button" aria-label="가족 일정" title="가족 일정">' + SVG_CALENDAR + '</button>' +
            '<button class="avatar-btn" id="settingsBtn" type="button" aria-label="내 프로필 및 설정" title="설정" style="background:' + esc(me.avatar_color) + '">' + esc(initialOf(me.role)) + '</button>' +
          '</div>' +
        '</header>' +
        '<div id="pinWrap" class="pin-wrap" hidden></div>' +
        '<div id="searchWrap" class="search-wrap" hidden>' +
          '<div class="search-bar">' + SVG_SEARCH_SM +
            '<input id="searchInput" type="search" placeholder="메시지 검색" autocomplete="off" aria-label="메시지 검색">' +
            '<span class="search-count" id="searchCount"></span>' +
            '<button class="search-close" id="searchClose" type="button" aria-label="검색 닫기">' + SVG_CLOSE + '</button>' +
          '</div>' +
        '</div>' +
        '<main class="msg-scroll" id="msgScroll"><div id="msgList"></div></main>' +
        '<button class="jump-btn" id="jumpBtn" type="button" hidden>새 메시지 ↓</button>' +
        '<footer class="composer">' +
          '<div id="draftPhoto"></div>' +
          '<div id="replyBar"></div>' +
          '<div class="paste-row" id="pasteRow"><button class="paste-chip" id="pasteBtn" type="button" aria-label="클립보드에서 붙여넣기" title="클립보드에 복사한 링크·내용을 입력창에 붙여넣기"><span class="pc-ico">🔗</span>링크 붙여넣기</button></div>' +
          '<div class="composer-row">' +
            '<button class="icon-btn" id="photoBtn" type="button" aria-label="사진 보내기" title="사진 보내기">' + SVG_CAMERA + '</button>' +
            '<input id="fileInput" type="file" accept="image/*" multiple hidden>' +
            '<textarea id="msgInput" rows="1" enterkeyhint="enter" placeholder="가족에게 메시지 보내기" aria-label="메시지 입력" maxlength="2000"></textarea>' +
            '<button class="icon-btn" id="sendBtn" type="button" aria-label="보내기" disabled>' + SVG_SEND + '</button>' +
          '</div>' +
        '</footer>' +
      '</div>';
  }
  function bindChat() {
    var searchBtn = $('#searchBtn'), searchClose = $('#searchClose'), searchInput = $('#searchInput');
    var settingsBtn = $('#settingsBtn');
    var photoBtn = $('#photoBtn'), fileInput = $('#fileInput');
    var input = $('#msgInput'), sendBtn = $('#sendBtn');
    var sc = $('#msgScroll'), list = $('#msgList');

    var calBtn = $('#calBtn');
    if (calBtn) calBtn.addEventListener('click', openCalendar);
    searchBtn.addEventListener('click', function () { toggleSearch(!S.searchOpen); });
    searchClose.addEventListener('click', function () { toggleSearch(false); });
    searchInput.addEventListener('input', function () {
      S.query = searchInput.value || '';
      renderList();
    });
    settingsBtn.addEventListener('click', function () { openSettings('main'); });
    photoBtn.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', handleFile);
    input.addEventListener('input', function () { autoGrow(); updateSendBtn(); });
    /* 키패드·PC 엔터는 항상 줄바꿈(다음 줄) — 전송은 오른쪽 전송 버튼으로만 합니다. */
    var pasteBtn = $('#pasteBtn');
    if (pasteBtn) pasteBtn.addEventListener('click', pasteFromClipboard);
    input.addEventListener('focus', function () {
      /* 채팅 입력창을 누르면 마지막 메시지가 항상 보이도록: 즉시 + 키보드가
         열리며 높이가 바뀌는 동안 몇 번 더 맨 아래로 맞춘다. */
      S.kbScrollUntil = Date.now() + 900;
      pinBottom();
    });
    /* 안드로이드 Chrome에서 입력창 포커스 중 송신 버튼을 한 번에 누를 수 있게:
       pointerdown·mousedown 에서 기본 동작(포커스 이동 → 키보드 내려감 → 레이아웃 점프)을 막는다.
       전송은 click 하나로만 처리하고 sendCurrent 의 sending 가드로 중복을 막는다. */
    [sendBtn, photoBtn].forEach(function (btn) {
      if (!btn) return;
      btn.addEventListener('pointerdown', function (ev) { ev.preventDefault(); }, { passive: false });
      btn.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    });
    sendBtn.addEventListener('click', sendCurrent);
    sc.addEventListener('scroll', function () {
      S.stickBottom = isNearBottom();
      if (S.stickBottom) hideJump();
      if (S.menuId != null) closeMenu();
    }, { passive: true });
    /* 사진이 늦게 로드돼 목록 높이가 늘어나도, 바닥을 보고 있으면 맨 아래 유지 */
    list.addEventListener('load', function (ev) {
      var t = ev.target;
      if (t && t.tagName === 'IMG' && t.classList && t.classList.contains('photo-img') && S.stickBottom) scrollBottom();
    }, true);
    $('#jumpBtn').addEventListener('click', function () { scrollBottom(true); hideJump(); });
    list.addEventListener('click', handleListClick);
    list.addEventListener('pointerdown', onListPointerDown, { passive: true });
    list.addEventListener('pointerup', onListPointerUp, { passive: true });
    list.addEventListener('pointercancel', onListPointerUp, { passive: true });
    list.addEventListener('pointermove', onListPointerMove, { passive: true });
    $('#pinWrap').addEventListener('click', function (ev) {
      if (ev.target.closest('#pinToggle')) { toggleNotice(); return; }
      if (ev.target.closest('#pinCollapse')) { setNoticeOpen(false); return; }
      if (ev.target.closest('#pinEdit')) { openNoticeEditor(); return; }
      if (ev.target.closest('#pinUnpin')) {
        if (S.pinned && S.pinned.kind !== 'notice' && S.pinned.id != null) doPin(S.pinned.id, false);
        else clearNotice();
      }
    });
    $('#draftPhoto').addEventListener('click', function (ev) {
      if (ev.target.closest('#draftX')) { clearDraftPhoto(); return; }
      var x = ev.target.closest('.dp-x');
      if (x) removeDraftPhotoAt(x.getAttribute('data-didx'));
    });
    $('#replyBar').addEventListener('click', function (ev) {
      if (ev.target.closest('#replyCancel')) cancelReply();
    });
    updateSendBtn();
  }

  function startPolling() {
    stopPolling();
    S.pollTimer = setInterval(function () { if (!document.hidden) refresh(false); }, POLL_MS);
  }
  function stopPolling() { if (S.pollTimer) { clearInterval(S.pollTimer); S.pollTimer = null; } }

  var refreshing = false;
  async function refresh(initial) {
    if (refreshing || !S.token || S.view !== 'chat') return;
    refreshing = true;
    try {
      var res = await api('/api/chat', { action: 'list', token: S.token });
      if (!res || !res.ok) {
        if (res && res.code === 'unauthorized') { handleUnauthorized(); return; }
        setConn(false); return;
      }
      setConn(true);
      var hash = JSON.stringify([res.me, res.room_name || DEFAULT_ROOM, res.members, res.roles, res.messages, res.pinned, res.members_read || null]);
      if (initial || hash !== S.hash) {
        var prevLast = S.messages.length ? Number(S.messages[S.messages.length - 1].id) : 0;
        var newLast = res.messages.length ? Number(res.messages[res.messages.length - 1].id) : 0;
        var lastMsg = res.messages.length ? res.messages[res.messages.length - 1] : null;
        var sc = $('#msgScroll');
        var nearBefore = sc ? isNearBottom() : true;
        var newOther = !initial && newLast > prevLast && lastMsg && !lastMsg.mine;
        S.me = res.me; S.members = res.members || []; S.roles = res.roles || S.roles;
        S.messages = res.messages || []; S.pinned = res.pinned || null; S.hash = hash;
        S.roomName = String(res.room_name || DEFAULT_ROOM).trim() || DEFAULT_ROOM;
        syncBgFromServer(res.me && res.me.chat_bg);
        applyRoomName();
        renderTop();
        renderPin();
        renderList();
        ensureLinkPreviews();
        if (S.openSettings && S.settingsView === 'main') refreshSheetIfIdle();
        if (newOther && !nearBefore && !S.searchOpen && !isNearBottom()) showJump();
        ensurePhotoUrls();
        if (S.lightbox) syncLightbox();
        if (S.menuId != null && !findMsg(S.menuId)) closeMenu();
        // 화면이 보이면 새 메시지까지 읽음 처리 + 숫자 배지·알림 지우기,
        // 숨김 상태면 배지를 안 읽은 개수로 유지한다
        if (!document.hidden) {
          if (initial || newLast !== S.lastReadSent) { S.lastReadSent = newLast; markReadAndClear(newLast); }
        } else {
          syncHiddenBadge();
        }
      } else if (initial) {
        renderList();
      }
      ensurePhotoUrls();
      // 일정 창이 열려 있으면 가족이 새로 넣은 일정도 폴링으로 따라온다.
      if (S.calOpen && !S.calFormOpen) loadEvents(true);
    } catch (e) {
      setConn(false);
    } finally {
      refreshing = false;
    }
  }
  function setConn(ok) {
    // 실시간 연결 상태 점·문구는 화면에서 뺐다(알림으로 충분). 내부 상태만 기억한다.
    S.connected = ok;
  }
  function handleUnauthorized() {
    toast('다시 로그인해 주세요.');
    doLogout();
  }
  function renderTop() {
    var btn = $('#settingsBtn'); if (!btn || !S.me) return;
    btn.style.background = S.me.avatar_color || '#6FC2A0';
    var url = S.me.avatar_path ? photoSrc(S.me.avatar_path) : '';
    if (url) {
      btn.classList.add('has-photo');
      btn.setAttribute('data-av-painted', url);
      btn.innerHTML = '<img class="avatar-img" src="' + esc(url) + '" alt="">';
    } else {
      btn.classList.remove('has-photo');
      btn.removeAttribute('data-av-painted');
      btn.textContent = initialOfMember(S.me.role, S.me.display_name);
    }
    applyRoomName();
    paintAvatars();
  }

  /* ───────────── 공지 배너 (접고 펴기 · 직접 작성/수정) ───────────── */
  function loadNoticeOpen() {
    try { return localStorage.getItem(NOTICE_OPEN_KEY) === '1'; } catch (e) { return false; }
  }
  function saveNoticeOpen(v) {
    try { if (v) localStorage.setItem(NOTICE_OPEN_KEY, '1'); else localStorage.removeItem(NOTICE_OPEN_KEY); } catch (e) {}
  }
  function pinText(p) {
    var t = p && p.body ? String(p.body).trim() : '';
    if (t) return t;
    return p && p.has_photo ? '사진 공지' : '공지';
  }
  function noticeIsMessage(p) { return !!(p && p.kind !== 'notice' && p.id != null); }
  function setNoticeOpen(v) {
    S.noticeOpen = !!v;
    saveNoticeOpen(S.noticeOpen);
    renderPin();
    if (S.stickBottom) scrollBottom();
  }
  function toggleNotice() { setNoticeOpen(!S.noticeOpen); }
  function renderPin() {
    var wrap = $('#pinWrap'); if (!wrap) return;
    var p = S.pinned;
    if (!p) { wrap.hidden = true; wrap.innerHTML = ''; return; }
    wrap.hidden = false;
    var text = pinText(p);
    var open = !!S.noticeOpen;
    var isMsg = noticeIsMessage(p);
    var by = p.by_name || p.display_name || '';
    var date = p.pinned_at ? fmtShortDate(p.pinned_at) : '';
    var byline = by + (by && date ? ' · ' : '') + date;
    wrap.innerHTML =
      '<div class="pin-banner' + (open ? ' expanded' : '') + '" id="pinBanner" data-kind="' + (isMsg ? 'message' : 'notice') + '">' +
        '<div class="pin-head">' +
          '<span class="pin-badge">' + (isMsg ? '📌' : '📣') + ' 공지</span>' +
          '<button class="pin-main" id="pinToggle" type="button" aria-expanded="' + (open ? 'true' : 'false') + '">' +
            '<span class="pin-text">' + esc(text) + (p.has_photo && p.body && String(p.body).trim() ? ' 📷' : '') + '</span>' +
            '<span class="pin-more" id="pinMore"' + (open ? ' hidden' : '') + '>펼치기 ▾</span>' +
          '</button>' +
        '</div>' +
        (open ?
          '<div class="pin-detail" id="pinDetail">' +
            '<span class="pin-by" id="pinBy">' + esc(byline) + '</span>' +
            '<span class="pin-actions">' +
              '<button class="pin-act" id="pinCollapse" type="button">접기 ▴</button>' +
              '<button class="pin-act" id="pinEdit" type="button">수정</button>' +
              '<button class="pin-act danger" id="pinUnpin" type="button">해제</button>' +
            '</span>' +
          '</div>' : '') +
      '</div>';
  }
  async function saveNotice(text) {
    if (S.noticeBusy) return { ok: false, code: 'busy' };
    S.noticeBusy = true;
    try {
      var res = await api('/api/chat', { action: 'notice', token: S.token, text: text });
      if (res && res.ok) {
        S.hash = '';
        await refresh(false);
        ensurePhotoUrls();
        if (S.openSettings && S.settingsView === 'main') refreshSheetIfIdle();
        return { ok: true, notice: res.notice || null };
      }
      if (res && res.code === 'unauthorized') { handleUnauthorized(); return { ok: false, code: 'unauthorized' }; }
      return { ok: false, code: (res && res.code) || 'failed' };
    } catch (e) {
      return { ok: false, code: 'network' };
    } finally { S.noticeBusy = false; }
  }
  async function clearNotice() {
    var had = !!S.pinned;
    var res = await saveNotice('');
    if (res.ok) {
      if (S.openSettings && S.settingsView === 'main') renderSheet();
      toast(had ? '공지를 해제했어요.' : '공지를 해제했어요.');
    } else if (res.code !== 'unauthorized' && res.code !== 'busy') {
      toast('공지를 해제하지 못했어요.', 'err');
    }
  }
  function openNoticeEditor() {
    var dlg = $('#noticeDlg'); if (!dlg) return;
    var p = S.pinned;
    var isMsg = noticeIsMessage(p);
    var cur = p && p.body ? String(p.body) : '';
    var ttl = $('#noticeDlgTitle'); if (ttl) ttl.textContent = p ? '공지 수정' : '공지 쓰기';
    var save = $('#noticeSave'); if (save) save.textContent = p ? '공지 저장' : '공지 올리기';
    var inp = $('#noticeInput'); if (inp) inp.value = cur;
    var msg = $('#noticeMsg'); if (msg) { msg.className = 'form-msg'; msg.textContent = ''; }
    var hint = $('#noticeHint');
    if (hint) hint.textContent = isMsg ? '메시지에 고정한 공지예요. 저장하면 직접 쓴 공지로 바뀌어요. (최대 200자)' : '최대 200자';
    updateNoticeCount();
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    setTimeout(function () { try { if (inp) inp.focus(); } catch (e) {} }, 30);
  }
  function closeNoticeEditor() {
    var dlg = $('#noticeDlg');
    if (dlg && dlg.open) { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
  }
  function updateNoticeCount() {
    var inp = $('#noticeInput'), el = $('#noticeCount');
    if (inp && el) el.textContent = String((inp.value || '').length);
  }
  async function submitNoticeForm(ev) {
    ev.preventDefault();
    var inp = $('#noticeInput'), msg = $('#noticeMsg');
    if (!inp) return;
    var text = String(inp.value || '').replace(/\r\n/g, '\n').trim();
    if (msg) { msg.className = 'form-msg'; msg.textContent = ''; }
    if (!text) { if (msg) msg.textContent = '공지 내용을 적어 주세요.'; return; }
    if (text.length > 200) { if (msg) msg.textContent = '공지는 200자까지 쓸 수 있어요.'; return; }
    var had = !!S.pinned;
    var btn = $('#noticeSave'); if (btn) btn.disabled = true;
    var res = await saveNotice(text);
    if (btn) btn.disabled = false;
    if (res.ok) {
      closeNoticeEditor();
      toast(had ? '공지를 수정했어요.' : '공지를 올렸어요.');
    } else if (res.code === 'too_long') { if (msg) msg.textContent = '공지는 200자까지 쓸 수 있어요.'; }
    else if (res.code === 'unauthorized') { /* handleUnauthorized 가 처리 */ }
    else if (res.code !== 'busy') { if (msg) msg.textContent = '공지를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'; }
  }

  /* ───────────── 검색 ───────────── */
  function toggleSearch(open) {
    S.searchOpen = !!open;
    S.query = '';
    var wrap = $('#searchWrap'), input = $('#searchInput'), btn = $('#searchBtn');
    if (!wrap) return;
    wrap.hidden = !S.searchOpen;
    if (btn) btn.classList.toggle('on', S.searchOpen);
    if (input) input.value = '';
    closeMenu();
    renderList();
    if (S.searchOpen) { try { input.focus(); } catch (e) {} }
    else scrollBottom();
  }
  function searchMatches(q) {
    var s = String(q || '').trim().toLowerCase();
    if (!s) return S.messages;
    return S.messages.filter(function (m) { return !m.deleted && m.body && m.body.toLowerCase().indexOf(s) >= 0; });
  }
  function updateSearchCount() {
    var el = $('#searchCount'); if (!el) return;
    if (!S.searchOpen) { el.textContent = ''; return; }
    var q = S.query.trim();
    if (!q) { el.textContent = ''; return; }
    el.textContent = searchMatches(q).length + '개';
  }

  /* ───────────── 메시지 목록 렌더 ───────────── */
  function distFromBottom() {
    var sc = $('#msgScroll'); if (!sc) return 0;
    return sc.scrollHeight - sc.scrollTop - sc.clientHeight;
  }
  function isNearBottom() {
    return distFromBottom() < 90;
  }
  function scrollBottom(smooth) {
    var sc = $('#msgScroll'); if (!sc) return;
    if (smooth && sc.scrollTo) { try { sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); return; } catch (e) {} }
    sc.scrollTop = sc.scrollHeight;
  }
  /* 입력창 포커스·키보드 열림 직후: 지금 바로 + 80/220/400ms 뒤 한 번 더 맨 아래로 */
  function pinBottom() {
    if (S.view !== 'chat') return;
    S.stickBottom = true;
    scrollBottom();
    for (var i = 0; i < S.kbScrollTimers.length; i++) clearTimeout(S.kbScrollTimers[i]);
    S.kbScrollTimers = [80, 220, 400].map(function (ms) {
      return setTimeout(function () {
        if (S.view !== 'chat') return;
        if (typingFocused()) { S.stickBottom = true; scrollBottom(); }
      }, ms);
    });
  }
  function showJump() { var b = $('#jumpBtn'); if (b) b.hidden = false; }
  function hideJump() { var b = $('#jumpBtn'); if (b) b.hidden = true; }

  /* ───────────── 링크 미리보기 카드 ───────────── */
  var SVG_GO = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function cleanUrlToken(u) {
    var s = String(u || '');
    while (s.length > 8) {
      var ch = s.slice(-1);
      if ('.,!?;:'.indexOf(ch) >= 0) { s = s.slice(0, -1); continue; }
      if (ch === ')' && (s.match(/\(/g) || []).length < (s.match(/\)/g) || []).length) { s = s.slice(0, -1); continue; }
      if (ch === ']' && (s.match(/\[/g) || []).length < (s.match(/\]/g) || []).length) { s = s.slice(0, -1); continue; }
      if (ch === '}' && (s.match(/\{/g) || []).length < (s.match(/\}/g) || []).length) { s = s.slice(0, -1); continue; }
      break;
    }
    return s;
  }
  function splitUrls(text) {
    var raw = String(text == null ? '' : text);
    var out = [], re = /https?:\/\/[^\s<>"']+/g, last = 0, m;
    while ((m = re.exec(raw))) {
      var tok = m[0], url = cleanUrlToken(tok);
      if (m.index > last) out.push({ type: 'text', text: raw.slice(last, m.index) });
      if (url && /^https?:\/\/[^\/\s]+/i.test(url)) {
        out.push({ type: 'url', url: url });
        var tail = tok.slice(url.length);
        if (tail) out.push({ type: 'text', text: tail });
      } else {
        out.push({ type: 'text', text: tok });
      }
      last = m.index + tok.length;
    }
    if (last < raw.length) out.push({ type: 'text', text: raw.slice(last) });
    return out;
  }
  // 원문 → esc → 검색어 하이라이트. URL 은 표시 글자에만 <mark> 를 넣고 href 는 원본을 esc 해서 깨지지 않는다.
  function highlightEsc(str, q) {
    var s = esc(String(str == null ? '' : str));
    if (q) {
      try {
        s = s.replace(new RegExp(escRe(esc(q)), 'gi'), function (mm) { return '<mark>' + mm + '</mark>'; });
      } catch (e) {}
    }
    return s;
  }
  function bodyHTML(text, q) {
    var parts = splitUrls(text), html = '';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.type === 'text') html += highlightEsc(p.text, q);
      else html += '<a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + highlightEsc(p.url, q) + '</a>';
    }
    return html;
  }
  function linkHostInfo(rawUrl) {
    var u;
    try { u = new URL(rawUrl); } catch (e) { return null; }
    var proto = String(u.protocol || '').toLowerCase();
    if (proto !== 'https:' && proto !== 'http:') return null;
    var fullHost = String(u.hostname || '').toLowerCase();
    if (!fullHost) return null;
    var host = fullHost.replace(/^www\./, '');
    var path = String(u.pathname || '').toLowerCase();
    var kind = 'generic', label = host, icon = '🔗', cls = 'lc-generic';
    var title = host, sub = '링크 열어 보기';
    function hostIs(h) { return host === h || host.slice(-(h.length + 1)) === '.' + h; }
    if (host === 'naver.me' || hostIs('map.naver.com') || host === 'm.place.naver.com' || host === 'place.map.naver.com') {
      kind = 'naver-map'; label = '네이버 지도'; icon = '🗺️'; cls = 'lc-naver';
      title = '네이버 지도에서 보기'; sub = '지도에서 위치 보기';
    } else if (host === 'kko.to' || hostIs('map.kakao.com') || host === 'place.map.kakao.com') {
      kind = 'kakao-map'; label = '카카오맵'; icon = '📍'; cls = 'lc-kakao';
      title = '카카오맵에서 보기'; sub = '카카오맵에서 위치 보기';
    } else if (host === 'maps.app.goo.gl' || (host === 'goo.gl' && path.indexOf('/maps') === 0) || hostIs('maps.google.com') || hostIs('maps.google.co.kr') || ((host === 'google.com' || host === 'google.co.kr') && path.indexOf('/maps') === 0)) {
      kind = 'google-map'; label = '구글 지도'; icon = '🗺️'; cls = 'lc-google';
      title = '구글 지도에서 보기'; sub = '구글 지도에서 위치 보기';
    } else if (host === 'youtu.be' || hostIs('youtube.com') || hostIs('youtube-nocookie.com') || hostIs('youtube.co.kr')) {
      kind = 'youtube'; label = '유튜브'; icon = '▶️'; cls = 'lc-youtube';
      title = '유튜브 영상'; sub = '유튜브에서 보기';
    }
    return { kind: kind, label: label, icon: icon, cls: cls, host: fullHost, displayHost: host, title: title, sub: sub };
  }
  function linkCardHTML(url) {
    var info = linkHostInfo(url);
    if (!info) return '';
    var meta = S.linkMeta[url];
    var title = info.title, sub = info.sub;
    if (meta && meta.ok) {
      var mt = cleanMetaStr(meta.title, 140);
      if (mt && mt.toLowerCase() !== info.label.toLowerCase() && mt.toLowerCase() !== info.displayHost) title = mt;
      var md = cleanMetaStr(meta.description, 240);
      var ms = cleanMetaStr(meta.site_name, 60);
      sub = info.label + (md ? ' · ' + md : (ms ? ' · ' + ms : ''));
    }
    return '<a class="link-card ' + info.cls + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" data-lcard-url="' + esc(url) + '">' +
      '<span class="lc-ico ' + info.cls + '" aria-hidden="true">' + info.icon + '</span>' +
      '<span class="lc-main"><span class="lc-title">' + esc(title) + '</span><span class="lc-sub">' + esc(sub) + '</span></span>' +
      '<span class="lc-go"><span class="lc-go-t">열기</span>' + SVG_GO + '</span></a>';
  }
  function linkCardsHTML(text) {
    var parts = splitUrls(text), urls = [], seen = {};
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.type !== 'url' || seen[p.url]) continue;
      if (!linkHostInfo(p.url)) continue;
      seen[p.url] = 1; urls.push(p.url);
    }
    if (!urls.length) return '';
    return '<div class="link-cards">' + urls.slice(0, 3).map(linkCardHTML).join('') + '</div>';
  }
  function cleanMetaStr(v, max) {
    var s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
    return s.length > max ? s.slice(0, max).trim() : s;
  }
  function loadLinkMetaCache() {
    try {
      var raw = sessionStorage.getItem(LINK_META_KEY);
      var obj = raw ? JSON.parse(raw) : null;
      S.linkMeta = (obj && typeof obj === 'object' && !Array.isArray(obj)) ? obj : {};
    } catch (e) { S.linkMeta = {}; }
    Object.keys(S.linkMeta).forEach(function (k) {
      var m = S.linkMeta[k];
      if (!m || typeof m !== 'object' || m.loading) delete S.linkMeta[k];
    });
  }
  function saveLinkMetaCache() {
    try {
      var keys = Object.keys(S.linkMeta).filter(function (k) { var m = S.linkMeta[k]; return m && !m.loading; });
      if (keys.length > 60) keys.slice(0, keys.length - 60).forEach(function (k) { delete S.linkMeta[k]; });
      var out = {};
      keys.forEach(function (k) { var m = S.linkMeta[k]; if (m && (m.ok || m.failed)) out[k] = m; });
      sessionStorage.setItem(LINK_META_KEY, JSON.stringify(out));
    } catch (e) {}
  }
  var linkQueue = [], linkActive = false;
  function collectLinkUrls() {
    var urls = [], seen = {};
    for (var i = 0; i < S.messages.length; i++) {
      var m = S.messages[i];
      if (!m || m.deleted || !m.body) continue;
      var parts = splitUrls(m.body);
      for (var j = 0; j < parts.length; j++) {
        var p = parts[j];
        if (p.type === 'url' && !seen[p.url] && linkHostInfo(p.url)) { seen[p.url] = 1; urls.push(p.url); }
      }
      if (urls.length >= 30) break;
    }
    return urls;
  }
  function ensureLinkPreviews() {
    if (!S.token) return;
    var urls = collectLinkUrls();
    for (var i = 0; i < urls.length; i++) {
      var u = urls[i];
      if (S.linkMeta[u]) continue;
      S.linkMeta[u] = { loading: true };
      linkQueue.push(u);
    }
    pumpLinkQueue();
  }
  function pumpLinkQueue() {
    if (linkActive) return;
    var u = linkQueue.shift();
    if (!u) return;
    if (!S.linkMeta[u] || !S.linkMeta[u].loading) { pumpLinkQueue(); return; }
    linkActive = true;
    api('/api/link-preview', { token: S.token, url: u }).then(function (res) {
      linkActive = false;
      if (res && res.ok) {
        S.linkMeta[u] = {
          ok: true,
          title: cleanMetaStr(res.title, 140),
          description: cleanMetaStr(res.description, 240),
          site_name: cleanMetaStr(res.site_name, 60),
          domain: cleanMetaStr(res.domain, 80)
        };
      } else if (res && res.code === 'unauthorized') {
        delete S.linkMeta[u];
        linkQueue = [];
        if (S.view === 'chat') handleUnauthorized();
        return;
      } else {
        S.linkMeta[u] = { failed: true };
      }
      saveLinkMetaCache();
      if (S.view === 'chat') renderList();
      pumpLinkQueue();
    }).catch(function () {
      linkActive = false;
      S.linkMeta[u] = { failed: true };
      saveLinkMetaCache();
      if (S.view === 'chat') renderList();
      pumpLinkQueue();
    });
  }
  function reactionsHTML(m) {
    var keys = EMOJIS.filter(function (e) { return m.reactions && m.reactions[e] && m.reactions[e].length; });
    if (!keys.length) return '';
    var meRole = S.me ? S.me.role : '';
    var html = keys.map(function (e) {
      var roles = m.reactions[e];
      var on = roles.indexOf(meRole) >= 0;
      var dots = roles.slice(0, 4).map(function (r) { return '<i class="rdot" style="background:' + esc(colorOf(r)) + '"></i>'; }).join('');
      var names = roles.map(function (r) { return nameOf(r); }).join(', ');
      return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="chip" data-id="' + esc(m.id) + '" data-emoji="' + esc(e) + '" title="' + esc(names) + '가 남겼어요" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="ce">' + e + '</span><span class="cc">' + roles.length + '</span><span class="rdots">' + dots + '</span></button>';
    }).join('');
    return '<div class="reactions">' + html + '</div>';
  }
  /* ───────────── 답장(인용) ───────────── */
  function replyPreviewText(body, hasPhoto, deleted) {
    if (deleted) return '삭제된 메시지예요';
    var t = String(body || '').replace(/\s+/g, ' ').trim();
    if (hasPhoto) return t ? '📷 ' + t : '📷 사진';
    return t || '메시지';
  }
  function replyQuoteHTML(m) {
    if (!m || m.deleted) return '';
    if (m.reply_to_id == null && !m.reply_deleted) return '';
    var deleted = !!m.reply_deleted;
    var who = deleted ? '원본 메시지' : (m.reply_sender_name || '가족');
    var txt = deleted ? '삭제된 메시지예요' : replyPreviewText(m.reply_body, m.reply_has_photo, false);
    return '<button type="button" class="reply-quote' + (deleted ? ' is-deleted' : '') + '" data-act="quote" data-reply="' + esc(m.reply_to_id == null ? '' : m.reply_to_id) + '" title="원본 메시지로 이동">' +
      '<span class="rq-who">' + esc(who) + '</span>' +
      '<span class="rq-text">' + esc(txt) + '</span></button>';
  }
  function startReply(id) {
    var m = findMsg(id);
    if (!m || m.deleted) return;
    S.replyTo = {
      id: m.id, display_name: m.display_name || '가족', role: m.role,
      body: m.body || '', photo_path: m.photo_path || null
    };
    renderReplyBar();
    var ta = $('#msgInput');
    if (ta) { try { ta.focus(); } catch (e) {} }
    if (S.stickBottom) scrollBottom();
  }
  function cancelReply() {
    S.replyTo = null;
    renderReplyBar();
  }
  function renderReplyBar() {
    var box = $('#replyBar'); if (!box) return;
    var distBefore = distFromBottom();
    var r = S.replyTo;
    if (!r) { box.innerHTML = ''; if (distBefore < 240) scrollBottom(); return; }
    var txt = replyPreviewText(r.body, !!r.photo_path, false);
    box.innerHTML = '<div class="reply-bar" data-reply-id="' + esc(r.id) + '">' +
      '<div class="rb-info"><span class="rb-who">' + esc(r.display_name) + '에게 답장</span>' +
      '<span class="rb-text">' + esc(txt) + '</span></div>' +
      '<button type="button" class="rb-x" id="replyCancel" aria-label="답장 취소" title="답장 취소">✕</button></div>';
    if (distBefore < 240) scrollBottom();
  }
  function scrollToMessage(id) {
    if (id == null || id === '') return;
    var el = document.querySelector('.msg[data-id="' + String(id) + '"]');
    if (!el) { toast('원본 메시지를 찾을 수 없어요.'); return; }
    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
    var flash = function () {
      var cur = document.querySelector('.msg[data-id="' + String(id) + '"]') || el;
      cur.classList.remove('flash');
      void cur.offsetWidth;
      cur.classList.add('flash');
    };
    flash();
    clearTimeout(S.flashTimer);
    S.flashTimer = setTimeout(function () {
      var cur = document.querySelector('.msg[data-id="' + String(id) + '"]');
      if (cur) cur.classList.remove('flash');
    }, 1200);
  }

  function pendingTimeText(m) {
    if (!m.pending) return fmtTime(m.created_at);
    if (m.photoUploading) {
      return '사진 올리는 중…' + ((m.photoTotal || 1) > 1 ? ' (' + (m.photoProgress || 1) + '/' + m.photoTotal + ')' : '');
    }
    return '보내는 중…';
  }
  function msgHTML(m, q, prev) {
    var mine = !!m.mine;
    var cont = !mine && prev && !prev.deleted && !m.deleted && prev.role === m.role && dayKey(prev.created_at) === dayKey(m.created_at);
    var cls = 'msg ' + (mine ? 'mine' : 'other') + (cont ? ' cont' : '') + (m.pending ? ' pending' : '') + (m.deleted ? ' is-deleted' : '');
    var idAttr = m.pending ? m.tmpId : m.id;
    var mem = memberByRole(m.role);
    var avPath = m.avatar_path || (mem && mem.avatar_path) || '';
    var avatar = mine ? '' : avatarHTML(avPath, m.avatar_color || colorOf(m.role), initialOfMember(m.role, m.display_name), { attrs: ' aria-hidden="true"' });
    var who = mine ? '' : '<div class="who">' + esc(m.display_name || '') + '</div>';
    var bubble;
    var quote = replyQuoteHTML(m);
    if (m.deleted) {
      bubble = '<div class="bubble deleted">삭제된 메시지예요</div>';
    } else if (m.photo_path || m.previewUrl) {
      var url = m.previewUrl || photoSrc(m.photo_path);
      var img = url
        ? '<img class="photo-img" src="' + esc(url) + '" alt="' + esc((m.display_name || '가족') + '의 사진') + '" loading="lazy">'
        : '<div class="photo-ph">사진 불러오는 중…</div>';
      bubble = '<div class="bubble photo-bubble">' + quote +
        '<button class="photo-btn" type="button" data-act="photo" data-id="' + esc(idAttr) + '" aria-label="사진 크게 보기">' + img + '</button>' +
        (m.body ? '<div class="txt">' + bodyHTML(m.body, q) + linkCardsHTML(m.body) + '</div>' : '') +
        '</div>';
    } else {
      bubble = '<div class="bubble" data-act="tapmenu" data-id="' + esc(m.id) + '">' + quote + bodyHTML(m.body, q) + linkCardsHTML(m.body) + '</div>';
    }
    var reactions = (!m.deleted && !m.pending) ? reactionsHTML(m) : '';
    var time = pendingTimeText(m);
    var more = (!m.deleted && !m.pending) ? '<button class="more" type="button" data-act="menu" data-id="' + esc(m.id) + '" aria-label="메시지 메뉴" title="메뉴">⋯</button>' : '';
    // 카톡처럼 안 읽은 가족 수 — 0명이면 아무것도 보이지 않는다
    var unread = (!m.deleted && !m.pending) ? Math.max(0, Math.floor(Number(m.unread_count) || 0)) : 0;
    var unreadHTML = unread > 0 ? '<span class="unread" title="안 읽은 가족 ' + unread + '명">' + unread + '</span>' : '';
    return '<div class="' + cls + '" data-id="' + esc(idAttr) + '">' +
      avatar +
      '<div class="msg-col">' + who + bubble + reactions + '</div>' +
      '<div class="meta">' + unreadHTML + '<span class="time">' + esc(time) + '</span>' + more + '</div>' +
      '</div>';
  }
  /* ───────────── 사진 묶음(카톡식 격자) ───────────── */
  function photoMsgLike(m) { return !!m && !m.deleted && (!!m.photo_path || !!m.previewUrl); }
  function canJoinAlbum(first, prev, next) {
    if (!photoMsgLike(next)) return false;
    if (next.role !== first.role) return false;
    if (String(next.body || '').trim()) return false;            // 두 번째 이후는 글이 없어야
    if (next.reply_to_id != null || next.reply_deleted) return false; // 답장도 없어야
    if (dayKey(next.created_at) !== dayKey(prev.created_at)) return false;
    var dt = new Date(next.created_at).getTime() - new Date(prev.created_at).getTime();
    if (!isFinite(dt) || dt < -3000 || dt > ALBUM_GAP_MS) return false; // 120초 이내 연속(기기·서버 시각 오차 3초 허용)
    return true;
  }
  function buildAlbumGroups(msgs) {
    var out = [], i = 0;
    while (i < msgs.length) {
      var m = msgs[i];
      if (photoMsgLike(m)) {
        var group = [m], j = i + 1;
        while (j < msgs.length && canJoinAlbum(m, group[group.length - 1], msgs[j])) {
          group.push(msgs[j]); j++;
        }
        if (group.length >= 2) { out.push({ type: 'album', msgs: group }); i = j; continue; }
      }
      out.push({ type: 'msg', msg: m });
      i++;
    }
    return out;
  }
  function albumHTML(group, q, prev) {
    var first = group[0], last = group[group.length - 1];
    var mine = !!first.mine;
    var anyPending = group.some(function (x) { return !!x.pending; });
    var cont = !mine && prev && !prev.deleted && prev.role === first.role && dayKey(prev.created_at) === dayKey(first.created_at);
    var cls = 'msg msg-album ' + (mine ? 'mine' : 'other') + (cont ? ' cont' : '') + (anyPending ? ' pending' : '');
    var idAttr = last.pending ? last.tmpId : last.id;
    var ids = group.map(function (x) { return String(x.pending ? x.tmpId : x.id); });
    var mem = memberByRole(first.role);
    var avPath = first.avatar_path || (mem && mem.avatar_path) || '';
    var avatar = mine ? '' : avatarHTML(avPath, first.avatar_color || colorOf(first.role), initialOfMember(first.role, first.display_name), { attrs: ' aria-hidden="true"' });
    var who = mine ? '' : '<div class="who">' + esc(first.display_name || '') + '</div>';
    var cols = (group.length === 2 || group.length === 4) ? 'pg-2col' : 'pg-3col';
    var tiles = group.map(function (x, i) {
      var url = x.previewUrl || photoSrc(x.photo_path);
      var tid = x.pending ? x.tmpId : x.id;
      var img = url
        ? '<img class="photo-img" src="' + esc(url) + '" alt="' + esc((x.display_name || '가족') + '의 사진 ' + (i + 1)) + '" loading="lazy">'
        : '<span class="pg-ph">불러오는 중…</span>';
      return '<button class="pg-tile" type="button" data-act="photo" data-id="' + esc(tid) + '" aria-label="사진 크게 보기 (' + (i + 1) + '/' + group.length + ')">' + img + '</button>';
    }).join('');
    var quote = replyQuoteHTML(first);
    var cap = first.body ? '<div class="album-cap">' + bodyHTML(first.body, q) + linkCardsHTML(first.body) + '</div>' : '';
    var bubble = '<div class="bubble photo-bubble album-bubble">' + quote +
      '<div class="photo-grid ' + cols + '">' + tiles + '</div>' + cap + '</div>';
    var reactions = reactionsHTML(last);
    var time = pendingTimeText(last);
    if (last.pending && last.photoUploading) {
      // 묶음으로 올리는 중에는 지금 올리고 있는 사진의 번호(1/3 → 2/3 → 3/3)를 보여 준다
      for (var gi = 0; gi < group.length; gi++) {
        var gp = group[gi];
        if (gp.pending && gp.photoUploading) {
          time = '사진 올리는 중…' + ((gp.photoTotal || 1) > 1 ? ' (' + (gp.photoProgress || 1) + '/' + gp.photoTotal + ')' : '');
          break;
        }
      }
    }
    var more = (!last.deleted && !last.pending) ? '<button class="more" type="button" data-act="menu" data-id="' + esc(last.id) + '" aria-label="메시지 메뉴" title="메뉴">⋯</button>' : '';
    var unread = (!last.pending) ? Math.max(0, Math.floor(Number(last.unread_count) || 0)) : 0;
    var unreadHTML = unread > 0 ? '<span class="unread" title="안 읽은 가족 ' + unread + '명">' + unread + '</span>' : '';
    return '<div class="' + cls + '" data-id="' + esc(idAttr) + '" data-group="' + esc(ids.join(',')) + '">' +
      avatar +
      '<div class="msg-col">' + who + bubble + reactions + '</div>' +
      '<div class="meta">' + unreadHTML + '<span class="time">' + esc(time) + '</span>' + more + '</div>' +
      '</div>';
  }
  function listHTML() {
    var q = (S.searchOpen && S.query.trim()) ? S.query.trim() : '';
    var ql = q.toLowerCase();
    var msgs = q ? searchMatches(q) : S.messages;
    if (!q && msgs.length === 0 && S.pending.length === 0) {
      return '<div class="empty-chat"><div class="ec-icon">' + SVG_LOGO + '</div><b>아직 대화가 없어요</b><p>첫 마음을 가족에게 전해 보세요 🌿</p></div>';
    }
    if (q && msgs.length === 0) {
      return '<div class="search-empty">“' + esc(q) + '” 가 들어간 메시지가 없어요.</div>';
    }
    var out = [], prev = null, prevDay = '';
    if (q) {
      // 검색 중에는 한 건씩 그대로 보여 준다 (기존과 동일)
      msgs.forEach(function (m) {
        var d = dayKey(m.created_at);
        if (d !== prevDay) {
          out.push('<div class="day"><span>' + esc(fmtDateFull(m.created_at)) + '</span></div>');
          prevDay = d; prev = null;
        }
        out.push(msgHTML(m, ql, prev));
        prev = m;
      });
      return out.join('');
    }
    var seq = S.messages.concat(S.pending);
    var items = buildAlbumGroups(seq);
    items.forEach(function (it) {
      var firstM = it.type === 'album' ? it.msgs[0] : it.msg;
      var d = dayKey(firstM.created_at);
      if (d !== prevDay) {
        out.push('<div class="day"><span>' + esc(fmtDateFull(firstM.created_at)) + '</span></div>');
        prevDay = d; prev = null;
      }
      if (it.type === 'album') {
        out.push(albumHTML(it.msgs, '', prev));
        prev = it.msgs[it.msgs.length - 1];
      } else {
        out.push(msgHTML(firstM, '', prev));
        prev = firstM;
      }
    });
    return out.join('');
  }
  function renderList() {
    var sc = $('#msgScroll'), list = $('#msgList');
    if (!list || !sc) return;
    var near = isNearBottom();
    var prevTop = sc.scrollTop;
    list.innerHTML = listHTML();
    updateSearchCount();
    if (S.needScrollBottom || near) { sc.scrollTop = sc.scrollHeight; S.stickBottom = true; }
    else { sc.scrollTop = prevTop; S.stickBottom = near; }
    S.needScrollBottom = false;
    if (S.stickBottom) hideJump();
    if (S.menuId != null) { if (findMsg(S.menuId)) positionMenu(); else closeMenu(); }
    paintAvatars();
  }
  window.__mtImgFail = function (img) {
    var btn = img.closest('[data-act="photo"]');
    if (!btn) return;
    var msgEl = img.closest('.msg');
    var m = findMsg(btn.getAttribute('data-id')) || (msgEl ? findMsg(msgEl.getAttribute('data-id')) : null);
    if (!m || !m.photo_path) return;
    delete S.urls[m.photo_path];
    S.urlSkip[m.photo_path] = Date.now() + 2000;
    ensurePhotoUrls(true);
  };

  /* ───────────── 사진 서명 URL · blob 캐시 ───────────── */
  function photoSrc(path) {
    if (!path) return '';
    if (S.blobUrls[path]) return S.blobUrls[path];
    if (S.blobFail[path] === 'cors' && S.urls[path]) return S.urls[path].url;
    return '';
  }
  function downloadBlob(path, url) {
    if (S.blobUrls[path] || S.blobPending[path]) return;
    S.blobPending[path] = true;
    fetch(url).then(function (r) {
      if (!r.ok) { var e = new Error('img_http'); e.code = 'img_http'; throw e; }
      return r.blob();
    }).then(function (b) {
      delete S.blobPending[path];
      if (!S.blobUrls[path]) S.blobUrls[path] = URL.createObjectURL(b);
      renderList();
      renderPin();
      renderTop();
      paintAvatars();
      if (S.openSettings && S.settingsView === 'photos') { detachToastFrom($('#sheet')); renderSheet(); }
      if (S.lightbox) {
        var lm = findMsg(S.lightbox.id);
        var u = lm && photoSrc(lm.photo_path);
        if (u) $('#lbImg').src = u;
      }
    }).catch(function (err) {
      delete S.blobPending[path];
      if (err && err.code === 'img_http') {
        // 그사이 지워진 사진 — 다음 폴링이 메시지를 정리할 때까지 조용히 기다려요
        S.blobFail[path] = 'gone';
      } else {
        // CORS 등으로 직접 못 받으면 서명 URL 로 대신 보여 줘요
        S.blobFail[path] = 'cors';
        renderList();
        renderPin();
        renderTop();
        paintAvatars();
        if (S.openSettings && S.settingsView === 'photos') { detachToastFrom($('#sheet')); renderSheet(); }
      }
    });
  }
  function allPhotoPaths() {
    var arr = [], seen = {};
    function add(p) { if (p && !seen[p]) { seen[p] = 1; arr.push(p); } }
    S.messages.forEach(function (m) { if (!m.deleted && m.photo_path) add(m.photo_path); });
    if (S.pinned && S.pinned.photo_path) add(S.pinned.photo_path);
    S.photos.forEach(function (p) { add(p.photo_path); });
    // 프로필 사진(avatars/...)도 같은 서명 URL · blob 캐시로 불러온다
    S.members.forEach(function (m) { if (m.avatar_path) add(m.avatar_path); });
    if (S.me && S.me.avatar_path) add(S.me.avatar_path);
    return arr;
  }
  function ensurePhotoUrls(force) {
    if (S.urlsPending) return;
    var now = Date.now(), need = [];
    allPhotoPaths().forEach(function (p) {
      if (S.urls[p] && S.urls[p].exp > now + 60000) return;
      if (!force && S.urlSkip[p] && S.urlSkip[p] > now) return;
      need.push(p);
    });
    if (!need.length) return;
    S.urlsPending = true;
    api('/api/chat', { action: 'photo_urls', token: S.token, paths: need.slice(0, 60) }).then(function (res) {
      S.urlsPending = false;
      if (!res || !res.ok) { if (res && res.code === 'unauthorized') handleUnauthorized(); return; }
      var ttl = (res.expires_in || 21600) * 1000;
      var urls = res.urls || {};
      Object.keys(urls).forEach(function (p) {
        if (urls[p]) { S.urls[p] = { url: urls[p], exp: Date.now() + ttl }; delete S.urlSkip[p]; }
      });
      need.forEach(function (p) { if (!urls[p]) S.urlSkip[p] = Date.now() + 15000; });
      Object.keys(urls).forEach(function (p) { if (urls[p]) downloadBlob(p, urls[p]); });
      renderList();
      renderPin();
      renderTop();
      paintAvatars();
      if (S.openSettings && S.settingsView === 'photos') { detachToastFrom($('#sheet')); renderSheet(); }
      if (S.lightbox) {
        var lm = findMsg(S.lightbox.id);
        var u = lm && photoSrc(lm.photo_path);
        if (u) $('#lbImg').src = u;
      }
      // 남은 경로가 있으면 한 번 더
      if (allPhotoPaths().some(function (p) { return !S.urls[p]; })) setTimeout(function () { ensurePhotoUrls(); }, 400);
    }).catch(function () { S.urlsPending = false; });
  }

  /* ───────────── 메시지 메뉴 ───────────── */
  function openMenu(id, anchor) {
    var m = findMsg(id);
    if (!m || m.deleted || m.pending) return;
    S.menuId = String(id);
    S.menuAnchor = anchor || null;
    var menu = $('#msgMenu');
    renderMenu();
    menu.hidden = false;
    positionMenu();
  }
  function closeMenu() {
    var menu = $('#msgMenu');
    if (menu) menu.hidden = true;
    S.menuId = null;
    S.menuAnchor = null;
  }
  function renderMenu() {
    var m = findMsg(S.menuId);
    var menu = $('#msgMenu');
    if (!m || !menu) { closeMenu(); return; }
    var isPinned = S.pinned && sameId(S.pinned.id, m.id);
    var canPhotoDelete = !!m.photo_path && (m.mine || (S.me && S.me.role === 'mom'));
    var meRole = S.me ? S.me.role : '';
    var html = '<div class="emoji-row">' + EMOJIS.map(function (e) {
      var on = !!(m.reactions && m.reactions[e] && m.reactions[e].indexOf(meRole) >= 0);
      return '<button type="button" class="emoji-btn' + (on ? ' on' : '') + '" data-mact="react" data-emoji="' + esc(e) + '" role="menuitem" aria-label="반응 ' + e + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + e + '</button>';
    }).join('') + '</div><div class="menu-sep"></div>';
    html += '<button type="button" class="menu-item" data-mact="reply" role="menuitem"><span class="mi-ico">↩️</span>답장</button>';
    html += '<button type="button" class="menu-item" data-mact="pin" role="menuitem"><span class="mi-ico">📌</span>' + (isPinned ? '공지 해제' : '공지 고정') + '</button>';
    if (canPhotoDelete) {
      html += '<button type="button" class="menu-item" data-mact="delphoto" role="menuitem"><span class="mi-ico">🖼️</span>' + (m.body && m.body.trim() ? '사진만 삭제' : '사진 삭제') + '</button>';
    }
    if (m.mine) {
      html += '<button type="button" class="menu-item danger" data-mact="del" role="menuitem"><span class="mi-ico">🗑️</span>' + (m.photo_path ? '메시지·사진 삭제' : '메시지 삭제') + '</button>';
    }
    menu.innerHTML = html;
  }
  function positionMenu() {
    var menu = $('#msgMenu');
    if (!menu || menu.hidden || S.menuId == null) return;
    var m = findMsg(S.menuId);
    if (!m) { closeMenu(); return; }
    var msgEl = document.querySelector('.msg[data-id="' + String(m.id) + '"]');
    var anchor = (S.menuAnchor && document.body.contains(S.menuAnchor))
      ? S.menuAnchor
      : (msgEl ? (msgEl.querySelector('.more') || msgEl.querySelector('.bubble'))
               : document.querySelector('[data-act="photo"][data-id="' + String(m.id) + '"]'));
    if (!anchor) { closeMenu(); return; }
    var r = anchor.getBoundingClientRect();
    var mw = menu.offsetWidth || 220, mh = menu.offsetHeight || 130;
    var vw = window.innerWidth, vh = window.innerHeight;
    var left = Math.round(r.left + r.width / 2 - mw / 2);
    left = Math.max(8, Math.min(left, vw - mw - 8));
    var top = Math.round(r.top - mh - 8);
    if (top < 8) top = Math.round(r.bottom + 8);
    if (top + mh > vh - 8) top = Math.max(8, vh - mh - 8);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }
  function onMenuClick(ev) {
    var el = ev.target.closest('[data-mact]');
    if (!el) return;
    var act = el.getAttribute('data-mact');
    var id = S.menuId;
    if (act === 'react') { doReact(id, el.getAttribute('data-emoji')); return; }
    if (act === 'reply') { closeMenu(); startReply(id); return; }
    if (act === 'pin') {
      var pinnedNow = S.pinned && sameId(S.pinned.id, id);
      doPin(id, !pinnedNow);
      return;
    }
    if (act === 'del') { closeMenu(); confirmDeleteMessage(id); return; }
    if (act === 'delphoto') { closeMenu(); confirmDeletePhoto(id); return; }
  }

  /* ───────────── 반응 · 공지 · 삭제 ───────────── */
  function doReact(id, emoji) {
    var m = findMsg(id); if (!m) return;
    var key = String(m.id);
    var meRole = S.me.role;
    // 낙관적 토글 (화면에 바로 반영)
    var list = (m.reactions && m.reactions[emoji]) ? m.reactions[emoji].slice() : [];
    var idx = list.indexOf(meRole);
    if (idx >= 0) list.splice(idx, 1); else list.push(meRole);
    if (!m.reactions) m.reactions = {};
    if (list.length) m.reactions[emoji] = list; else delete m.reactions[emoji];
    renderList(); renderMenu(); positionMenu();
    // 같은 메시지의 반응 요청은 순서대로 하나씩 보내 서버 토글 상태를 지키고,
    // 가장 마지막 요청의 응답만 화면에 적용합니다.
    S.reactSeq[key] = (S.reactSeq[key] || 0) + 1;
    var mySeq = S.reactSeq[key];
    var prior = S.reactChain[key] || Promise.resolve();
    S.reactChain[key] = prior.then(function () {
      return api('/api/chat', { action: 'react', token: S.token, id: id, emoji: emoji }).then(function (res) {
        if (S.reactSeq[key] !== mySeq) return;
        if (res && res.ok) {
          m.reactions = res.reactions || {};
          renderList(); renderMenu(); positionMenu();
        } else if (res && res.code === 'unauthorized') {
          handleUnauthorized();
        } else {
          toast('반응을 남기지 못했어요.', 'err');
          refresh(false);
        }
      }).catch(function () {
        if (S.reactSeq[key] !== mySeq) return;
        toast('반응을 남기지 못했어요.', 'err');
        refresh(false);
      });
    });
  }
  async function doPin(id, pin) {
    closeMenu();
    try {
      var res = await api('/api/chat', { action: 'pin', token: S.token, id: id, pin: !!pin });
      if (res.ok) {
        toast(pin ? '공지를 고정했어요.' : '공지를 해제했어요.');
        await refresh(false);
        ensurePhotoUrls();
      } else if (res.code === 'unauthorized') handleUnauthorized();
      else toast('공지를 바꾸지 못했어요.', 'err');
    } catch (e) { toast('공지를 바꾸지 못했어요.', 'err'); }
  }
  function confirmDeleteMessage(id) {
    var m = findMsg(id); if (!m || !m.mine) return;
    var hasPhoto = !!m.photo_path;
    showConfirm({
      title: hasPhoto ? '이 메시지와 사진을 삭제할까요?' : '이 메시지를 삭제할까요?',
      text: hasPhoto ? '올린 사진 파일도 저장 공간에서 완전히 지워져요. 되돌릴 수 없어요.' : '삭제한 메시지는 “삭제된 메시지예요”로 표시돼요.',
      okText: '삭제',
      onOk: function () { execDeleteMessage(id, hasPhoto); }
    });
  }
  async function execDeleteMessage(id, hasPhoto) {
    try {
      var res = await api('/api/chat', { action: 'delete', token: S.token, id: id });
      if (res.ok) {
        toast(hasPhoto ? '메시지와 사진을 완전히 지웠어요.' : '메시지를 삭제했어요.');
        await refresh(false);
        ensurePhotoUrls();
        if (S.openSettings) refreshPhotoSummary(S.settingsView === 'photos');
      } else if (res.code === 'unauthorized') handleUnauthorized();
      else toast('삭제하지 못했어요.', 'err');
    } catch (e) { toast('삭제하지 못했어요.', 'err'); }
  }
  function confirmDeletePhoto(id) {
    var m = findMsg(id); if (!m) return;
    var onlyPhoto = !((m.body || '').trim().length);
    showConfirm({
      title: '사진을 완전히 삭제할까요?',
      text: onlyPhoto ? '메시지에서 사진이 사라지고 저장 공간에서도 완전히 지워져요. 되돌릴 수 없어요.' : '이 메시지의 사진만 지워요. 글은 그대로 남아요.',
      okText: '삭제',
      onOk: function () { execDeletePhoto(id); }
    });
  }
  async function execDeletePhoto(id) {
    try {
      var res = await api('/api/chat', { action: 'delete_photo', token: S.token, id: id });
      if (res.ok) {
        toast('사진을 완전히 지웠어요.');
        if (S.lightbox && sameId(S.lightbox.id, id)) closeLightbox();
        await refresh(false);
        ensurePhotoUrls();
        if (S.openSettings) refreshPhotoSummary(S.settingsView === 'photos');
      } else if (res.code === 'unauthorized') handleUnauthorized();
      else if (res.code === 'forbidden') toast('이 사진은 지울 수 없어요.', 'err');
      else if (res.code === 'no_photo') { toast('이미 지워진 사진이에요.'); await refresh(false); if (S.openSettings) refreshPhotoSummary(S.settingsView === 'photos'); }
      else toast('사진을 지우지 못했어요.', 'err');
    } catch (e) { toast('사진을 지우지 못했어요.', 'err'); }
  }

  /* ───────────── 메시지 클릭 · 길게 누르기 ───────────── */
  function handleListClick(ev) {
    if (S.longPress.fired) { S.longPress.fired = false; ev.preventDefault(); ev.stopPropagation(); return; }
    if (ev.target.closest('a')) return;
    var actEl = ev.target.closest('[data-act]');
    if (!actEl) { closeMenu(); return; }
    var act = actEl.getAttribute('data-act');
    var id = actEl.getAttribute('data-id');
    if (act === 'menu') {
      ev.stopPropagation();
      if (S.menuId != null && sameId(S.menuId, id)) closeMenu();
      else openMenu(id, actEl);
      return;
    }
    if (act === 'quote') { scrollToMessage(actEl.getAttribute('data-reply')); return; }
    if (act === 'photo') { openLightbox(id, actEl); return; }
    if (act === 'tapmenu') { openMenu(id, actEl.closest('.msg')); return; }
    if (act === 'chip') { doReact(id, actEl.getAttribute('data-emoji')); return; }
  }
  function onListPointerDown(ev) {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    var msgEl = ev.target.closest('.msg');
    if (!msgEl) return;
    // 묶음 격자에서는 누른 사진 한 장의 메시지 메뉴를 연다
    var tile = ev.target.closest('[data-act="photo"]');
    var id = tile ? tile.getAttribute('data-id') : msgEl.getAttribute('data-id');
    var m = findMsg(id);
    if (!m || m.deleted || m.pending) return;
    S.longPress.fired = false;
    S.longPress.x = ev.clientX; S.longPress.y = ev.clientY;
    clearTimeout(S.longPress.timer);
    S.longPress.timer = setTimeout(function () {
      S.longPress.fired = true;
      openMenu(id, tile || msgEl.querySelector('.more') || msgEl.querySelector('.bubble'));
    }, 500);
  }
  function onListPointerUp() { clearTimeout(S.longPress.timer); }
  function onListPointerMove(ev) {
    if (!S.longPress.timer) return;
    if (Math.abs(ev.clientX - S.longPress.x) > 9 || Math.abs(ev.clientY - S.longPress.y) > 9) {
      clearTimeout(S.longPress.timer);
    }
  }

  /* ───────────── 사진 크게 보기 (묶음 넘기기 · 확대/축소) ───────────── */
  function photoIdsFromEl(el, id) {
    try {
      var msgEl = el && el.closest ? el.closest('.msg') : null;
      var g = msgEl ? msgEl.getAttribute('data-group') : '';
      if (g) {
        var arr = g.split(',').filter(Boolean);
        arr = arr.filter(function (x) {
          var mm = findMsg(x);
          return mm && !mm.deleted && (mm.photo_path || mm.previewUrl);
        });
        if (arr.length) return arr;
      }
    } catch (e) {}
    return [String(id)];
  }
  function openLightbox(id, el) {
    var group = photoIdsFromEl(el, id);
    var idx = 0;
    for (var i = 0; i < group.length; i++) { if (sameId(group[i], id)) { idx = i; break; } }
    showLightboxAt(group, idx);
  }
  function showLightboxAt(group, idx) {
    if (!group || !group.length) { closeLightbox(); return; }
    idx = Math.max(0, Math.min(group.length - 1, idx));
    var id = group[idx];
    var m = findMsg(id);
    if (!m || m.deleted) {
      var rest = group.filter(function (x) { return !sameId(x, id); });
      if (!rest.length) { closeLightbox(); return; }
      showLightboxAt(rest, Math.min(idx, rest.length - 1));
      return;
    }
    var path = m.photo_path;
    var url = m.previewUrl || photoSrc(path);
    if (!url) {
      ensurePhotoUrls(true);
      if (S.urls[path] && !S.blobPending[path] && !S.blobUrls[path] && S.blobFail[path] === 'cors') url = S.urls[path].url;
      if (!url) {
        // blob 준비를 잠깐 기다렸다가 다시 열어요
        var tries = (S.lbTries || 0) + 1;
        S.lbTries = tries;
        if (tries <= 12) { setTimeout(function () { if (S.lbTries === tries && S.view === 'chat') showLightboxAt(group, idx); }, 160); }
        return;
      }
    }
    S.lbTries = 0;
    lbZoomReset();
    S.lightbox = { id: String(m.pending ? m.tmpId : m.id), path: path, group: group.slice(), index: idx };
    var img = $('#lbImg'); img.src = url; img.alt = (m.display_name || '가족') + '의 사진';
    var cap = $('#lbCap');
    cap.innerHTML = (m.body ? bodyHTML(m.body, '') + linkCardsHTML(m.body) : '') +
      '<span class="lbc-date">' + esc(m.display_name || '') + ' · ' + esc(fmtDateShortTime(m.created_at)) + (group.length > 1 ? ' · ' + (idx + 1) + '/' + group.length : '') + '</span>';
    updateLbNav();
    closeMenu();
    var dlg = $('#lightboxDlg');
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
  }
  function updateLbNav() {
    var lb = S.lightbox;
    var prev = $('#lbPrev'), next = $('#lbNext'), cnt = $('#lbCount');
    var n = (lb && lb.group) ? lb.group.length : 1;
    var multi = n > 1;
    if (prev) { prev.hidden = !multi; prev.disabled = !multi || lb.index <= 0; }
    if (next) { next.hidden = !multi; next.disabled = !multi || lb.index >= n - 1; }
    if (cnt) { cnt.hidden = !multi; cnt.textContent = multi && lb ? (lb.index + 1) + ' / ' + n : ''; }
  }
  function stepLightbox(delta) {
    var lb = S.lightbox;
    if (!lb || !lb.group || lb.group.length < 2) return;
    var ni = lb.index + delta;
    if (ni < 0 || ni >= lb.group.length) return;
    showLightboxAt(lb.group, ni);
  }
  function syncLightbox() {
    var lb = S.lightbox; if (!lb) return;
    var g = (lb.group && lb.group.length) ? lb.group : [lb.id];
    var valid = g.filter(function (x) {
      var mm = findMsg(x);
      return mm && !mm.deleted && (mm.photo_path || mm.previewUrl);
    });
    if (!valid.length) { closeLightbox(); return; }
    if (valid.length !== g.length) {
      var nidx = -1;
      for (var i = 0; i < valid.length; i++) { if (sameId(valid[i], lb.id)) { nidx = i; break; } }
      if (nidx < 0) nidx = Math.min(lb.index, valid.length - 1);
      showLightboxAt(valid, Math.max(0, nidx));
    }
  }
  function closeLightbox() {
    S.lightbox = null;
    var dlg = $('#lightboxDlg');
    if (dlg && dlg.open) { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
    var img = $('#lbImg'); if (img) img.removeAttribute('src');
    lbZoomReset();
    if (S.reopenPhotos) {
      S.reopenPhotos = false;
      openSettings('photos');
    }
  }

  /* 라이트박스 확대·축소: 핀치 1~4x · 더블탭/더블클릭 1x↔2.5x · 확대 상태 드래그(팬) · −/100%/+
     사진을 넘기거나 닫으면 항상 1x 로 되돌린다. */
  var LZ = {
    scale: 1, x: 0, y: 0, min: 1, max: 4, dblScale: 2.5,
    pointers: {}, pinch: null, pan: null, moved: false, suppressClick: false,
    tapStart: 0, lastTapAt: 0, lastTapX: 0, lastTapY: 0, touchHandledTapAt: 0
  };
  function lbClamp() {
    var img = $('#lbImg'); if (!img) return;
    var w = img.offsetWidth || 0, h = img.offsetHeight || 0;
    if (LZ.scale <= 1.001) { LZ.scale = 1; LZ.x = 0; LZ.y = 0; return; }
    var maxX = Math.max(0, (w * LZ.scale - w) / 2);
    var maxY = Math.max(0, (h * LZ.scale - h) / 2);
    LZ.x = Math.max(-maxX, Math.min(maxX, LZ.x));
    LZ.y = Math.max(-maxY, Math.min(maxY, LZ.y));
  }
  function lbApplyZoom(animate) {
    var img = $('#lbImg'); if (!img) return;
    lbClamp();
    img.style.transition = animate ? 'transform 0.18s ease' : 'none';
    img.style.transform = 'translate(' + (Math.round(LZ.x * 100) / 100) + 'px,' + (Math.round(LZ.y * 100) / 100) + 'px) scale(' + (Math.round(LZ.scale * 1000) / 1000) + ')';
    try { img.setAttribute('data-zoom', String(Math.round(LZ.scale * 100) / 100)); } catch (e) {}
    var pct = $('#lbZoomPct'); if (pct) pct.textContent = Math.round(LZ.scale * 100) + '%';
    var zin = $('#lbZoomIn'), zout = $('#lbZoomOut');
    if (zin) zin.disabled = LZ.scale >= LZ.max - 0.001;
    if (zout) zout.disabled = LZ.scale <= 1.001;
  }
  function lbZoomReset() {
    LZ.scale = 1; LZ.x = 0; LZ.y = 0; LZ.pinch = null; LZ.pan = null; LZ.pointers = {}; LZ.moved = false; LZ.tapStart = 0;
    var img = $('#lbImg'); if (img) img.style.transition = 'none';
    lbApplyZoom(false);
  }
  function lbZoomAt(scale, clientX, clientY, animate) {
    var img = $('#lbImg'); if (!img) return;
    var s0 = LZ.scale;
    var ns = Math.max(LZ.min, Math.min(LZ.max, Math.round(scale * 100) / 100));
    if (clientX != null && clientY != null) {
      var r = img.getBoundingClientRect();
      var baseCenterX = (r.left + r.width / 2) - LZ.x;
      var baseCenterY = (r.top + r.height / 2) - LZ.y;
      var ox = clientX - baseCenterX, oy = clientY - baseCenterY;
      LZ.x = ox - (ox - LZ.x) * (ns / s0);
      LZ.y = oy - (oy - LZ.y) * (ns / s0);
    } else {
      LZ.x = LZ.x * (ns / s0); LZ.y = LZ.y * (ns / s0);
    }
    LZ.scale = ns;
    if (ns <= 1.001) { LZ.scale = 1; LZ.x = 0; LZ.y = 0; }
    lbApplyZoom(!!animate);
  }
  function lbToggleZoom(clientX, clientY) {
    if (LZ.scale > 1.01) {
      LZ.scale = 1; LZ.x = 0; LZ.y = 0;
      lbApplyZoom(true);
    } else {
      lbZoomAt(LZ.dblScale, clientX, clientY, true);
    }
  }
  function lbZoomStep(delta) {
    lbZoomAt(LZ.scale + delta, null, null, true);
  }
  function lbMidPair(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function lbDistPair(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function bindLightboxZoom() {
    var lb = $('#lightboxDlg'), img = $('#lbImg');
    if (!lb || !img) return;
    function isCtl(t) { return !!(t && t.closest && t.closest('button')); }
    lb.addEventListener('pointerdown', function (ev) {
      if (!S.lightbox || isCtl(ev.target)) return;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      LZ.pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      try { if (img.setPointerCapture) img.setPointerCapture(ev.pointerId); } catch (e) {}
      var ids = Object.keys(LZ.pointers);
      LZ.moved = false; LZ.suppressClick = false;
      if (ids.length === 2) {
        var a = LZ.pointers[ids[0]], b = LZ.pointers[ids[1]];
        var mid = lbMidPair(a, b);
        LZ.pinch = { dist: Math.max(1, lbDistPair(a, b)), scale: LZ.scale, x: LZ.x, y: LZ.y, mx: mid.x, my: mid.y };
        LZ.pan = null; LZ.tapStart = 0;
      } else if (ids.length === 1) {
        LZ.tapStart = Date.now();
        LZ.pan = { x: ev.clientX, y: ev.clientY, sx: LZ.x, sy: LZ.y, moved: false };
      }
    });
    lb.addEventListener('pointermove', function (ev) {
      var p = LZ.pointers[ev.pointerId];
      if (!p) return;
      p.x = ev.clientX; p.y = ev.clientY;
      var ids = Object.keys(LZ.pointers);
      if (LZ.pinch && ids.length >= 2) {
        if (ev.cancelable) ev.preventDefault();
        var a = LZ.pointers[ids[0]], b = LZ.pointers[ids[1]];
        var d = Math.max(1, lbDistPair(a, b));
        var mid = lbMidPair(a, b);
        var ns = Math.max(LZ.min, Math.min(LZ.max, LZ.pinch.scale * (d / LZ.pinch.dist)));
        LZ.scale = ns;
        LZ.x = LZ.pinch.x + (mid.x - LZ.pinch.mx);
        LZ.y = LZ.pinch.y + (mid.y - LZ.pinch.my);
        if (ns <= 1.001) { LZ.scale = 1; LZ.x = 0; LZ.y = 0; }
        LZ.moved = true; LZ.suppressClick = true;
        lbApplyZoom(false);
      } else if (LZ.pan && ids.length === 1) {
        var dx = ev.clientX - LZ.pan.x, dy = ev.clientY - LZ.pan.y;
        if (!LZ.pan.moved && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) LZ.pan.moved = true;
        if (LZ.pan.moved && LZ.scale > 1.001) {
          if (ev.cancelable) ev.preventDefault();
          LZ.x = LZ.pan.sx + dx; LZ.y = LZ.pan.sy + dy;
          LZ.moved = true; LZ.suppressClick = true;
          lbApplyZoom(false);
        }
      }
    });
    function endPointer(ev) {
      if (!LZ.pointers[ev.pointerId]) return;
      var wasSingle = Object.keys(LZ.pointers).length === 1;
      delete LZ.pointers[ev.pointerId];
      var ids = Object.keys(LZ.pointers);
      if (LZ.pinch && ids.length < 2) LZ.pinch = null;
      if (ids.length === 1) {
        var rest = LZ.pointers[ids[0]];
        LZ.pan = { x: rest.x, y: rest.y, sx: LZ.x, sy: LZ.y, moved: true };
        return;
      }
      if (ids.length === 0) {
        var wasPan = !!(LZ.pan && LZ.pan.moved);
        LZ.pan = null;
        // 터치 더블 탭 → 확대/복귀 (마우스는 dblclick 이벤트로 처리)
        if (wasSingle && ev.pointerType !== 'mouse' && !LZ.moved && LZ.tapStart && (Date.now() - LZ.tapStart) < 350) {
          var now = Date.now();
          if (now - LZ.lastTapAt < 320 && Math.abs(ev.clientX - LZ.lastTapX) < 30 && Math.abs(ev.clientY - LZ.lastTapY) < 30) {
            LZ.lastTapAt = 0; LZ.touchHandledTapAt = now;
            lbToggleZoom(ev.clientX, ev.clientY);
          } else {
            LZ.lastTapAt = now; LZ.lastTapX = ev.clientX; LZ.lastTapY = ev.clientY;
          }
        }
        LZ.tapStart = 0;
        if (wasPan || LZ.moved) setTimeout(function () { LZ.suppressClick = false; }, 80);
      }
    }
    lb.addEventListener('pointerup', endPointer);
    lb.addEventListener('pointercancel', endPointer);
    img.addEventListener('dblclick', function (ev) {
      ev.preventDefault();
      if (LZ.touchHandledTapAt && Date.now() - LZ.touchHandledTapAt < 450) return;
      lbToggleZoom(ev.clientX, ev.clientY);
    });
    // iOS Safari: 확대 상태·두 손가락일 때 브라우저 기본 핀치·스크롤 막기
    lb.addEventListener('touchmove', function (ev) {
      if (!S.lightbox) return;
      if (ev.touches && ev.touches.length > 1) { if (ev.cancelable) ev.preventDefault(); return; }
      if (LZ.scale > 1.001 && ev.cancelable) ev.preventDefault();
    }, { passive: false });
    var zin = $('#lbZoomIn'), zout = $('#lbZoomOut');
    if (zin) zin.addEventListener('click', function () { lbZoomStep(1); });
    if (zout) zout.addEventListener('click', function () { lbZoomStep(-1); });
    var pbtn = $('#lbPrev'), nbtn = $('#lbNext');
    if (pbtn) pbtn.addEventListener('click', function () { stepLightbox(-1); });
    if (nbtn) nbtn.addEventListener('click', function () { stepLightbox(1); });
    lb.addEventListener('wheel', function (ev) {
      if (!S.lightbox || !ev.ctrlKey) return; // 트랙패드 핀치(ctrl+wheel)
      if (ev.cancelable) ev.preventDefault();
      lbZoomAt(LZ.scale + (ev.deltaY < 0 ? 0.25 : -0.25), ev.clientX, ev.clientY, false);
    }, { passive: false });
  }

  /* ───────────── 사진 고르기 · 압축 · 보내기 ───────────── */
  function loadImageFile(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { resolve({ img: img, url: url }); };
      img.onerror = function () { try { URL.revokeObjectURL(url); } catch (e) {} reject(new Error('decode')); };
      img.src = url;
    });
  }
  function canvasToBlob(cv, type, q) {
    return new Promise(function (resolve, reject) {
      cv.toBlob(function (b) { if (b) resolve(b); else reject(new Error('encode')); }, type, q);
    });
  }
  async function compressPhoto(file) {
    var loaded = await loadImageFile(file);
    var img = loaded.img;
    var w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    if (!w0 || !h0) throw new Error('decode');
    var maxDim = 1280;
    var scale = Math.min(1, maxDim / Math.max(w0, h0));
    var w = Math.max(1, Math.round(w0 * scale)), h = Math.max(1, Math.round(h0 * scale));
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    try { URL.revokeObjectURL(loaded.url); } catch (e) {}
    var q = 0.84;
    var blob = await canvasToBlob(cv, 'image/jpeg', q);
    while (blob.size > 900 * 1024 && q > 0.4) {
      q -= 0.12;
      blob = await canvasToBlob(cv, 'image/jpeg', q);
    }
    if (blob.size > 5 * 1024 * 1024) throw new Error('too_large');
    return { blob: blob, w: w, h: h, url: URL.createObjectURL(blob), mime: 'image/jpeg' };
  }
  async function handleFile(ev) {
    var files = Array.prototype.slice.call((ev.target && ev.target.files) || []);
    ev.target.value = '';
    if (!files.length) return;
    if (S.compressing) { toast('사진을 준비하고 있어요. 잠시만 기다려 주세요.'); return; }
    var imgs = [], skipped = 0;
    files.forEach(function (f) {
      if (f && f.type && !/^image\//.test(f.type)) { skipped++; return; }
      imgs.push(f);
    });
    if (skipped) toast('사진 파일만 보낼 수 있어요.', 'err');
    if (!imgs.length) return;
    var room = MAX_DRAFT_PHOTOS - S.draftPhotos.length;
    if (room <= 0) { toast('사진은 한 번에 최대 ' + MAX_DRAFT_PHOTOS + '장까지 보낼 수 있어요.'); return; }
    var take = imgs.slice(0, room);
    if (imgs.length > room) toast('사진은 한 번에 최대 ' + MAX_DRAFT_PHOTOS + '장까지 보낼 수 있어요. 앞 ' + room + '장만 담았어요.');
    S.compressing = true;
    S.compressProgress = { done: 0, total: take.length };
    renderDraftPhoto(); updateSendBtn();
    var failed = 0, tooLarge = 0;
    for (var i = 0; i < take.length; i++) {
      try {
        var out = await compressPhoto(take[i]);
        if (S.draftPhotos.length >= MAX_DRAFT_PHOTOS) { try { URL.revokeObjectURL(out.url); } catch (e) {} break; }
        S.draftPhotos.push(out);
      } catch (e) {
        if (e && e.message === 'too_large') tooLarge++; else failed++;
      }
      S.compressProgress = { done: i + 1, total: take.length };
      renderDraftPhoto(); updateSendBtn();
    }
    S.compressing = false;
    S.compressProgress = null;
    renderDraftPhoto(); updateSendBtn();
    if (tooLarge) toast('사진이 너무 커요. 더 작은 사진으로 보내 주세요.', 'err');
    if (failed) {
      toast(failed === 1 ? '이 사진은 불러올 수 없어요. 다른 사진으로 다시 시도해 주세요.' : failed + '장은 불러올 수 없어요. 다른 사진으로 다시 시도해 주세요.', 'err');
    }
  }
  function renderDraftPhoto() {
    var box = $('#draftPhoto'); if (!box) return;
    var distBefore = distFromBottom();
    var list = S.draftPhotos, prog = S.compressProgress;
    if (!list.length && !prog) { box.innerHTML = ''; if (distBefore < 240) scrollBottom(); return; }
    if (list.length === 1 && !prog) {
      var d = list[0];
      box.innerHTML = '<div class="draft-photo"><img src="' + esc(d.url) + '" alt="보낼 사진"><span>사진 1장 준비됐어요 · ' + esc(fmtBytes(d.blob.size)) + '</span>' +
        '<button type="button" class="draft-x" id="draftX" aria-label="사진 빼기">✕</button></div>';
    } else if (!list.length) {
      box.innerHTML = '<div class="draft-photos"><div class="dp-head"><span class="dp-count">사진 준비 중… (' + prog.done + '/' + prog.total + ')</span></div></div>';
    } else {
      var totalBytes = list.reduce(function (s, x) { return s + ((x.blob && x.blob.size) || 0); }, 0);
      var pendingCount = prog ? Math.max(0, prog.total - prog.done) : 0;
      var count = list.length + pendingCount;
      var items = list.map(function (d, i) {
        return '<div class="dp-item"><img src="' + esc(d.url) + '" alt="보낼 사진 ' + (i + 1) + '">' +
          '<button type="button" class="dp-x" data-didx="' + i + '" aria-label="' + (i + 1) + '번째 사진 빼기" title="사진 빼기">✕</button></div>';
      }).join('');
      if (pendingCount > 0) items += '<div class="dp-compressing">사진 준비 중… (' + prog.done + '/' + prog.total + ')</div>';
      box.innerHTML = '<div class="draft-photos"><div class="dp-head"><span class="dp-count">' + count + '장 선택됨</span><span class="dp-total">약 ' + esc(fmtBytes(totalBytes)) + '</span></div>' +
        '<div class="dp-strip">' + items + '</div></div>';
    }
    if (distBefore < 240) scrollBottom();
  }
  function clearDraftPhoto() {
    S.draftPhotos.forEach(function (d) { try { URL.revokeObjectURL(d.url); } catch (e) {} });
    S.draftPhotos = [];
    renderDraftPhoto(); updateSendBtn();
  }
  function removeDraftPhotoAt(idx) {
    var i = Number(idx);
    if (!(i >= 0 && i < S.draftPhotos.length)) return;
    var d = S.draftPhotos.splice(i, 1)[0];
    if (d) { try { URL.revokeObjectURL(d.url); } catch (e) {} }
    renderDraftPhoto(); updateSendBtn();
  }
  function autoGrow() {
    var ta = $('#msgInput'); if (!ta) return;
    var distBefore = distFromBottom();
    ta.style.height = 'auto';
    ta.style.height = Math.min(118, Math.max(42, ta.scrollHeight)) + 'px';
    /* 여러 줄로 입력창이 커져 메시지 영역이 줄어도 바닥 근처면 맨 아래 유지 */
    if (distBefore < 240) scrollBottom();
  }
  function updateSendBtn() {
    var ta = $('#msgInput'), btn = $('#sendBtn'); if (!btn || !ta) return;
    var hasText = !!(ta.value || '').trim();
    var hasPhoto = S.draftPhotos.length > 0;
    btn.disabled = S.sending || !(hasText || hasPhoto);
    var row = $('#pasteRow');
    if (row) row.hidden = !!(hasText || hasPhoto || S.sending);
  }
  async function sendCurrent() {
    if (S.sending) return;
    var ta = $('#msgInput'); if (!ta) return;
    var text = (ta.value || '').trim();
    var list = S.draftPhotos.slice();
    var n = list.length;
    if (!text && !n) return;
    var wasFocused = document.activeElement === ta;
    var reply = S.replyTo;
    S.sending = true;
    ta.value = ''; autoGrow();
    S.draftPhotos = []; renderDraftPhoto();
    S.replyTo = null; renderReplyBar(); updateSendBtn();

    var nowIso = new Date().toISOString();
    var baseTmp = Date.now();
    var pendings = [];
    if (n === 0) {
      pendings.push({
        tmpId: 't' + baseTmp + Math.floor(Math.random() * 1000),
        pending: true, photoUploading: false,
        mine: true, role: S.me.role, display_name: S.me.display_name, avatar_color: S.me.avatar_color,
        body: text, deleted: false, reactions: {}, created_at: nowIso,
        photo_path: null, previewUrl: null, photo_w: null, photo_h: null,
        reply_to_id: reply ? reply.id : null,
        reply_sender_name: reply ? reply.display_name : null,
        reply_body: reply ? reply.body : '',
        reply_has_photo: reply ? !!reply.photo_path : false,
        reply_deleted: false
      });
    } else {
      list.forEach(function (dp, i) {
        var firstHasReply = (i === 0 && reply);
        pendings.push({
          tmpId: 't' + baseTmp + 'x' + i + Math.floor(Math.random() * 1000),
          pending: true, photoUploading: true,
          photoProgress: i + 1, photoTotal: n,
          mine: true, role: S.me.role, display_name: S.me.display_name, avatar_color: S.me.avatar_color,
          body: i === 0 ? text : '', deleted: false, reactions: {}, created_at: nowIso,
          photo_path: null, previewUrl: dp.url, photo_w: dp.w, photo_h: dp.h,
          reply_to_id: firstHasReply ? reply.id : null,
          reply_sender_name: firstHasReply ? reply.display_name : null,
          reply_body: firstHasReply ? reply.body : '',
          reply_has_photo: firstHasReply ? !!reply.photo_path : false,
          reply_deleted: false,
          _blob: dp.blob, _mime: dp.mime || 'image/jpeg'
        });
      });
    }
    pendings.forEach(function (p) { S.pending.push(p); });
    S.needScrollBottom = true;
    renderList();

    try {
      if (n === 0) {
        // 글만 보내기 (기존과 동일)
        var tmp0 = pendings[0];
        try {
          var res0 = await api('/api/chat', { action: 'send', token: S.token, body: text, photo_path: null, photo_w: null, photo_h: null, reply_to_id: reply ? reply.id : null });
          if (!res0.ok) throw apiError(res0.code);
          S.pending = S.pending.filter(function (x) { return x.tmpId !== tmp0.tmpId; });
          if (res0.message && !S.messages.some(function (m) { return sameId(m.id, res0.message.id); })) S.messages.push(res0.message);
          S.needScrollBottom = true;
          renderList();
          await refresh(false);
        } catch (err) {
          S.pending = S.pending.filter(function (x) { return x.tmpId !== tmp0.tmpId; });
          if (reply && !S.replyTo) { S.replyTo = reply; renderReplyBar(); }
          S.needScrollBottom = isNearBottom();
          renderList();
          if (err && err.code === 'unauthorized') { handleUnauthorized(); return; }
          toast(err && err.code === 'too_long' ? '메시지가 너무 길어요. 조금 나눠서 보내 주세요.' : '메시지를 보내지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
          if (ta && !ta.value) { ta.value = text; autoGrow(); updateSendBtn(); }
        }
        return;
      }

      // 사진 여러 장: 한 번에 1장씩 순서대로 업로드 → 메시지 전송 (캡션·답장은 첫 장에만)
      var failed = 0, failFirst = false;
      for (var i = 0; i < n; i++) {
        var tmp = pendings[i];
        var dp = list[i];
        var mime = dp.mime || 'image/jpeg';
        try {
          var slot = await api('/api/chat', { action: 'photo_upload_url', token: S.token, size: dp.blob.size, mime: mime });
          if (!slot || !slot.ok) throw apiError(slot && slot.code);
          var put = await fetch(slot.upload_url, { method: 'PUT', headers: { 'Content-Type': mime }, body: dp.blob });
          if (!put.ok) throw apiError('put_failed');
          var sendBody = i === 0 ? text : '';
          var sendReplyId = (i === 0 && reply) ? reply.id : null;
          var res = await api('/api/chat', { action: 'send', token: S.token, body: sendBody, photo_path: slot.path, photo_w: dp.w, photo_h: dp.h, reply_to_id: sendReplyId });
          if (!res || !res.ok) throw apiError(res && res.code);
          S.pending = S.pending.filter(function (x) { return x.tmpId !== tmp.tmpId; });
          if (res.message && !S.messages.some(function (m) { return sameId(m.id, res.message.id); })) S.messages.push(res.message);
          S.needScrollBottom = true;
          renderList();
          try { URL.revokeObjectURL(dp.url); } catch (e) {}
        } catch (err) {
          failed++;
          if (i === 0) failFirst = true;
          S.pending = S.pending.filter(function (x) { return x.tmpId !== tmp.tmpId; });
          try { URL.revokeObjectURL(dp.url); } catch (e) {}
          S.needScrollBottom = isNearBottom();
          renderList();
          if (err && err.code === 'unauthorized') {
            S.pending = S.pending.filter(function (x) { return !pendings.some(function (p) { return p.tmpId === x.tmpId; }); });
            list.forEach(function (d) { try { if (d && d.url) URL.revokeObjectURL(d.url); } catch (e) {} });
            renderList();
            handleUnauthorized();
            return;
          }
          // 한 장 실패해도 나머지 사진은 계속 보낸다
        }
      }
      if (failed > 0) {
        if (failFirst && reply && !S.replyTo) { S.replyTo = reply; renderReplyBar(); }
        if (n === 1) {
          if (!text) toast('사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
          else {
            if (ta && !ta.value) { ta.value = text; autoGrow(); updateSendBtn(); }
            toast('사진을 올리지 못했어요. 글만 먼저 보내 보세요.', 'err');
          }
        } else if (failed === n) {
          if (text) { if (ta && !ta.value) { ta.value = text; autoGrow(); updateSendBtn(); } toast('사진을 보내지 못했어요. 글만 먼저 보내 보세요.', 'err'); }
          else toast('사진을 보내지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
        } else {
          if (failFirst && text && ta && !ta.value) { ta.value = text; autoGrow(); updateSendBtn(); }
          toast('사진 ' + failed + '장을 보내지 못했어요. 나머지는 보냈어요.', 'err');
        }
      }
      await refresh(false);
      ensurePhotoUrls();
    } finally {
      S.sending = false;
      updateSendBtn();
      /* 전송 중에도 포커스를 유지해 모바일에서 바로 이어서 칠 수 있게 */
      if (wasFocused && ta && document.activeElement !== ta) {
        try { ta.focus({ preventScroll: true }); } catch (e) { try { ta.focus(); } catch (e2) {} }
      }
    }
  }

  /* ───────────── 확인 창 ───────────── */
  function showConfirm(opts) {
    S.confirmCb = opts.onOk || null;
    $('#cfTitle').textContent = opts.title || '';
    $('#cfText').textContent = opts.text || '';
    $('#cfOk').textContent = opts.okText || '삭제';
    var d = $('#confirmDlg');
    if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } }
  }
  function closeConfirm() {
    var d = $('#confirmDlg');
    if (d && d.open) { try { d.close(); } catch (e) { d.removeAttribute('open'); } }
    S.confirmCb = null;
  }

  /* ───────────── 설정 시트 ───────────── */
  function openSettings(view) {
    S.openSettings = true;
    S.settingsView = view || 'main';
    closeMenu();
    renderSheet();
    paintAvatars();
    var dlg = $('#sheet');
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    refreshPhotoSummary(S.settingsView === 'photos');
    ensurePhotoUrls();
    if (S.settingsView === 'main') refreshPushState();
  }
  function closeSettings() {
    var dlg = $('#sheet');
    if (dlg && dlg.open) { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
    S.openSettings = false;
    S.settingsView = 'main';
  }
  function pushSectionHTML() {
    var st = pushState();
    var hint = pushGuidance();
    var dis = S.pushBusy ? ' disabled' : '';
    var head = '';
    if (st === 'on') {
      head = '<div class="push-head"><span class="push-ico on">' + SVG_BELL + '</span>' +
        '<div class="push-main"><span class="push-title">새 메시지 알림</span>' +
        '<span class="push-sub">' + esc(hint) + '</span></div>' +
        '<button class="push-off-btn" type="button" data-shact="push-off"' + dis + '>켜짐 · 끄기</button></div>' +
        '<div class="push-actions"><button class="push-test-btn" type="button" data-shact="push-test"' + dis + '>테스트 알림 보내기</button></div>';
    } else if (st === 'off') {
      head = '<div class="push-head"><span class="push-ico">' + SVG_BELL + '</span>' +
        '<div class="push-main"><span class="push-title">새 메시지 알림</span>' +
        '<span class="push-sub">' + esc(hint) + '</span></div>' +
        '<button class="push-on-btn" type="button" data-shact="push-on"' + dis + '>알림 켜기</button></div>';
    } else {
      head = '<div class="push-head"><span class="push-ico">' + SVG_BELL + '</span>' +
        '<div class="push-main"><span class="push-title">새 메시지 알림</span>' +
        '<span class="push-sub">' + esc(hint) + '</span></div></div>';
    }
    return '<div class="sec push-sec"><p class="sec-title">알림</p>' +
      '<div class="box push-box" data-push-state="' + esc(st) + '">' + head + '</div></div>';
  }
  function settingsHTML() {
    var me = S.me;
    var roles = currentRoles();
    var famRows = roles.map(function (r) {
      var mem = memberByRole(r.role);
      var isMe = mem && sameId(mem.id, me.id);
      var displayName = mem && mem.display_name ? mem.display_name : r.display_name;
      var init = initialOfMember(r.role, displayName);
      var av = mem
        ? avatarHTML(mem.avatar_path || '', mem.avatar_color || r.avatar_color, init)
        : '<div class="avatar ghost">' + esc(initialOf(r.role)) + '</div>';
      var sub = mem ? '@' + esc(mem.username) : '아직 가입 전';
      return '<div class="fam-row">' + av +
        '<div class="fam-info"><div class="fam-name">' + esc(displayName) + (isMe ? '<span class="me-tag">나</span>' : '') + '</div>' +
        '<div class="fam-sub">' + sub + '</div></div>' +
        (mem ? '' : '<span class="fam-state">빈자리</span>') + '</div>';
    }).join('');
    var total = S.photoTotal || { count: 0, bytes: 0 };
    var theme = S.theme || 'system';
    var curBg = String(S.bg || '').toLowerCase();
    var swatches = BG_PRESETS.map(function (b) {
      var on = curBg ? curBg === b.color : b.color === '#eef7f3';
      return '<button type="button" class="bg-swatch' + (on ? ' on' : '') + '" data-shact="bg-preset" data-color="' + b.color + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(b.name) + '">' +
        '<span class="sw-dot" style="background:' + b.color + '"></span><span class="sw-name">' + esc(b.name) + '</span></button>';
    }).join('');
    var myInit = initialOfMember(me.role, me.display_name);
    var pin = S.pinned;
    var noticeSec = '<div class="sec"><p class="sec-title">공지</p><div class="box notice-box">' +
        '<div class="notice-sum' + (pin ? '' : ' empty') + '" id="noticeSummary">' + esc(pin ? pinText(pin) : '지금은 공지가 없어요.') + '</div>' +
        '<div class="notice-row">' +
          '<button class="mini-btn primary" type="button" data-shact="notice-edit" id="noticeEditBtn">' + (pin ? '공지 수정' : '공지 쓰기') + '</button>' +
          (pin ? '<button class="mini-btn" type="button" data-shact="notice-clear" id="noticeClearBtn">공지 해제</button>' : '') +
        '</div>' +
        '<p class="hint">상단 배너에 보이는 공지예요. 최대 200자 · 가족 누구나 쓰고 고칠 수 있어요.</p>' +
      '</div></div>';
    var dangerHTML = (me && me.role === 'mom') ? '<div class="sec danger-sec"><p class="sec-title">위험 영역</p><div class="box danger-box">' +
        '<button class="danger-all-btn" type="button" data-shact="delete-all" id="deleteAllBtn">전체 대화 삭제</button>' +
        '<p class="hint">모든 대화와 사진이 저장 공간에서 완전히 지워져요. 되돌릴 수 없어요. 엄마 계정에만 보여요.</p>' +
      '</div></div>' : '';
    return '<div class="sheet-head"><h2>설정</h2>' +
        '<button class="sheet-close" type="button" data-shact="close" aria-label="설정 닫기">' + SVG_CLOSE + '</button></div>' +
      '<div class="sheet-body">' +
        '<div class="sec"><p class="sec-title">내 프로필</p><div class="box prof-box">' +
          '<div class="me-card prof-card">' +
            avatarHTML(me.avatar_path || '', me.avatar_color, myInit, { cls: 'prof-avatar' }) +
            '<div class="mc-main"><div class="mc-name" id="profName">' + esc(me.display_name) + '</div><div class="mc-user">@' + esc(me.username) + '</div></div>' +
            '<div class="prof-photo">' +
              '<input id="avatarInput" type="file" accept="image/*" hidden>' +
              '<button type="button" class="mini-btn primary" data-shact="avatar-pick" id="avatarPickBtn">' + (me.avatar_path ? '사진 바꾸기' : '사진 등록') + '</button>' +
              (me.avatar_path ? '<button type="button" class="mini-btn" data-shact="avatar-remove" id="avatarRemoveBtn">사진 제거</button>' : '') +
            '</div>' +
          '</div>' +
          '<form class="prof-form" id="nameForm" novalidate>' +
            '<div class="field"><label for="nameInput">내 이름</label>' +
              '<div class="inline-row"><input id="nameInput" maxlength="12" autocomplete="off" placeholder="이름 (1~12자)" value="' + esc(me.display_name) + '">' +
              '<button class="btn-save" type="submit" id="nameSaveBtn">저장</button></div>' +
              '<p class="hint">가족 모두에게 이 이름으로 보여요. 1~12자</p>' +
              '<p class="form-msg" id="nameMsg" role="alert"></p>' +
            '</div>' +
          '</form>' +
          '<p class="hint prof-hint">프로필 사진은 정사각형 가운데를 256×256으로 줄여 가족 모두에게 보여 드려요.</p>' +
        '</div></div>' +
        '<div class="sec"><p class="sec-title">우리 가족</p><div class="box">' + famRows + '</div></div>' +
        noticeSec +
        pushSectionHTML() +
        '<div class="sec"><p class="sec-title">단톡방 이름</p><div class="box prof-box">' +
          '<form class="prof-form" id="roomForm" novalidate>' +
            '<div class="field"><label for="roomNameInput">채팅방 이름</label>' +
              '<div class="inline-row"><input id="roomNameInput" maxlength="20" autocomplete="off" placeholder="예: 마음자람 톡" value="' + esc(S.roomName || DEFAULT_ROOM) + '">' +
              '<button class="btn-save" type="submit" id="roomSaveBtn">저장</button></div>' +
              '<p class="hint">1~20자 · 가족 누구나 바꿀 수 있고 모두의 화면에 바로 보여요.</p>' +
              '<p class="form-msg" id="roomMsg" role="alert"></p>' +
            '</div>' +
          '</form>' +
        '</div></div>' +
        '<div class="sec"><p class="sec-title">화면 / 배경색</p><div class="box bg-box">' +
          '<p class="bg-sub">화면 테마</p>' +
          '<div class="theme-seg" role="group" aria-label="화면 테마">' +
            '<button type="button" data-shact="theme" data-v="system" aria-pressed="' + (theme === 'system') + '">기기 설정</button>' +
            '<button type="button" data-shact="theme" data-v="light" aria-pressed="' + (theme === 'light') + '">밝게</button>' +
            '<button type="button" data-shact="theme" data-v="dark" aria-pressed="' + (theme === 'dark') + '">어둡게</button>' +
          '</div>' +
          '<div class="bg-divider"></div>' +
          '<p class="bg-sub">채팅 배경색</p>' +
          '<div class="bg-swatches" role="group" aria-label="채팅 배경색">' + swatches + '</div>' +
          '<div class="bg-custom-row">' +
            '<label class="bg-pick-label" for="bgPicker"><span class="sw-dot" id="bgPickDot" style="background:' + (curBg || '#eef7f3') + '"></span>직접 고르기</label>' +
            '<input id="bgPicker" type="color" value="' + (curBg || '#eef7f3') + '" aria-label="채팅 배경색 직접 고르기">' +
            '<button type="button" class="mini-btn" data-shact="bg-reset" id="bgResetBtn">기본색으로</button>' +
          '</div>' +
          '<p class="hint">지금 배경: <b id="bgCurrent">' + (curBg ? curBg.toUpperCase() : '기본 민트') + '</b> · 어둡게 테마에서는 고른 색을 어두운 톤으로 부드럽게 바꿔 보여 줘요.</p>' +
        '</div></div>' +
        '<div class="sec"><p class="sec-title">사진</p><div class="box">' +
          '<button class="row-btn" type="button" data-shact="goto-photos">' +
            '<span class="rb-ico">' + SVG_PHOTO + '</span>' +
            '<span class="rb-main"><span class="rb-title">사진 관리</span>' +
            '<span class="rb-sub" id="photoSummary">사진 ' + total.count + '장 · 약 ' + esc(fmtMB(total.bytes)) + '</span></span>' +
            '<span class="rb-arrow">' + SVG_CHEV + '</span>' +
          '</button></div></div>' +
        '<div class="sec"><p class="sec-title">비밀번호 변경</p><div class="box">' +
          '<form class="pw-form" id="pwForm" autocomplete="on" novalidate>' +
            '<div class="field"><label for="pwOld">지금 비밀번호</label><input id="pwOld" type="password" autocomplete="current-password" placeholder="지금 쓰는 비밀번호"></div>' +
            '<div class="field"><label for="pwNew">새 비밀번호</label><input id="pwNew" type="password" autocomplete="new-password" placeholder="4자 이상"></div>' +
            '<div class="field"><label for="pwNew2">새 비밀번호 확인</label><input id="pwNew2" type="password" autocomplete="new-password" placeholder="한 번 더 입력"></div>' +
            '<p class="form-msg" id="pwMsg" role="alert"></p>' +
            '<button class="btn-primary" type="submit" id="pwBtn">비밀번호 바꾸기</button>' +
          '</form></div></div>' +
        '<button class="logout-btn" type="button" data-shact="logout">로그아웃</button>' +
        dangerHTML +
      '</div>';
  }
  function photosSheetHTML() {
    var total = S.photoTotal || { count: 0, bytes: 0 };
    var anyOther = S.photos.some(function (p) { return p.can_delete && !p.mine; });
    var hint = '사진을 누르면 크게 볼 수 있어요. 휴지통을 누르면 메시지에서 사라지고 저장 공간에서도 완전히 지워져요.' +
      (S.me && S.me.role === 'mom' && anyOther ? ' 가족이 올린 사진도 엄마는 정리할 수 있어요.' : '');
    var grid;
    if (S.loadingPhotos && !S.photos.length) {
      grid = '<div class="ph-empty">사진을 불러오는 중이에요…</div>';
    } else if (!S.photos.length) {
      grid = '<div class="ph-empty"><div class="pe-icon">' + SVG_PHOTO + '</div>아직 저장된 사진이 없어요.<br>사진을 보내면 여기에 모여요.</div>';
    } else {
      grid = '<div class="ph-grid">' + S.photos.map(function (p) {
        var url = photoSrc(p.photo_path);
        var thumb = url
          ? '<img src="' + esc(url) + '" alt="' + esc(p.display_name + '의 사진') + '" data-shact="ph-open" data-id="' + esc(p.id) + '" loading="lazy">'
          : '<div style="width:100%;height:100%;display:grid;place-items:center;font-size:11px;color:var(--text-3)">불러오는 중…</div>';
        var del = p.can_delete
          ? '<button type="button" class="ph-del" data-shact="ph-del" data-id="' + esc(p.id) + '" aria-label="' + esc(p.display_name + '의 사진 삭제') + '" title="사진 삭제">' + SVG_TRASH_SM + '</button>'
          : '';
        return '<div class="ph-card"><div class="ph-thumb">' + thumb + del + '</div>' +
          '<div class="ph-meta"><b>' + esc(p.display_name) + '</b> · ' + esc(fmtShortDate(p.created_at)) + '<br>' + esc(fmtBytes(p.size || 0)) + '</div></div>';
      }).join('') + '</div>';
    }
    return '<div class="sheet-head">' +
        '<button class="sheet-back" type="button" data-shact="back" aria-label="설정으로 돌아가기">' + SVG_BACK + '</button>' +
        '<h2>사진함</h2>' +
        '<button class="sheet-close" type="button" data-shact="close" aria-label="사진함 닫기">' + SVG_CLOSE + '</button></div>' +
      '<div class="sheet-body">' +
        '<div class="ph-summary"><span class="ps-ico">' + SVG_PHOTO + '</span>' +
          '<div class="ps-main"><div class="ps-count">사진 ' + total.count + '장</div><div class="ps-bytes">약 ' + esc(fmtMB(total.bytes)) + ' 사용 중</div></div></div>' +
        '<p class="ph-hint">' + esc(hint) + '</p>' + grid +
      '</div>';
  }
  function renderSheet() {
    var dlg = $('#sheet'); if (!dlg) return;
    detachToastFrom(dlg);
    if (!S.openSettings) { return; }
    if (S.settingsView === 'photos') dlg.innerHTML = photosSheetHTML();
    else dlg.innerHTML = settingsHTML();
    paintAvatars();
    if (S.settingsView !== 'photos') updateBgControls();
  }
  /* 다른 기기에서 바뀐 이름·방 이름·아바타를 설정 시트에 반영하되, 입력 중인 칸은 건드리지 않는다 */
  function refreshSheetIfIdle() {
    if (!S.openSettings) return;
    var dlg = $('#sheet'); if (!dlg) return;
    var ae = document.activeElement;
    if (ae && dlg.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
    detachToastFrom(dlg);
    renderSheet();
  }
  async function refreshPhotoSummary(rerender) {
    if (!S.token) return;
    S.loadingPhotos = true;
    try {
      var res = await api('/api/chat', { action: 'photos', token: S.token });
      if (res && res.ok) {
        S.photos = res.photos || [];
        S.photoTotal = res.total || { count: 0, bytes: 0 };
      } else if (res && res.code === 'unauthorized') { handleUnauthorized(); return; }
    } catch (e) {}
    S.loadingPhotos = false;
    if (!S.openSettings) return;
    if (S.settingsView === 'photos' && rerender !== false) { detachToastFrom($('#sheet')); renderSheet(); }
    else {
      var el = $('#photoSummary');
      if (el) el.textContent = '사진 ' + S.photoTotal.count + '장 · 약 ' + fmtMB(S.photoTotal.bytes);
    }
    ensurePhotoUrls();
  }
  /* ───────────── 내 이름 · 단톡방 이름 · 프로필 사진 ───────────── */
  async function submitNameForm(ev) {
    ev.preventDefault();
    var inp = $('#nameInput'), msg = $('#nameMsg'); if (!inp) return;
    var name = inp.value.replace(/\s+/g, ' ').trim();
    if (msg) { msg.className = 'form-msg'; msg.textContent = ''; }
    if (!name) { if (msg) msg.textContent = '이름을 입력해 주세요.'; return; }
    if (name.length > 12) { if (msg) msg.textContent = '이름은 1~12자로 정해 주세요.'; return; }
    if (S.me && name === S.me.display_name) { if (msg) { msg.className = 'form-msg ok'; msg.textContent = '지금 이름 그대로예요.'; } return; }
    var btn = $('#nameSaveBtn'); if (btn) btn.disabled = true;
    try {
      var res = await api('/api/chat', { action: 'my_name', token: S.token, name: name });
      if (res && res.ok) {
        if (res.member) S.me = res.member;
        S.hash = '';
        await refresh(false);
        if (S.openSettings && S.settingsView === 'main') { detachToastFrom($('#sheet')); renderSheet(); }
        var m2 = $('#nameMsg'); if (m2) { m2.className = 'form-msg ok'; m2.textContent = '이름을 바꿨어요. 가족 모두에게 새 이름으로 보여요.'; }
        toast('이름을 ' + (S.me ? S.me.display_name : name) + '(으)로 바꿨어요.');
      } else if (res && res.code === 'unauthorized') handleUnauthorized();
      else if (res && res.code === 'bad_name') { if (msg) msg.textContent = '이름은 1~12자로 정해 주세요.'; }
      else { if (msg) msg.textContent = '이름을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.'; }
    } catch (e) { if (msg) msg.textContent = '이름을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.'; }
    finally { var b = $('#nameSaveBtn'); if (b) b.disabled = false; }
  }
  async function submitRoomForm(ev) {
    ev.preventDefault();
    var inp = $('#roomNameInput'), msg = $('#roomMsg'); if (!inp) return;
    var name = inp.value.replace(/\s+/g, ' ').trim();
    if (msg) { msg.className = 'form-msg'; msg.textContent = ''; }
    if (!name) { if (msg) msg.textContent = '단톡방 이름을 입력해 주세요.'; return; }
    if (name.length > 20) { if (msg) msg.textContent = '단톡방 이름은 1~20자로 정해 주세요.'; return; }
    if (name === (S.roomName || DEFAULT_ROOM)) { if (msg) { msg.className = 'form-msg ok'; msg.textContent = '지금 이름 그대로예요.'; } return; }
    var btn = $('#roomSaveBtn'); if (btn) btn.disabled = true;
    try {
      var res = await api('/api/chat', { action: 'room_name', token: S.token, name: name });
      if (res && res.ok) {
        S.roomName = res.room_name || name;
        applyRoomName();
        inp.value = S.roomName;
        var rid = $('#roomTitle'); if (rid) rid.textContent = S.roomName;
        toast('단톡방 이름을 바꿨어요.');
        S.hash = '';
        await refresh(false);
        var rm = $('#roomMsg');
        if (rm) { rm.className = 'form-msg ok'; rm.textContent = '단톡방 이름을 바꿨어요. 가족 모두의 화면에 바로 보여요.'; }
        var rin = $('#roomNameInput'); if (rin) rin.value = S.roomName;
      } else if (res && res.code === 'unauthorized') handleUnauthorized();
      else if (res && res.code === 'bad_name') { if (msg) msg.textContent = '단톡방 이름은 1~20자로 정해 주세요.'; }
      else { if (msg) msg.textContent = '이름을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.'; }
    } catch (e) { if (msg) msg.textContent = '이름을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.'; }
    finally { var b = $('#roomSaveBtn'); if (b) b.disabled = false; }
  }
  function dropPhotoCache(path) {
    if (!path) return;
    try { if (S.blobUrls[path]) URL.revokeObjectURL(S.blobUrls[path]); } catch (e) {}
    delete S.blobUrls[path]; delete S.urls[path]; delete S.blobFail[path]; delete S.blobPending[path]; delete S.urlSkip[path];
  }
  function updateMemberAvatar(memberId, path) {
    for (var i = 0; i < S.members.length; i++) {
      if (sameId(S.members[i].id, memberId)) S.members[i].avatar_path = path || null;
    }
    if (S.me && sameId(S.me.id, memberId)) S.me.avatar_path = path || null;
    // 메시지에 실려 오는 보낸 사람 avatar_path 도 함께 맞춘다
    for (var j = 0; j < S.messages.length; j++) {
      if (sameId(S.messages[j].member_id, memberId) || (S.me && S.me.role === S.messages[j].role)) {
        S.messages[j].avatar_path = path || null;
      }
    }
  }
  /* 프로필 사진: 정사각형 가운데 크롭 → 256×256 JPEG (보통 15~30KB) */
  async function compressAvatar(file) {
    var loaded = await loadImageFile(file);
    var img = loaded.img;
    var w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    if (!w0 || !h0) throw new Error('decode');
    var side = Math.min(w0, h0);
    var sx = Math.max(0, Math.round((w0 - side) / 2)), sy = Math.max(0, Math.round((h0 - side) / 2));
    var out = AVATAR_SIZE;
    var cv = document.createElement('canvas'); cv.width = out; cv.height = out;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, out, out);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, out, out);
    try { URL.revokeObjectURL(loaded.url); } catch (e) {}
    var q = 0.82;
    var blob = await canvasToBlob(cv, 'image/jpeg', q);
    while (blob.size > 45 * 1024 && q > 0.46) { q -= 0.08; blob = await canvasToBlob(cv, 'image/jpeg', q); }
    if (blob.size > AVATAR_MAX_BYTES) throw new Error('too_large');
    return { blob: blob, w: out, h: out, mime: 'image/jpeg' };
  }
  async function handleAvatarFile(ev) {
    var file = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    if (file.type && !/^image\//.test(file.type)) { toast('사진 파일만 올릴 수 있어요.', 'err'); return; }
    if (S.avatarBusy) return;
    S.avatarBusy = true;
    try {
      var out = await compressAvatar(file);
      var slot = await api('/api/chat', { action: 'avatar_upload_url', token: S.token, size: out.blob.size, mime: 'image/jpeg' });
      if (!slot || !slot.ok) throw apiError((slot && slot.code) || 'slot_failed');
      var put = await fetch(slot.upload_url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: out.blob });
      if (!put.ok) throw apiError('put_failed');
      var res = await api('/api/chat', { action: 'avatar_set', token: S.token, path: slot.path });
      if (!res || !res.ok) throw apiError((res && res.code) || 'avatar_failed');
      var oldPath = S.me ? S.me.avatar_path : null;
      if (oldPath && oldPath !== res.avatar_path) dropPhotoCache(oldPath);
      updateMemberAvatar(S.me.id, res.avatar_path);
      S.hash = '';
      await refresh(false);
      renderTop();
      paintAvatars();
      if (S.openSettings && S.settingsView === 'main') { detachToastFrom($('#sheet')); renderSheet(); }
      ensurePhotoUrls();
      toast('프로필 사진을 등록했어요. 가족 모두에게 보여요.');
    } catch (err) {
      if (err && err.code === 'unauthorized') handleUnauthorized();
      else toast(err && err.code === 'too_large' ? '사진이 너무 커요. 더 작은 사진으로 올려 주세요.' : '프로필 사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
    } finally { S.avatarBusy = false; }
  }
  async function removeAvatar() {
    if (S.avatarBusy) return;
    if (!S.me || !S.me.avatar_path) return;
    S.avatarBusy = true;
    try {
      var res = await api('/api/chat', { action: 'avatar_remove', token: S.token });
      if (res && res.ok) {
        var oldPath = S.me.avatar_path;
        dropPhotoCache(oldPath);
        updateMemberAvatar(S.me.id, null);
        S.hash = '';
        await refresh(false);
        renderTop();
        paintAvatars();
        if (S.openSettings && S.settingsView === 'main') { detachToastFrom($('#sheet')); renderSheet(); }
        toast('프로필 사진을 지웠어요.');
      } else if (res && res.code === 'unauthorized') handleUnauthorized();
      else toast('프로필 사진을 지우지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
    } catch (e) { toast('프로필 사진을 지우지 못했어요. 잠시 후 다시 시도해 주세요.', 'err'); }
    finally { S.avatarBusy = false; }
  }
  async function submitPwForm(ev) {
    ev.preventDefault();
    var msg = $('#pwMsg'); if (!msg) return;
    msg.className = 'form-msg'; msg.textContent = '';
    var oldPw = $('#pwOld').value, np = $('#pwNew').value, np2 = $('#pwNew2').value;
    if (!oldPw) { msg.textContent = '지금 비밀번호를 입력해 주세요.'; return; }
    if (np.length < 4) { msg.textContent = '새 비밀번호는 4자 이상으로 정해 주세요.'; return; }
    if (np !== np2) { msg.textContent = '새 비밀번호가 서로 달라요. 같은 비밀번호를 한 번 더 입력해 주세요.'; return; }
    var btn = $('#pwBtn'); btn.disabled = true;
    try {
      var res = await api('/api/auth', { action: 'change_password', token: S.token, oldPassword: oldPw, newPassword: np });
      if (res.ok) {
        $('#pwOld').value = ''; $('#pwNew').value = ''; $('#pwNew2').value = '';
        msg.className = 'form-msg ok'; msg.textContent = '비밀번호를 바꿨어요. 다음부터 새 비밀번호로 들어와요.';
        toast('비밀번호를 바꿨어요.');
      } else if (res.code === 'wrong_password') msg.textContent = '지금 쓰는 비밀번호가 맞지 않아요.';
      else if (res.code === 'bad_password') msg.textContent = '새 비밀번호는 4자 이상으로 정해 주세요.';
      else if (res.code === 'unauthorized') handleUnauthorized();
      else msg.textContent = '비밀번호를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.';
    } catch (e) { msg.textContent = '비밀번호를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.'; }
    finally { var b = $('#pwBtn'); if (b) b.disabled = false; }
  }
  async function doLogout() {
    // 이 기기의 푸시 구독을 먼저 해제한다 — 다른 가족 계정으로 로그인해도 이전 계정 알림이 섞이지 않게
    var endpoint = '';
    try { endpoint = localStorage.getItem(PUSH_EP_KEY) || ''; } catch (e) {}
    try {
      if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistration) {
        var reg = await navigator.serviceWorker.getRegistration();
        var sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
        if (sub) {
          if (sub.endpoint) endpoint = sub.endpoint;
          try { await sub.unsubscribe(); } catch (e) {}
        }
      }
    } catch (e) {}
    if (endpoint && S.token) { try { await api('/api/push', { action: 'unsubscribe', token: S.token, endpoint: endpoint }); } catch (e) {} }
    try { await api('/api/auth', { action: 'logout', token: S.token, endpoint: endpoint || '' }); } catch (e) {}
    try { localStorage.removeItem(PUSH_EP_KEY); } catch (e) {}
    S.pushReady = false; S.pushBusy = false; S.unreadCount = 0; S.lastReadSent = null;
    clearAppBadgeSafe();
    closePushNotifications();
    S.token = '';
    S.me = null;
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
    stopPolling();
    closeMenu();
    closeConfirm();
    S.reopenPhotos = false;
    closeLightbox();
    try { var dlg = $('#sheet'); if (dlg && dlg.open) dlg.close(); } catch (e) {}
    closeNoticeEditor();
    closeCalendar();
    S.openSettings = false; S.settingsView = 'main';
    resetChatState();
    renderLogin();
  }

  /* ───────────── 전체 대화 삭제 (엄마 전용 · 이중 확인) ───────────── */
  function startDeleteAll() {
    if (!S.me || S.me.role !== 'mom') return;
    var count = S.messages.filter(function (m) { return !m.deleted; }).length;
    showConfirm({
      title: '전체 대화 삭제',
      text: '가족 모두의 대화 ' + count + '개와 사진을 저장 공간에서 완전히 지워요. 되돌릴 수 없어요.',
      okText: '다음',
      onOk: function () {
        setTimeout(function () {
          showConfirm({
            title: '정말 모든 대화와 사진을 삭제할까요?',
            text: '되돌릴 수 없어요. 이 작업은 취소할 수 없어요.',
            okText: '전체 대화 삭제',
            onOk: function () { execDeleteAll(); }
          });
        }, 80);
      }
    });
  }
  async function execDeleteAll() {
    try {
      var res = await api('/api/chat', { action: 'delete_all', token: S.token });
      if (res && res.ok) {
        var noticeKept = S.pinned && !noticeIsMessage(S.pinned) ? S.pinned : null;
        S.messages = [];
        S.pending = [];
        S.photos = [];
        S.photoTotal = { count: 0, bytes: 0 };
        S.pinned = noticeKept;
        S.hash = '';
        S.blobUrls = {}; S.urls = {}; S.blobPending = {}; S.blobFail = {}; S.urlSkip = {};
        S.needScrollBottom = true;
        S.stickBottom = true;
        closeSettings();
        closeMenu();
        if (S.lightbox) closeLightbox();
        renderPin();
        renderList();
        toast('모든 대화와 사진을 삭제했어요.');
        await refresh(false);
        ensurePhotoUrls();
      } else if (res && res.code === 'unauthorized') handleUnauthorized();
      else if (res && res.code === 'forbidden') toast('전체 대화 삭제는 엄마 계정에서만 할 수 있어요.', 'err');
      else toast('전체 대화를 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
    } catch (e) {
      toast('전체 대화를 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
    }
  }

  /* ───────────── 가족 일정 달력 ───────────── */
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function dayKeyOf(y, m0, d) { return y + '-' + pad2(m0 + 1) + '-' + pad2(d); }
  function parseDayKey(k) {
    var p = String(k || '').split('-');
    if (p.length !== 3) return null;
    var y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
    if (!y || !m || !d) return null;
    var dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
  }
  function fmtDayLong(k) {
    var d = parseDayKey(k); if (!d) return '';
    var wd = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][d.getDay()];
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + wd;
  }
  function eventsOnDay(k) {
    return S.calEvents.filter(function (e) { return e.event_date === k; }).sort(function (a, b) {
      var at = a.start_time || '99:99', bt = b.start_time || '99:99';
      if (at < bt) return -1;
      if (at > bt) return 1;
      return (Number(a.id) || 0) - (Number(b.id) || 0);
    });
  }
  function calEventTimeText(e) {
    if (!e.start_time) return '종일';
    return e.start_time + (e.end_time ? ' ~ ' + e.end_time : '');
  }
  function calEventHTML(e) {
    var by = e.created_by_name || '가족';
    return '<div class="ev-row" data-id="' + esc(e.id) + '">' +
      '<div class="ev-top">' +
        '<span class="ev-time">' + esc(calEventTimeText(e)) + '</span>' +
        '<span class="ev-by">' + esc(by) + '</span>' +
        '<span class="ev-btns">' +
          '<button type="button" class="mini-btn" data-cact="edit" data-id="' + esc(e.id) + '">수정</button>' +
          '<button type="button" class="mini-btn danger" data-cact="del" data-id="' + esc(e.id) + '">삭제</button>' +
        '</span>' +
      '</div>' +
      '<div class="ev-title">' + esc(e.title) + '</div>' +
      (e.memo ? '<div class="ev-memo">' + esc(e.memo) + '</div>' : '') +
    '</div>';
  }
  function syncCalDraft() {
    if (!S.calFormOpen) return;
    var t = $('#calTitleInput'), dt = $('#calDateInput'), st = $('#calStartInput'), en = $('#calEndInput'), mm = $('#calMemoInput');
    if (!t) return;
    S.calDraft = {
      title: t.value || '', date: dt ? dt.value : '', start: st ? st.value : '',
      end: en ? en.value : '', memo: mm ? mm.value : ''
    };
  }
  function renderCalendar() {
    var dlg = $('#calendarDlg'); if (!dlg || !S.calOpen || !S.calMonth) return;
    var y = S.calMonth.y, m = S.calMonth.m;
    var firstDow = new Date(y, m, 1).getDay();
    var startDate = new Date(y, m, 1 - firstDow);
    var tk = todayKey();
    var wds = ['일', '월', '화', '수', '목', '금', '토'];
    var wdHTML = wds.map(function (w, i) {
      return '<div class="cal-wd' + (i === 0 ? ' sun' : (i === 6 ? ' sat' : '')) + '">' + w + '</div>';
    }).join('');
    var dayCount = {};
    S.calEvents.forEach(function (e) { dayCount[e.event_date] = (dayCount[e.event_date] || 0) + 1; });
    var cells = [];
    for (var i = 0; i < 42; i++) {
      var d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      var k = dayKeyOf(d.getFullYear(), d.getMonth(), d.getDate());
      var out = d.getMonth() !== m;
      var cls = 'cal-cell' + (out ? ' out' : '') + (k === tk ? ' today' : '') + (k === S.calSelected ? ' selected' : '');
      var n = dayCount[k] || 0;
      cells.push('<button type="button" class="' + cls + '" data-cact="day" data-date="' + k + '" aria-label="' +
        (d.getMonth() + 1) + '월 ' + d.getDate() + '일' + (n ? ' 일정 ' + n + '개' : '') + '"' +
        (k === S.calSelected ? ' aria-pressed="true"' : '') + '>' +
        '<span class="cal-num">' + d.getDate() + '</span>' +
        (n ? '<span class="cal-dot" aria-hidden="true"></span>' : '<span class="cal-dot-space" aria-hidden="true"></span>') +
        '</button>');
    }
    var evs = eventsOnDay(S.calSelected);
    var listHTMLcal = evs.length
      ? evs.map(calEventHTML).join('')
      : '<div class="cal-empty">이 날은 가족 일정이 없어요.</div>';
    var formHTML = '';
    if (S.calFormOpen) {
      var dr = S.calDraft || {};
      formHTML = '<form id="calForm" class="cal-form" novalidate>' +
        '<div class="cal-form-title" id="calFormTitle">' + (S.calEditing != null ? '일정 수정' : '일정 추가') + '</div>' +
        '<div class="field"><label for="calTitleInput">제목</label><input id="calTitleInput" maxlength="60" autocomplete="off" placeholder="예: 할머니 생신" value="' + esc(dr.title || '') + '"></div>' +
        '<div class="cal-when">' +
          '<div class="field"><label for="calDateInput">날짜</label><input id="calDateInput" type="date" value="' + esc(dr.date || S.calSelected) + '"></div>' +
          '<div class="cal-time-row">' +
            '<div class="field"><label for="calStartInput">시작 시간</label><input id="calStartInput" type="time" value="' + esc(dr.start || '') + '"></div>' +
            '<div class="field"><label for="calEndInput">종료 시간</label><input id="calEndInput" type="time" value="' + esc(dr.end || '') + '"></div>' +
          '</div>' +
        '</div>' +
        '<div class="field"><label for="calMemoInput">메모</label><textarea id="calMemoInput" rows="2" maxlength="300" placeholder="챙길 것, 장소 등 (선택)">' + esc(dr.memo || '') + '</textarea></div>' +
        '<p class="form-msg" id="calMsg" role="alert"></p>' +
        '<div class="cal-form-btns">' +
          '<button type="button" class="mini-btn" id="calCancelBtn">취소</button>' +
          '<button type="submit" class="btn-primary" id="calSaveBtn">' + (S.calEditing != null ? '수정 저장' : '일정 추가') + '</button>' +
        '</div>' +
      '</form>';
    }
    dlg.innerHTML =
      '<div class="cal-head">' +
        '<h2>가족 일정</h2>' +
        '<button class="sheet-close" type="button" id="calClose" aria-label="가족 일정 닫기">' + SVG_CLOSE + '</button>' +
      '</div>' +
      '<div class="cal-body">' +
        '<div class="cal-nav">' +
          '<button type="button" class="cal-nav-btn" id="calPrev" aria-label="이전 달">' + SVG_BACK + '</button>' +
          '<div class="cal-title" id="calTitle">' + y + '년 ' + (m + 1) + '월</div>' +
          '<button type="button" class="cal-nav-btn" id="calNext" aria-label="다음 달">' + SVG_CHEV + '</button>' +
          '<button type="button" class="mini-btn cal-today-btn" id="calToday">오늘</button>' +
        '</div>' +
        '<div class="cal-grid" role="grid" aria-label="' + y + '년 ' + (m + 1) + '월 달력">' + wdHTML + cells.join('') + '</div>' +
        '<div class="cal-day">' +
          '<div class="cal-day-head"><b id="calDayTitle">' + esc(fmtDayLong(S.calSelected)) + '</b>' +
            '<span class="cal-day-count">' + (evs.length ? evs.length + '개' : '') + '</span></div>' +
          '<div class="cal-list" id="calList">' + listHTMLcal + '</div>' +
          (S.calFormOpen ? '' : '<button type="button" class="btn-primary cal-add" id="calAddBtn">+ 일정 추가</button>') +
          formHTML +
        '</div>' +
      '</div>';
  }
  async function loadEvents(quiet, forceRender) {
    if (!S.token || S.calLoading) return;
    S.calLoading = true;
    try {
      var res = await api('/api/chat', { action: 'events', token: S.token });
      if (res && res.ok) {
        var fresh = res.events || [];
        var changed = JSON.stringify(fresh) !== JSON.stringify(S.calEvents);
        var wasLoaded = S.calLoaded;
        S.calEvents = fresh;
        S.calLoaded = true;
        if (S.calOpen && (changed || !wasLoaded || forceRender)) renderCalendar();
      } else if (res && res.code === 'unauthorized') { handleUnauthorized(); return; }
      else if (!quiet) toast('가족 일정을 불러오지 못했어요.', 'err');
    } catch (e) {
      if (!quiet) toast('가족 일정을 불러오지 못했어요.', 'err');
    } finally { S.calLoading = false; }
  }
  function openCalendar() {
    var dlg = $('#calendarDlg'); if (!dlg) return;
    var now = new Date();
    S.calOpen = true;
    S.calMonth = { y: now.getFullYear(), m: now.getMonth() };
    S.calSelected = todayKey();
    S.calEditing = null;
    S.calFormOpen = false;
    S.calDraft = null;
    closeMenu();
    renderCalendar();
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    loadEvents(false, true);
  }
  function closeCalendar() {
    var dlg = $('#calendarDlg');
    if (dlg && dlg.open) { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
    S.calOpen = false;
    S.calEditing = null;
    S.calFormOpen = false;
    S.calDraft = null;
  }
  function shiftCalMonth(delta) {
    if (!S.calMonth) return;
    var d = new Date(S.calMonth.y, S.calMonth.m + delta, 1);
    S.calMonth = { y: d.getFullYear(), m: d.getMonth() };
    var now = new Date();
    S.calSelected = (now.getFullYear() === d.getFullYear() && now.getMonth() === d.getMonth())
      ? todayKey() : dayKeyOf(d.getFullYear(), d.getMonth(), 1);
    S.calEditing = null; S.calFormOpen = false; S.calDraft = null;
    renderCalendar();
  }
  function gotoCalToday() {
    var now = new Date();
    S.calMonth = { y: now.getFullYear(), m: now.getMonth() };
    S.calSelected = todayKey();
    S.calEditing = null; S.calFormOpen = false; S.calDraft = null;
    renderCalendar();
  }
  function openEventForm(id) {
    var ev = null;
    if (id != null && id !== '') {
      for (var i = 0; i < S.calEvents.length; i++) {
        if (String(S.calEvents[i].id) === String(id)) ev = S.calEvents[i];
      }
    }
    S.calEditing = ev ? ev.id : null;
    S.calFormOpen = true;
    S.calDraft = ev
      ? { title: ev.title || '', date: ev.event_date || S.calSelected, start: ev.start_time || '', end: ev.end_time || '', memo: ev.memo || '' }
      : { title: '', date: S.calSelected, start: '', end: '', memo: '' };
    renderCalendar();
    var inp = $('#calTitleInput');
    if (inp) { try { inp.focus(); } catch (e) {} }
    var form = $('#calForm');
    if (form && form.scrollIntoView) { try { form.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
  }
  function onCalendarClick(ev) {
    var t = ev.target;
    if (t.closest('#calClose')) { closeCalendar(); return; }
    if (t.closest('#calPrev')) { shiftCalMonth(-1); return; }
    if (t.closest('#calNext')) { shiftCalMonth(1); return; }
    if (t.closest('#calToday')) { gotoCalToday(); return; }
    var dayBtn = t.closest('[data-cact="day"]');
    if (dayBtn) {
      var k = dayBtn.getAttribute('data-date');
      S.calSelected = k;
      var d = parseDayKey(k);
      if (d && (d.getFullYear() !== S.calMonth.y || d.getMonth() !== S.calMonth.m)) {
        S.calMonth = { y: d.getFullYear(), m: d.getMonth() };
      }
      S.calEditing = null; S.calFormOpen = false; S.calDraft = null;
      renderCalendar();
      return;
    }
    var editBtn = t.closest('[data-cact="edit"]');
    if (editBtn) { openEventForm(editBtn.getAttribute('data-id')); return; }
    var delBtn = t.closest('[data-cact="del"]');
    if (delBtn) { confirmDeleteEvent(delBtn.getAttribute('data-id')); return; }
    if (t.closest('#calAddBtn')) { openEventForm(null); return; }
    if (t.closest('#calCancelBtn')) {
      S.calEditing = null; S.calFormOpen = false; S.calDraft = null;
      renderCalendar();
    }
  }
  async function submitEventForm(ev) {
    ev.preventDefault();
    var msg = $('#calMsg');
    if (msg) { msg.className = 'form-msg'; msg.textContent = ''; }
    var title = String(($('#calTitleInput') || {}).value || '').replace(/\s+/g, ' ').trim();
    var date = String(($('#calDateInput') || {}).value || '');
    var start = String(($('#calStartInput') || {}).value || '');
    var end = String(($('#calEndInput') || {}).value || '');
    var memo = String(($('#calMemoInput') || {}).value || '').trim();
    if (!title) { if (msg) msg.textContent = '일정 제목을 적어 주세요.'; return; }
    if (title.length > 60) { if (msg) msg.textContent = '제목은 60자까지 쓸 수 있어요.'; return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { if (msg) msg.textContent = '날짜를 골라 주세요.'; return; }
    if (end && !start) { if (msg) msg.textContent = '종료 시간을 정하려면 시작 시간도 함께 정해 주세요.'; return; }
    if (start && end && end <= start) { if (msg) msg.textContent = '종료 시간은 시작 시간보다 늦어야 해요.'; return; }
    if (S.calBusy) return;
    S.calBusy = true;
    var btn = $('#calSaveBtn'); if (btn) btn.disabled = true;
    try {
      var isEdit = S.calEditing != null;
      var payload = {
        action: 'event_save', token: S.token, title: title, event_date: date,
        start_time: start || '', end_time: end || '', memo: memo
      };
      if (isEdit) payload.id = S.calEditing;
      var res = await api('/api/chat', payload);
      if (res && res.ok && res.event) {
        var ev = res.event;
        var found = false;
        for (var i = 0; i < S.calEvents.length; i++) {
          if (String(S.calEvents[i].id) === String(ev.id)) { S.calEvents[i] = ev; found = true; }
        }
        if (!found) S.calEvents.push(ev);
        S.calSelected = ev.event_date;
        var dd = parseDayKey(ev.event_date);
        if (dd) S.calMonth = { y: dd.getFullYear(), m: dd.getMonth() };
        S.calEditing = null; S.calFormOpen = false; S.calDraft = null;
        renderCalendar();
        toast(isEdit ? '일정을 수정했어요.' : '일정을 추가했어요.');
        loadEvents(true);
      } else if (res && res.code === 'unauthorized') handleUnauthorized();
      else if (res && res.code === 'bad_title' && msg) msg.textContent = '제목은 1~60자로 적어 주세요.';
      else if (res && res.code === 'bad_date' && msg) msg.textContent = '날짜를 다시 골라 주세요.';
      else if (res && res.code === 'bad_time' && msg) msg.textContent = '시간을 다시 확인해 주세요. (종료 시간은 시작 시간보다 늦어야 해요)';
      else if (res && res.code === 'too_long' && msg) msg.textContent = '메모는 300자까지 쓸 수 있어요.';
      else if (msg) msg.textContent = '일정을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
    } catch (e) {
      if (msg) msg.textContent = '일정을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
    } finally {
      S.calBusy = false;
      var b2 = $('#calSaveBtn'); if (b2) b2.disabled = false;
    }
  }
  function confirmDeleteEvent(id) {
    var ev = null;
    for (var i = 0; i < S.calEvents.length; i++) {
      if (String(S.calEvents[i].id) === String(id)) ev = S.calEvents[i];
    }
    if (!ev) return;
    showConfirm({
      title: '이 일정을 삭제할까요?',
      text: '“‘' + ev.title + '’” 일정을 가족 달력에서 지워요. 가족 모두의 달력에서 사라져요.',
      okText: '삭제',
      onOk: function () { execDeleteEvent(id); }
    });
  }
  async function execDeleteEvent(id) {
    try {
      var res = await api('/api/chat', { action: 'event_delete', token: S.token, id: id });
      if (res && res.ok) {
        S.calEvents = S.calEvents.filter(function (e) { return String(e.id) !== String(id); });
        if (String(S.calEditing) === String(id)) { S.calEditing = null; S.calFormOpen = false; S.calDraft = null; }
        if (S.calOpen) renderCalendar();
        toast('일정을 삭제했어요.');
      } else if (res && res.code === 'unauthorized') handleUnauthorized();
      else if (res && res.code === 'not_found') { if (S.calOpen) loadEvents(true); toast('이미 지워진 일정이에요.'); }
      else toast('일정을 삭제하지 못했어요.', 'err');
    } catch (e) { toast('일정을 삭제하지 못했어요.', 'err'); }
  }

  /* ───────────── 정적 요소 이벤트 ───────────── */
  function bindStatic() {
    // 메시지 메뉴
    $('#msgMenu').addEventListener('click', onMenuClick);
    document.addEventListener('pointerdown', function (ev) {
      var menu = $('#msgMenu');
      if (!menu || menu.hidden) return;
      if (ev.target.closest('#msgMenu')) return;
      if (ev.target.closest('[data-act="menu"]')) return;
      closeMenu();
    }, true);
    document.addEventListener('keydown', function (ev) {
      var lbd = $('#lightboxDlg');
      if (lbd && lbd.open) {
        if (ev.key === 'ArrowLeft') { stepLightbox(-1); return; }
        if (ev.key === 'ArrowRight') { stepLightbox(1); return; }
      }
      if (ev.key === 'Escape') {
        var menu = $('#msgMenu');
        if (menu && !menu.hidden) { closeMenu(); return; }
      }
    });

    // 확인 창
    var cf = $('#confirmDlg');
    $('#cfCancel').addEventListener('click', closeConfirm);
    $('#cfOk').addEventListener('click', function () {
      var cb = S.confirmCb;
      closeConfirm();
      if (cb) cb();
    });
    cf.addEventListener('close', function () { S.confirmCb = null; });
    cf.addEventListener('click', function (ev) { if (ev.target === cf) closeConfirm(); });

    // 사진 크게 보기
    var lb = $('#lightboxDlg');
    $('#lbClose').addEventListener('click', closeLightbox);
    lb.addEventListener('click', function (ev) {
      if (LZ.suppressClick) { LZ.suppressClick = false; return; }
      if (ev.target === lb) closeLightbox();
    });
    lb.addEventListener('close', function () {
      lbZoomReset();
      if (S.lightbox) {
        S.lightbox = null;
        var img = $('#lbImg'); if (img) img.removeAttribute('src');
        if (S.reopenPhotos) { S.reopenPhotos = false; openSettings('photos'); }
      }
    });
    bindLightboxZoom();

    // 설정 시트
    var sheet = $('#sheet');
    sheet.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-shact]');
      if (!el) return;
      var act = el.getAttribute('data-shact');
      if (act === 'close') closeSettings();
      else if (act === 'back') { S.settingsView = 'main'; renderSheet(); }
      else if (act === 'goto-photos') { S.settingsView = 'photos'; renderSheet(); refreshPhotoSummary(true); }
      else if (act === 'theme') { setTheme(el.getAttribute('data-v')); updateBgControls(); }
      else if (act === 'bg-preset') setChatBg(el.getAttribute('data-color'));
      else if (act === 'bg-reset') setChatBg('');
      else if (act === 'avatar-pick') { var ai = $('#avatarInput'); if (ai) ai.click(); }
      else if (act === 'avatar-remove') removeAvatar();
      else if (act === 'push-on') enablePush();
      else if (act === 'push-off') disablePush();
      else if (act === 'push-test') sendTestPush();
      else if (act === 'notice-edit') openNoticeEditor();
      else if (act === 'notice-clear') clearNotice();
      else if (act === 'delete-all') startDeleteAll();
      else if (act === 'logout') { closeSettings(); doLogout(); }
      else if (act === 'ph-del') confirmDeletePhoto(el.getAttribute('data-id'));
      else if (act === 'ph-open') {
        S.reopenPhotos = true;
        openLightbox(el.getAttribute('data-id'));
        if (!S.lightbox) S.reopenPhotos = false;
      }
    });
    sheet.addEventListener('submit', function (ev) {
      if (!ev.target) return;
      if (ev.target.id === 'pwForm') submitPwForm(ev);
      else if (ev.target.id === 'nameForm') submitNameForm(ev);
      else if (ev.target.id === 'roomForm') submitRoomForm(ev);
    });
    sheet.addEventListener('change', function (ev) {
      if (!ev.target) return;
      if (ev.target.id === 'avatarInput') handleAvatarFile(ev);
      else if (ev.target.id === 'bgPicker') setChatBg(ev.target.value);
    });
    sheet.addEventListener('close', function () {
      S.openSettings = false;
      S.settingsView = 'main';
      detachToastFrom(sheet);
    });
    sheet.addEventListener('cancel', function () {
      // ESC 로 닫힘 — 기본 동작 유지
    });

    // 공지 작성·수정 창
    var noticeDlg = $('#noticeDlg');
    if (noticeDlg) {
      noticeDlg.addEventListener('click', function (ev) {
        if (ev.target === noticeDlg) closeNoticeEditor();
        else if (ev.target.closest('#noticeClose') || ev.target.closest('#noticeCancel')) closeNoticeEditor();
      });
      noticeDlg.addEventListener('input', function (ev) {
        if (ev.target && ev.target.id === 'noticeInput') updateNoticeCount();
      });
      noticeDlg.addEventListener('submit', function (ev) {
        if (ev.target && ev.target.id === 'noticeForm') submitNoticeForm(ev);
      });
    }

    // 가족 일정 달력
    var calDlg = $('#calendarDlg');
    if (calDlg) {
      calDlg.addEventListener('click', onCalendarClick);
      calDlg.addEventListener('input', syncCalDraft);
      calDlg.addEventListener('change', syncCalDraft);
      calDlg.addEventListener('submit', function (ev) {
        if (ev.target && ev.target.id === 'calForm') submitEventForm(ev);
      });
      calDlg.addEventListener('close', function () {
        S.calOpen = false;
        S.calEditing = null;
        S.calFormOpen = false;
        S.calDraft = null;
      });
    }

    // 화면 높이·복귀
    window.addEventListener('resize', syncVH);
    window.addEventListener('orientationchange', function () { syncVHSoon(); });
    window.addEventListener('pageshow', function () { syncVHSoon(); });
    // 페이지 자체가 밀리면( iOS 바운스·포커스 스크롤 ) 즉시 0으로 되돌림
    window.addEventListener('scroll', function () {
      if (!document.documentElement.classList.contains('kb-open') && (window.scrollY || window.pageYOffset)) {
        try { window.scrollTo(0, 0); } catch (e) {}
      }
    }, { passive: true });
    document.addEventListener('focusin', function () { syncVHSoon(); });
    document.addEventListener('focusout', function () { setTimeout(syncVHSoon, 0); });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncVH);
      window.visualViewport.addEventListener('scroll', syncVH);
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && S.view === 'chat' && S.token) {
        refresh(false);
        markReadAndClear();
      } else if (document.hidden && S.view === 'chat' && S.token) {
        syncHiddenBadge();
      }
    });
    window.addEventListener('focus', function () {
      if (!document.hidden && S.view === 'chat' && S.token) markReadAndClear();
    });
    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
        if (S.theme === 'system') applyTheme();
      });
    } catch (e) {}
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindStatic();
    boot();
  });
})();
