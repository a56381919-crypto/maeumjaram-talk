/* 링크 미리보기(OG 메타) — 가족 세션 토큰이 있어야만 동작합니다.
 * 안전 장치:
 *  - HTTPS + 기본 포트만, IP 리터럴·사설/루프백 도메인 금지
 *  - DNS 로 해석한 모든 주소가 공인 IP 인지 확인(리다이렉트 목적지도 매번 검사) — 최대 3회
 *  - 전체 3초 타임아웃 · text/html 만 · HTML 300KB 상한 · 응답 캐시 헤더 · 토큰별 분당 요청 제한
 * 실패해도 클라이언트는 URL 패턴(네이버지도·카카오맵·구글지도·유튜브 등)으로 카드를 그립니다. */
'use strict';

const dns = require('dns');
const net = require('net');
const L = require('./_lib.js');

const MAX_URL_LEN = 2048;
const MAX_HTML_BYTES = 300 * 1024;
const TOTAL_TIMEOUT_MS = 3000;
const DNS_TIMEOUT_MS = 1200;
const MAX_REDIRECTS = 3;
const RATE_WINDOW_MS = 60000;
const RATE_MAX = 40;
const MEMO_TTL_MS = 10 * 60 * 1000;

const memo = new Map();      // url -> { exp, data }
const rate = new Map();      // tokenKey -> [timestamps]

function setHeaders(res, cache) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

function send(res, status, obj, cache) {
  setHeaders(res, cache);
  res.statusCode = status;
  res.end(JSON.stringify(obj));
}

function cleanText(v, max) {
  let s = L.str(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  if (s.length > max) s = s.slice(0, max).trim();
  return s;
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&#x([0-9a-fA-F]+);/g, function (_, h) {
      try { return String.fromCodePoint(parseInt(h, 16)); } catch (e) { return ''; }
    })
    .replace(/&#(\d+);/g, function (_, d) {
      try { return String.fromCodePoint(parseInt(d, 10)); } catch (e) { return ''; }
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}

function stripTags(s) {
  return String(s || '').replace(/<[^>]*>/g, ' ');
}

/* ───── URL · IP 안전 검사 ───── */

function isPublicIPv4(ip) {
  const p = String(ip).split('.').map(Number);
  if (p.length !== 4 || p.some(function (n) { return !Number.isFinite(n) || n < 0 || n > 255 || Math.floor(n) !== n; })) return false;
  const a = p[0], b = p[1], c = p[2];
  if (a === 0 || a === 10 || a === 127) return false;                 // 0/8, 10/8, 127/8
  if (a === 100 && b >= 64 && b <= 127) return false;                 // CGNAT 100.64/10
  if (a === 169 && b === 254) return false;                           // link-local
  if (a === 172 && b >= 16 && b <= 31) return false;                  // 172.16/12
  if (a === 192 && b === 168) return false;                           // 192.168/16
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return false;     // 192.0.0/24, TEST-NET-1
  if (a === 192 && b === 88 && c === 99) return false;                // 6to4 relay anycast
  if (a === 198 && (b === 18 || b === 19)) return false;              // benchmarking
  if (a === 198 && b === 51 && c === 100) return false;               // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return false;                // TEST-NET-3
  if (a >= 224) return false;                                         // multicast, reserved, broadcast
  return true;
}

function isPublicIPv6(ip) {
  let s = String(ip || '').toLowerCase().split('%')[0];
  if (!s) return false;
  if (s === '::' || s === '::1' || s === '0:0:0:0:0:0:0:0' || s === '0:0:0:0:0:0:0:1') return false;
  const mapped = s.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPublicIPv4(mapped[1]);
  if (s.indexOf('::ffff:') === 0) return false;                       // IPv4-mapped 16진 표기
  if (/^f[cd]/.test(s)) return false;                                 // fc00::/7 ULA
  if (/^fe[89ab]/.test(s)) return false;                              // fe80::/10 link-local
  if (/^ff/.test(s)) return false;                                    // multicast
  if (s.indexOf('2001:db8:') === 0) return false;                     // documentation
  if (s.indexOf('64:ff9b:') === 0) return false;                      // NAT64
  if (s.indexOf('2001:0:') === 0 || s.indexOf('2002:') === 0) return false; // Teredo, 6to4
  if (s.indexOf('100::') === 0) return false;                         // discard-only
  return true;
}

function isPublicIp(ip) {
  const fam = net.isIP(ip);
  if (fam === 4) return isPublicIPv4(ip);
  if (fam === 6) return isPublicIPv6(ip);
  return false;
}

