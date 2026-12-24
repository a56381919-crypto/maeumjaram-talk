/* 공용 도우미 — Vercel 서버리스 함수 전용 (환경변수는 서버에만 있고 클라이언트에 노출되지 않습니다) */
'use strict';

const SB = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
const BUCKET = 'mt-chat-photos';
const MAX_PHOTO_BYTES = 5242880; // 5MB (버킷 한도)
const PHOTO_SIGN_TTL_SEC = 21600; // 사진 보기 서명 URL 6시간

function readBody(req) {
  let b = req.body;
  if (typeof b === 'string') {
    try { b = JSON.parse(b); } catch (e) { b = null; }
  }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return {};
  return b;
}

function json(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

function str(v) {
  return typeof v === 'string' ? v : (v == null ? '' : String(v));
}

function bool(v) {
  return v === true;
}

async function rpc(name, args) {
  if (!SB || !KEY) {
    const e = new Error('missing_env');
    e.status = 500;
    throw e;
  }
  const r = await fetch(SB + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: {
      apikey: KEY,
      Authorization: 'Bearer ' + KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(args || {})
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
  if (!r.ok) {
    const e = new Error('rpc_failed');
    e.status = r.status;
    e.detail = text.slice(0, 300);
    throw e;
  }
  return data;
}

function sbHeaders(extra) {
  return Object.assign({
    apikey: KEY,
    Authorization: 'Bearer ' + KEY,
    'Content-Type': 'application/json'
  }, extra || {});
}

function encPath(path) {
  return String(path).split('/').map(encodeURIComponent).join('/');
}

async function storageSignUrl(path, expiresIn) {
  const r = await fetch(SB + '/storage/v1/object/sign/' + BUCKET + '/' + encPath(path), {
    method: 'POST',
    headers: sbHeaders(),
    body: JSON.stringify({ expiresIn: expiresIn })
  });
  const text = await r.text();
  let d = null;
  try { d = JSON.parse(text); } catch (e) { d = null; }
  if (!r.ok || !d || !d.signedURL) {
    const e = new Error('storage_sign_failed');
    e.status = r.status;
    e.detail = text.slice(0, 300);
    throw e;
  }
  return SB + '/storage/v1' + d.signedURL;
}

// 여러 장 한 번에 서명 (실패하면 한 장씩)
async function storageSignUrls(paths, expiresIn) {
  const out = {};
  if (!paths || !paths.length) return out;
  try {
    const r = await fetch(SB + '/storage/v1/object/sign/' + BUCKET, {
      method: 'POST',
      headers: sbHeaders(),
      body: JSON.stringify({ expiresIn: expiresIn, paths: paths })
    });
    const text = await r.text();
    let d = null;
    try { d = JSON.parse(text); } catch (e) { d = null; }
    if (r.ok && Array.isArray(d)) {
      let okAny = false;
      d.forEach(function (item) {
        if (item && item.path && item.signedURL) {
          out[item.path] = SB + '/storage/v1' + item.signedURL;
          okAny = true;
        }
      });
      if (okAny || d.length === 0) return out;
    }
  } catch (e) { /* 한 장씩 재시도 */ }
  for (const p of paths) {
    try { out[p] = await storageSignUrl(p, expiresIn); } catch (e) { /* 이 사진은 건너뜀 */ }
  }
  return out;
}

async function storageSignedUploadUrl(path) {
  const r = await fetch(SB + '/storage/v1/object/upload/sign/' + BUCKET + '/' + encPath(path), {
    method: 'POST',
    headers: sbHeaders(),
    body: '{}'
  });
  const text = await r.text();
  let d = null;
  try { d = JSON.parse(text); } catch (e) { d = null; }
  if (!r.ok || !d || !d.url) {
    const e = new Error('storage_upload_sign_failed');
    e.status = r.status;
    e.detail = text.slice(0, 300);
    throw e;
  }
  return { uploadUrl: SB + '/storage/v1' + d.url, token: d.token || null };
}

async function storageDelete(path) {
  if (!path) return false;
  const r = await fetch(SB + '/storage/v1/object/' + BUCKET, {
    method: 'DELETE',
    headers: sbHeaders(),
    body: JSON.stringify({ prefixes: [path] })
  });
  if (!r.ok) {
    const text = await r.text().catch(function () { return ''; });
    const e = new Error('storage_delete_failed');
    e.status = r.status;
    e.detail = text.slice(0, 300);
    throw e;
  }
  return true;
}

// 여러 파일 한 번에 삭제(100개씩 묶어서, 실패하면 한 장씩 재시도).
// 프로필 사진(avatars/…)은 절대 지우지 않는다.
async function storageDeleteMany(paths) {
  const out = { deleted: 0, failed: 0 };
  const list = (Array.isArray(paths) ? paths : []).filter(function (p) {
    return typeof p === 'string' && p && p.indexOf('avatars/') !== 0 && p !== 'avatars';
  });
  if (!list.length) return out;
  const chunk = 100;
  for (let i = 0; i < list.length; i += chunk) {
    const part = list.slice(i, i + chunk);
    let ok = false;
    try {
      const r = await fetch(SB + '/storage/v1/object/' + BUCKET, {
        method: 'DELETE',
        headers: sbHeaders(),
        body: JSON.stringify({ prefixes: part })
      });
      if (r.ok) ok = true;
    } catch (e) { ok = false; }
    if (ok) { out.deleted += part.length; continue; }
    for (const p of part) {
      try { if (await storageDelete(p)) out.deleted++; else out.failed++; }
      catch (e) { out.failed++; }
    }
  }
  return out;
}

// 버킷 전체 객체 목록(이름 → 크기, 만들어진 시각)
async function storageListAll() {
  const out = {};
  let offset = 0;
  const limit = 1000;
  for (let guard = 0; guard < 20; guard++) {
    const r = await fetch(SB + '/storage/v1/object/list/' + BUCKET, {
      method: 'POST',
      headers: sbHeaders(),
      body: JSON.stringify({ prefix: '', limit: limit, offset: offset, sortBy: { column: 'name', order: 'asc' } })
    });
    const text = await r.text();
    let d = null;
    try { d = JSON.parse(text); } catch (e) { d = null; }
    if (!r.ok || !Array.isArray(d)) {
      const e = new Error('storage_list_failed');
      e.status = r.status;
      e.detail = text.slice(0, 300);
      throw e;
    }
    d.forEach(function (o) {
      if (!o || !o.name || o.id == null) return;
      const meta = o.metadata || {};
      out[o.name] = {
        size: Number(meta.size) || 0,
        created_at: o.created_at || null,
        mimetype: meta.mimetype || ''
      };
    });
    if (d.length < limit) break;
    offset += limit;
  }
  return out;
}

function handle(fn) {
  return async function (req, res) {
    try {
      if (req.method !== 'POST') {
        return json(res, 405, { ok: false, code: 'method_not_allowed' });
      }
      const body = readBody(req);
      const out = await fn(body, req);
      return json(res, 200, out);
    } catch (e) {
      const detail = e && e.detail ? e.detail : (e && e.message ? e.message : 'error');
      return json(res, 502, { ok: false, code: 'server_error', detail: String(detail).slice(0, 200) });
    }
  };
}

module.exports = {
  SB: SB, KEY: KEY, BUCKET: BUCKET,
  MAX_PHOTO_BYTES: MAX_PHOTO_BYTES, PHOTO_SIGN_TTL_SEC: PHOTO_SIGN_TTL_SEC,
  readBody: readBody, json: json, str: str, bool: bool, rpc: rpc,
  storageSignUrl: storageSignUrl, storageSignUrls: storageSignUrls,
  storageSignedUploadUrl: storageSignedUploadUrl, storageDelete: storageDelete,
  storageDeleteMany: storageDeleteMany,
  storageListAll: storageListAll, handle: handle
};
