/* 마음자람 톡 — 가족 단톡방 (바닐라 JS, 빌드 없음) */
(function () {
  'use strict';

  var TOKEN_KEY = 'mt.token.v1';
  var THEME_KEY = 'mt.theme.v1';
  var POLL_MS = 3500;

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
    expandedPin: false,
    menuId: null,
    menuAnchor: null,
    lightbox: null,
    reopenPhotos: false,
    openSettings: false,
    settingsView: 'main',
    theme: 'system',
    sending: false,
    compressing: false,
    draftPhoto: null,
    needScrollBottom: true,
    stickBottom: true,
    kbScrollUntil: 0,
    kbScrollTimers: [],
    reactSeq: {},
    reactChain: {},
    longPress: { timer: null, fired: false, x: 0, y: 0 },
    confirmCb: null,
    toastTimer: null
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

  function topDialog() {
    var order = ['#confirmDlg', '#lightboxDlg', '#sheet'];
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

  /* ───────────── 부팅 ───────────── */
  async function boot() {
    try { S.theme = localStorage.getItem(THEME_KEY) || 'system'; } catch (e) { S.theme = 'system'; }
    try { S.token = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { S.token = ''; }
    applyTheme(); syncVH();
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
    S.expandedPin = false;
    S.menuId = null;
    S.lightbox = null;
    S.openSettings = false;
    S.settingsView = 'main';
    S.draftPhoto = null;
    S.reactSeq = {};
    S.reactChain = {};
    S.needScrollBottom = true;
    S.stickBottom = true;
    S.connected = null;
    S.sending = false;
    renderChatSkeleton();
    bindChat();
    refresh(true);
    startPolling();
  }
  function resetChatState() {
    S.messages = []; S.members = []; S.pinned = null; S.pending = []; S.photos = [];
    S.photoTotal = { count: 0, bytes: 0 }; S.urls = {}; S.blobUrls = {}; S.blobPending = {}; S.blobFail = {}; S.hash = ''; S.searchOpen = false; S.query = '';
    S.draftPhoto = null; S.menuId = null; S.lightbox = null; S.openSettings = false; S.settingsView = 'main';
  }
  function renderChatSkeleton() {
    var me = S.me || { role: 'mom', avatar_color: '#6FC2A0' };
    $('#app').innerHTML =
      '<div class="chat-screen">' +
        '<header class="topbar">' +
          '<div class="top-brand">' +
            '<span class="top-logo">' + SVG_LOGO + '</span>' +
            '<div class="top-titles"><h1>마음자람 톡</h1>' +
              '<div class="conn" id="conn"><span class="conn-dot"></span><span id="connText">연결 중…</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="top-actions">' +
            '<button class="top-btn" id="searchBtn" type="button" aria-label="메시지 검색" title="메시지 검색">' + SVG_SEARCH + '</button>' +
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
          '<div class="composer-row">' +
            '<button class="icon-btn" id="photoBtn" type="button" aria-label="사진 보내기" title="사진 보내기">' + SVG_CAMERA + '</button>' +
            '<input id="fileInput" type="file" accept="image/*" hidden>' +
            '<textarea id="msgInput" rows="1" placeholder="가족에게 메시지 보내기" aria-label="메시지 입력" maxlength="2000"></textarea>' +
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
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        sendCurrent();
      }
    });
    input.addEventListener('focus', function () {
      /* 채팅 입력창을 누르면 마지막 메시지가 항상 보이도록: 즉시 + 키보드가
         열리며 높이가 바뀌는 동안 몇 번 더 맨 아래로 맞춘다. */
      S.kbScrollUntil = Date.now() + 900;
      pinBottom();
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
      var t = ev.target.closest('#pinToggle');
      if (t) { S.expandedPin = !S.expandedPin; renderPin(); return; }
      if (ev.target.closest('#pinUnpin')) { doPin(S.pinned ? S.pinned.id : null, false); }
    });
    $('#draftPhoto').addEventListener('click', function (ev) {
      if (ev.target.closest('#draftX')) clearDraftPhoto();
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
      var hash = JSON.stringify([res.me, res.members, res.roles, res.messages, res.pinned]);
      if (initial || hash !== S.hash) {
        var prevLast = S.messages.length ? Number(S.messages[S.messages.length - 1].id) : 0;
        var prevPinnedId = S.pinned ? S.pinned.id : null;
        var newLast = res.messages.length ? Number(res.messages[res.messages.length - 1].id) : 0;
        var lastMsg = res.messages.length ? res.messages[res.messages.length - 1] : null;
        var sc = $('#msgScroll');
        var nearBefore = sc ? isNearBottom() : true;
        var newOther = !initial && newLast > prevLast && lastMsg && !lastMsg.mine;
        S.me = res.me; S.members = res.members || []; S.roles = res.roles || S.roles;
        S.messages = res.messages || []; S.pinned = res.pinned || null; S.hash = hash;
        renderTop();
        if ((S.pinned ? S.pinned.id : null) !== prevPinnedId) S.expandedPin = false;
        renderPin();
        renderList();
        if (newOther && !nearBefore && !S.searchOpen && !isNearBottom()) showJump();
        ensurePhotoUrls();
        if (S.lightbox) { var lm = findMsg(S.lightbox.id); if (!lm || lm.deleted || !lm.photo_path) closeLightbox(); }
        if (S.menuId != null && !findMsg(S.menuId)) closeMenu();
      } else if (initial) {
        renderList();
      }
      ensurePhotoUrls();
    } catch (e) {
      setConn(false);
    } finally {
      refreshing = false;
    }
  }
  function setConn(ok) {
    if (S.connected === ok) return;
    S.connected = ok;
    var el = $('#conn'), txt = $('#connText');
    if (!el || !txt) return;
    el.className = 'conn ' + (ok ? 'on' : 'off');
    txt.textContent = ok ? '실시간 연결됨' : '연결이 끊겼어요 · 다시 시도 중';
  }
  function handleUnauthorized() {
    toast('다시 로그인해 주세요.');
    doLogout();
  }
  function renderTop() {
    var btn = $('#settingsBtn'); if (!btn || !S.me) return;
    btn.style.background = S.me.avatar_color || '#6FC2A0';
    btn.textContent = initialOf(S.me.role);
  }

  /* ───────────── 공지 배너 ───────────── */
  function renderPin() {
    var wrap = $('#pinWrap'); if (!wrap) return;
    var p = S.pinned;
    if (!p) { wrap.hidden = true; wrap.innerHTML = ''; return; }
    wrap.hidden = false;
    var text = p.body && p.body.trim() ? p.body : (p.has_photo ? '사진 공지' : '공지');
    wrap.innerHTML =
      '<div class="pin-banner' + (S.expandedPin ? ' expanded' : '') + '">' +
        '<span class="pin-badge">📌 공지</span>' +
        '<button class="pin-main" id="pinToggle" type="button" aria-expanded="' + (S.expandedPin ? 'true' : 'false') + '">' +
          '<span class="pin-text">' + esc(text) + (p.has_photo && p.body && p.body.trim() ? ' 📷' : '') + '</span>' +
          '<span class="pin-by">' + esc(p.by_name || '') + (p.pinned_at ? ' · ' + esc(fmtShortDate(p.pinned_at)) : '') + '</span>' +
        '</button>' +
        '<button class="pin-off" id="pinUnpin" type="button">해제</button>' +
      '</div>';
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

  function bodyHTML(text, q) {
    var s = esc(String(text || ''));
    if (q) {
      try {
        s = s.replace(new RegExp(escRe(esc(q)), 'gi'), function (mm) { return '<mark>' + mm + '</mark>'; });
      } catch (e) {}
    }
    s = s.replace(/(https?:\/\/[^\s<>"']+)/g, function (u) {
      return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>';
    });
    return s;
  }
  function presenceHTML(role) {
    var m = memberByRole(role);
    return m && m.online ? '<span class="presence" title="지금 접속 중"></span>' : '';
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
  function msgHTML(m, q, prev) {
    var mine = !!m.mine;
    var cont = !mine && prev && !prev.deleted && !m.deleted && prev.role === m.role && dayKey(prev.created_at) === dayKey(m.created_at);
    var cls = 'msg ' + (mine ? 'mine' : 'other') + (cont ? ' cont' : '') + (m.pending ? ' pending' : '') + (m.deleted ? ' is-deleted' : '');
    var idAttr = m.pending ? m.tmpId : m.id;
    var avatar = mine ? '' : '<div class="avatar" style="background:' + esc(m.avatar_color || colorOf(m.role)) + '" aria-hidden="true">' + esc(initialOf(m.role)) + presenceHTML(m.role) + '</div>';
    var who = mine ? '' : '<div class="who">' + esc(m.display_name || '') + '</div>';
    var bubble;
    if (m.deleted) {
      bubble = '<div class="bubble deleted">삭제된 메시지예요</div>';
    } else if (m.photo_path || m.previewUrl) {
      var url = m.previewUrl || photoSrc(m.photo_path);
      var img = url
        ? '<img class="photo-img" src="' + esc(url) + '" alt="' + esc((m.display_name || '가족') + '의 사진') + '" loading="lazy">'
        : '<div class="photo-ph">사진 불러오는 중…</div>';
      bubble = '<div class="bubble photo-bubble">' +
        '<button class="photo-btn" type="button" data-act="photo" data-id="' + esc(idAttr) + '" aria-label="사진 크게 보기">' + img + '</button>' +
        (m.body ? '<div class="txt">' + bodyHTML(m.body, q) + '</div>' : '') +
        '</div>';
    } else {
      bubble = '<div class="bubble" data-act="tapmenu" data-id="' + esc(m.id) + '">' + bodyHTML(m.body, q) + '</div>';
    }
    var reactions = (!m.deleted && !m.pending) ? reactionsHTML(m) : '';
    var time = m.pending ? (m.photoUploading ? '사진 올리는 중…' : '보내는 중…') : fmtTime(m.created_at);
    var more = (!m.deleted && !m.pending) ? '<button class="more" type="button" data-act="menu" data-id="' + esc(m.id) + '" aria-label="메시지 메뉴" title="메뉴">⋯</button>' : '';
    return '<div class="' + cls + '" data-id="' + esc(idAttr) + '">' +
      avatar +
      '<div class="msg-col">' + who + bubble + reactions + '</div>' +
      '<div class="meta"><span class="time">' + esc(time) + '</span>' + more + '</div>' +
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
    msgs.forEach(function (m) {
      var d = dayKey(m.created_at);
      if (d !== prevDay) {
        out.push('<div class="day"><span>' + esc(fmtDateFull(m.created_at)) + '</span></div>');
        prevDay = d; prev = null;
      }
      out.push(msgHTML(m, ql, prev));
      prev = m;
    });
    if (!q) {
      S.pending.forEach(function (p) { out.push(msgHTML(p, '', null)); });
    }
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
  }
  window.__mtImgFail = function (img) {
    var btn = img.closest('[data-act="photo"]');
    if (!btn) return;
    var msgEl = img.closest('.msg');
    if (!msgEl) return;
    var m = findMsg(msgEl.getAttribute('data-id'));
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
    var anchor = msgEl ? (msgEl.querySelector('.more') || msgEl.querySelector('.bubble')) : null;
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
        S.expandedPin = false;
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
        S.expandedPin = false;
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
    if (act === 'photo') { openLightbox(id); return; }
    if (act === 'tapmenu') { openMenu(id, actEl.closest('.msg')); return; }
    if (act === 'chip') { doReact(id, actEl.getAttribute('data-emoji')); return; }
  }
  function onListPointerDown(ev) {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    var msgEl = ev.target.closest('.msg');
    if (!msgEl) return;
    var id = msgEl.getAttribute('data-id');
    var m = findMsg(id);
    if (!m || m.deleted || m.pending) return;
    S.longPress.fired = false;
    S.longPress.x = ev.clientX; S.longPress.y = ev.clientY;
    clearTimeout(S.longPress.timer);
    S.longPress.timer = setTimeout(function () {
      S.longPress.fired = true;
      openMenu(id, msgEl.querySelector('.more') || msgEl.querySelector('.bubble'));
    }, 500);
  }
  function onListPointerUp() { clearTimeout(S.longPress.timer); }
  function onListPointerMove(ev) {
    if (!S.longPress.timer) return;
    if (Math.abs(ev.clientX - S.longPress.x) > 9 || Math.abs(ev.clientY - S.longPress.y) > 9) {
      clearTimeout(S.longPress.timer);
    }
  }

  /* ───────────── 사진 크게 보기 ───────────── */
  function openLightbox(id) {
    var m = findMsg(id); if (!m) return;
    var path = m.photo_path;
    var url = m.previewUrl || photoSrc(path);
    if (!url) {
      ensurePhotoUrls(true);
      if (S.urls[path] && !S.blobPending[path] && !S.blobUrls[path] && S.blobFail[path] === 'cors') url = S.urls[path].url;
      if (!url) {
        // blob 준비를 잠깐 기다렸다가 다시 열어요
        var tries = (S.lbTries || 0) + 1;
        S.lbTries = tries;
        if (tries <= 12) { setTimeout(function () { if (S.lbTries === tries && S.view === 'chat') openLightbox(id); }, 160); }
        return;
      }
    }
    S.lbTries = 0;
    S.lightbox = { id: m.pending ? m.tmpId : m.id, path: path };
    var img = $('#lbImg'); img.src = url; img.alt = (m.display_name || '가족') + '의 사진';
    var cap = $('#lbCap');
    cap.innerHTML = (m.body ? esc(m.body) : '') +
      '<span class="lbc-date">' + esc(m.display_name || '') + ' · ' + esc(fmtDateShortTime(m.created_at)) + '</span>';
    closeMenu();
    var dlg = $('#lightboxDlg');
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
  }
  function closeLightbox() {
    S.lightbox = null;
    var dlg = $('#lightboxDlg');
    if (dlg && dlg.open) { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
    var img = $('#lbImg'); if (img) img.removeAttribute('src');
    if (S.reopenPhotos) {
      S.reopenPhotos = false;
      openSettings('photos');
    }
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
    var file = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    if (file.type && !/^image\//.test(file.type)) { toast('사진 파일만 보낼 수 있어요.', 'err'); return; }
    if (S.compressing) return;
    S.compressing = true;
    try {
      var out = await compressPhoto(file);
      if (S.draftPhoto) { try { URL.revokeObjectURL(S.draftPhoto.url); } catch (e) {} }
      S.draftPhoto = out;
      renderDraftPhoto(); updateSendBtn();
    } catch (e) {
      toast(e && e.message === 'too_large' ? '사진이 너무 커요. 더 작은 사진으로 보내 주세요.' : '이 사진은 불러올 수 없어요. 다른 사진으로 다시 시도해 주세요.', 'err');
    } finally { S.compressing = false; }
  }
  function renderDraftPhoto() {
    var box = $('#draftPhoto'); if (!box) return;
    var distBefore = distFromBottom();
    var d = S.draftPhoto;
    if (!d) { box.innerHTML = ''; if (distBefore < 240) scrollBottom(); return; }
    box.innerHTML = '<div class="draft-photo"><img src="' + esc(d.url) + '" alt="보낼 사진"><span>사진 1장 준비됐어요 · ' + esc(fmtBytes(d.blob.size)) + '</span>' +
      '<button type="button" class="draft-x" id="draftX" aria-label="사진 빼기">✕</button></div>';
    if (distBefore < 240) scrollBottom();
  }
  function clearDraftPhoto() {
    if (S.draftPhoto) { try { URL.revokeObjectURL(S.draftPhoto.url); } catch (e) {} }
    S.draftPhoto = null;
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
    var has = !!(ta.value || '').trim() || !!S.draftPhoto;
    btn.disabled = S.sending || !has;
  }
  async function sendCurrent() {
    if (S.sending) return;
    var ta = $('#msgInput'); if (!ta) return;
    var text = (ta.value || '').trim();
    var dp = S.draftPhoto;
    if (!text && !dp) return;
    S.sending = true;
    ta.value = ''; autoGrow(); S.draftPhoto = null; renderDraftPhoto(); updateSendBtn();
    var tmp = {
      tmpId: 't' + Date.now() + Math.floor(Math.random() * 1000),
      pending: true, photoUploading: !!dp,
      mine: true, role: S.me.role, display_name: S.me.display_name, avatar_color: S.me.avatar_color,
      body: text, deleted: false, reactions: {}, created_at: new Date().toISOString(),
      photo_path: null, previewUrl: dp ? dp.url : null, photo_w: dp ? dp.w : null, photo_h: dp ? dp.h : null
    };
    S.pending.push(tmp);
    S.needScrollBottom = true;
    renderList();
    var ok = false;
    try {
      var photoPath = null, pw = null, ph = null;
      if (dp) {
        var slot = await api('/api/chat', { action: 'photo_upload_url', token: S.token, size: dp.blob.size, mime: 'image/jpeg' });
        if (!slot.ok) throw apiError(slot.code);
        var put = await fetch(slot.upload_url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: dp.blob });
        if (!put.ok) throw apiError('put_failed');
        photoPath = slot.path; pw = dp.w; ph = dp.h;
        tmp.photoUploading = false;
        tmp.photo_path = photoPath;
        renderList();
      }
      var res = await api('/api/chat', { action: 'send', token: S.token, body: text, photo_path: photoPath, photo_w: pw, photo_h: ph });
      if (!res.ok) throw apiError(res.code);
      ok = true;
      S.pending = S.pending.filter(function (x) { return x.tmpId !== tmp.tmpId; });
      if (dp) { try { URL.revokeObjectURL(dp.url); } catch (e) {} }
      if (res.message && !S.messages.some(function (m) { return sameId(m.id, res.message.id); })) {
        S.messages.push(res.message);
      }
      S.needScrollBottom = true;
      renderList();
      if (photoPath) ensurePhotoUrls();
      await refresh(false);
    } catch (err) {
      S.pending = S.pending.filter(function (x) { return x.tmpId !== tmp.tmpId; });
      if (dp) { try { URL.revokeObjectURL(dp.url); } catch (e) {} }
      S.needScrollBottom = isNearBottom();
      renderList();
      if (err && err.code === 'unauthorized') { handleUnauthorized(); return; }
      if (!text && dp) toast('사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
      else if (dp) toast('사진을 올리지 못했어요. 글만 먼저 보내 보세요.', 'err');
      else {
        toast(err && err.code === 'too_long' ? '메시지가 너무 길어요. 조금 나눠서 보내 주세요.' : '메시지를 보내지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
        if (ta && !ta.value) { ta.value = text; autoGrow(); updateSendBtn(); }
      }
    } finally {
      S.sending = false;
      updateSendBtn();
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
    var dlg = $('#sheet');
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    refreshPhotoSummary(S.settingsView === 'photos');
  }
  function closeSettings() {
    var dlg = $('#sheet');
    if (dlg && dlg.open) { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
    S.openSettings = false;
    S.settingsView = 'main';
  }
  function settingsHTML() {
    var me = S.me;
    var roles = currentRoles();
    var famRows = roles.map(function (r) {
      var mem = memberByRole(r.role);
      var isMe = mem && sameId(mem.id, me.id);
      var init = initialOf(r.role);
      var av = mem
        ? '<div class="avatar" style="background:' + esc(mem.avatar_color || r.avatar_color) + '">' + esc(init) + (mem.online ? '<span class="presence" title="접속 중"></span>' : '') + '</div>'
        : '<div class="avatar ghost">' + esc(init) + '</div>';
      var sub = mem ? '@' + esc(mem.username) : '아직 가입 전';
      var state = mem ? (isMe ? (mem.online ? '접속 중' : '내 계정') : (mem.online ? '접속 중' : '오프라인')) : '빈자리';
      return '<div class="fam-row">' + av +
        '<div class="fam-info"><div class="fam-name">' + esc(r.display_name) + (isMe ? '<span class="me-tag">나</span>' : '') + '</div>' +
        '<div class="fam-sub">' + sub + '</div></div>' +
        '<span class="fam-state' + (mem && mem.online ? ' on' : '') + '">' + esc(state) + '</span></div>';
    }).join('');
    var total = S.photoTotal || { count: 0, bytes: 0 };
    var theme = S.theme || 'system';
    return '<div class="sheet-head"><h2>설정</h2>' +
        '<button class="sheet-close" type="button" data-shact="close" aria-label="설정 닫기">' + SVG_CLOSE + '</button></div>' +
      '<div class="sheet-body">' +
        '<div class="me-card"><div class="avatar" style="background:' + esc(me.avatar_color) + '">' + esc(initialOf(me.role)) + '</div>' +
          '<div><div class="mc-name">' + esc(me.display_name) + '</div><div class="mc-user">@' + esc(me.username) + '</div></div></div>' +
        '<div class="sec"><p class="sec-title">우리 가족</p><div class="box">' + famRows + '</div></div>' +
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
        '<div class="sec"><p class="sec-title">화면 테마</p><div class="box"><div class="theme-seg" role="group" aria-label="화면 테마">' +
          '<button type="button" data-shact="theme" data-v="system" aria-pressed="' + (theme === 'system') + '">기기 설정</button>' +
          '<button type="button" data-shact="theme" data-v="light" aria-pressed="' + (theme === 'light') + '">밝게</button>' +
          '<button type="button" data-shact="theme" data-v="dark" aria-pressed="' + (theme === 'dark') + '">어둡게</button>' +
        '</div></div></div>' +
        '<button class="logout-btn" type="button" data-shact="logout">로그아웃</button>' +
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
    try { await api('/api/auth', { action: 'logout', token: S.token }); } catch (e) {}
    S.token = '';
    S.me = null;
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
    stopPolling();
    closeMenu();
    closeConfirm();
    S.reopenPhotos = false;
    closeLightbox();
    try { var dlg = $('#sheet'); if (dlg && dlg.open) dlg.close(); } catch (e) {}
    S.openSettings = false; S.settingsView = 'main';
    resetChatState();
    renderLogin();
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
    lb.addEventListener('click', function (ev) { if (ev.target === lb) closeLightbox(); });
    lb.addEventListener('close', function () {
      if (S.lightbox) {
        S.lightbox = null;
        var img = $('#lbImg'); if (img) img.removeAttribute('src');
        if (S.reopenPhotos) { S.reopenPhotos = false; openSettings('photos'); }
      }
    });

    // 설정 시트
    var sheet = $('#sheet');
    sheet.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-shact]');
      if (!el) return;
      var act = el.getAttribute('data-shact');
      if (act === 'close') closeSettings();
      else if (act === 'back') { S.settingsView = 'main'; renderSheet(); }
      else if (act === 'goto-photos') { S.settingsView = 'photos'; renderSheet(); refreshPhotoSummary(true); }
      else if (act === 'theme') setTheme(el.getAttribute('data-v'));
      else if (act === 'logout') { closeSettings(); doLogout(); }
      else if (act === 'ph-del') confirmDeletePhoto(el.getAttribute('data-id'));
      else if (act === 'ph-open') {
        S.reopenPhotos = true;
        openLightbox(el.getAttribute('data-id'));
        if (!S.lightbox) S.reopenPhotos = false;
      }
    });
    sheet.addEventListener('submit', function (ev) {
      if (ev.target && ev.target.id === 'pwForm') submitPwForm(ev);
    });
    sheet.addEventListener('close', function () {
      S.openSettings = false;
      S.settingsView = 'main';
      detachToastFrom(sheet);
    });
    sheet.addEventListener('cancel', function () {
      // ESC 로 닫힘 — 기본 동작 유지
    });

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
      if (!document.hidden && S.view === 'chat' && S.token) refresh(false);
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