function hostBlocked(host) {
  if (!host || host.length > 253) return true;
  if (net.isIP(host) !== 0) return true;                              // IP 리터럴 금지
  if (host.indexOf('.') < 0) return true;                             // 단일 라벨(localhost, intranet 등)
  if (/(^|\.)(localhost|local|internal|home\.arpa|lan|intranet|corp|priv)$/.test(host)) return true;
  return false;
}

function urlSafe(u) {
  if (!u) return false;
  try {
    if (u.protocol !== 'https:') return false;                        // HTTPS 만
    if (u.username || u.password) return false;
    if (u.port && u.port !== '443') return false;
    const host = String(u.hostname || '').toLowerCase().replace(/\.$/, '');
    if (hostBlocked(host)) return false;
    return true;
  } catch (e) { return false; }
}

function parseTarget(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s || s.length > MAX_URL_LEN) return null;
  let u;
  try { u = new URL(s); } catch (e) { return null; }
  return urlSafe(u) ? u : null;
}

function withTimeout(p, ms) {
  return new Promise(function (resolve, reject) {
    let done = false;
    const t = setTimeout(function () { if (!done) { done = true; reject(new Error('timeout')); } }, ms);
    Promise.resolve(p).then(function (v) {
      if (done) return; done = true; clearTimeout(t); resolve(v);
    }, function (e) {
      if (done) return; done = true; clearTimeout(t); reject(e);
    });
  });
}

async function resolvePublicHost(u) {
  const host = String(u.hostname || '').toLowerCase().replace(/\.$/, '');
  if (hostBlocked(host)) throw new Error('blocked_host');
  let list;
  try {
    list = await withTimeout(dns.promises.lookup(host, { all: true, verbatim: true }), DNS_TIMEOUT_MS);
  } catch (e) { throw new Error('dns_failed'); }
  if (!Array.isArray(list) || !list.length) throw new Error('dns_empty');
  for (const a of list) {
    if (!a || !isPublicIp(a.address)) throw new Error('blocked_ip');
  }
  return list;
}

function readCapped(res, maxBytes) {
  return (async function () {
    if (!res.body || typeof res.body.getReader !== 'function') {
      const t = await res.text();
      return String(t || '').slice(0, maxBytes);
    }
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (total < maxBytes) {
        const r = await reader.read();
        if (r.done) break;
        const v = r.value;
        if (!v || !v.byteLength) continue;
        const take = Math.min(v.byteLength, maxBytes - total);
        chunks.push(take === v.byteLength ? v : v.subarray(0, take));
        total += take;
        if (take < v.byteLength) break;
      }
    } finally {
      try { await reader.cancel(); } catch (e) {}
    }
    const buf = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
    return new TextDecoder('utf-8', { fatal: false }).decode(buf);
  })();
}

async function fetchPreviewHtml(target) {
  const ac = new AbortController();
  const timer = setTimeout(function () { try { ac.abort(); } catch (e) {} }, TOTAL_TIMEOUT_MS);
  let current = target;
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (!urlSafe(current)) return null;
      await resolvePublicHost(current);
      const res = await fetch(current.href, {
        method: 'GET',
        redirect: 'manual',
        signal: ac.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; MaeumJaramTalkLinkPreview/1.0)',
          'Accept': 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
          'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.7'
        }
      });
      if (res.status === 301 || res.status === 302 || res.status === 303 || res.status === 307 || res.status === 308) {
        const loc = res.headers.get('location');
        try { if (res.body && res.body.cancel) res.body.cancel(); } catch (e) {}
        if (!loc || hop === MAX_REDIRECTS) return null;
        let next;
        try { next = new URL(loc, current); } catch (e) { return null; }
        current = next;
        continue;
      }
      if (res.status < 200 || res.status >= 300) {
        try { if (res.body && res.body.cancel) res.body.cancel(); } catch (e) {}
        return null;
      }
      const ct = String(res.headers.get('content-type') || '').toLowerCase();
      if (ct.indexOf('text/html') < 0 && ct.indexOf('application/xhtml+xml') < 0) {
        try { if (res.body && res.body.cancel) res.body.cancel(); } catch (e) {}
        return null;
      }
      const html = await readCapped(res, MAX_HTML_BYTES);
      return { html: html, finalUrl: current.href };
    }
    return null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* ───── HTML 메타 파싱 ───── */

function parseAttrs(tag) {
  const out = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m;
  while ((m = re.exec(tag))) {
    const k = m[1].toLowerCase();
    const v = m[2] != null ? m[2] : (m[3] != null ? m[3] : (m[4] != null ? m[4] : ''));
    if (!(k in out)) out[k] = decodeEntities(v);
  }
  return out;
}

function parseMeta(html) {
  const src = String(html || '');
  let title = '', desc = '', image = '', siteName = '';
  const og = {};
  const metaRe = /<meta\b[^>]*>/gi;
  let m;
  let count = 0;
  while ((m = metaRe.exec(src)) && count < 600) {
    count++;
    const a = parseAttrs(m[0]);
    const key = String(a.property || a.name || '').toLowerCase().trim();
    const val = String(a.content || '').trim();
    if (!key || !val) continue;
    if (!(key in og)) og[key] = val;
  }
  title = og['og:title'] || og['twitter:title'] || '';
  desc = og['og:description'] || og['twitter:description'] || og['description'] || '';
  image = og['og:image'] || og['og:image:secure_url'] || og['twitter:image'] || '';
  siteName = og['og:site_name'] || '';
  const tm = src.match(/<title\b[^>]*>([\s\S]{0,800}?)<\/title>/i);
  if (tm) {
    const tt = decodeEntities(stripTags(tm[1])).replace(/\s+/g, ' ').trim();
    if (!title && tt) title = tt;
  }
  let img = '';
  if (image) {
    try {
      const iu = new URL(image);
      if (iu.protocol === 'https:') img = iu.href;
    } catch (e) { img = ''; }
  }
  return {
    title: cleanText(title, 140),
    description: cleanText(desc, 240),
    image: img,
    site_name: cleanText(siteName, 60)
  };
}

/* ───── 요청 제한 ───── */

function allowRate(tokenKey) {
  const now = Date.now();
  let arr = rate.get(tokenKey) || [];
  arr = arr.filter(function (t) { return now - t < RATE_WINDOW_MS; });
  if (arr.length >= RATE_MAX) { rate.set(tokenKey, arr); return false; }
  arr.push(now);
  rate.set(tokenKey, arr);
  if (rate.size > 500) {
    // 오래된 키 정리
    for (const k of rate.keys()) {
      if (rate.size <= 400) break;
      rate.delete(k);
    }
  }
  return true;
}

function memoGet(url) {
  const hit = memo.get(url);
  if (!hit) return null;
  if (hit.exp < Date.now()) { memo.delete(url); return null; }
  return hit.data;
}

function memoSet(url, data) {
  if (memo.size > 300) {
    const first = memo.keys().next();
    if (!first.done) memo.delete(first.value);
  }
  memo.set(url, { exp: Date.now() + MEMO_TTL_MS, data: data });
}

/* ───── 핸들러 ───── */

module.exports = async function (req, res) {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return send(res, 405, { ok: false, code: 'method_not_allowed' });
    }
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
    if (!body || typeof body !== 'object' || Array.isArray(body)) body = {};

    const token = L.str(body.token).slice(0, 200);
    if (!token) return send(res, 200, { ok: false, code: 'unauthorized' });

    let me = null;
    try { me = await L.rpc('mt_auth_me', { p_token: token }); } catch (e) { me = null; }
    if (!me || !me.ok || !me.member) return send(res, 200, { ok: false, code: 'unauthorized' });

    const tokenKey = token.slice(-16) + ':' + token.length;
    if (!allowRate(tokenKey)) return send(res, 429, { ok: false, code: 'rate_limited' });

    const u = parseTarget(body.url);
    if (!u) return send(res, 200, { ok: false, code: 'bad_url' });

    const cached = memoGet(u.href);
    if (cached) {
      return send(res, 200, cached, 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800');
    }

    const fetched = await fetchPreviewHtml(u);
    if (!fetched || !fetched.html) {
      return send(res, 200, { ok: false, code: 'no_preview' });
    }
    const meta = parseMeta(fetched.html);
    if (!meta.title && !meta.description) {
      return send(res, 200, { ok: false, code: 'no_meta' });
    }
    const out = {
      ok: true,
      url: fetched.finalUrl,
      domain: cleanText(u.hostname.toLowerCase().replace(/^www\./, ''), 80),
      title: meta.title,
      description: meta.description,
      image: meta.image,
      site_name: meta.site_name
    };
    memoSet(u.href, out);
    return send(res, 200, out, 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800');
  } catch (e) {
    return send(res, 502, { ok: false, code: 'server_error' });
  }
};

/* 테스트용 내부 도우미 (Vercel 함수에서는 export 되지 않는 것과 같음 — CommonJS exports 는 함수뿐) */
module.exports._internal = {
  isPublicIPv4: isPublicIPv4,
  isPublicIPv6: isPublicIPv6,
  isPublicIp: isPublicIp,
  hostBlocked: hostBlocked,
  urlSafe: urlSafe,
  parseTarget: parseTarget,
  parseMeta: parseMeta,
  decodeEntities: decodeEntities,
  cleanText: cleanText,
  readCapped: readCapped
};
