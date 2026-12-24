/* 가족 단톡방 — 상태 목록·보내기·삭제·사진 삭제·이모지 반응·공지 고정·사진함
 * 사진 파일은 비공개 버킷 mt-chat-photos 에만 두고, 서명 URL(6시간)로만 보여 줍니다.
 * 메시지·사진을 지울 때는 DB 정리와 함께 Storage 의 실제 파일도 지웁니다. */
'use strict';

const crypto = require('crypto');
const L = require('./_lib.js');
const P = require('./_push.js');

const PHOTO_PATH_RE = /^mt-[0-9a-f-]{36}-[a-z0-9]{4,24}\.jpg$/;
// 프로필 사진은 avatars/{member_id}-{slug}.jpg — 사진함(일반 채팅 사진)에는 섞이지 않는다.
const AVATAR_PATH_RE = /^avatars\/[0-9a-f-]{36}-[a-z0-9]{4,24}\.jpg$/;
const MAX_AVATAR_BYTES = 1048576; // 1MB (256×256 JPEG 는 보통 15~30KB)

function newSlug() {
  return Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
}

function intId(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0 || Math.floor(n) !== n) return null;
  return n;
}

module.exports = L.handle(async function (body) {
  const action = L.str(body.action);
  const token = L.str(body.token).slice(0, 200);

  if (action === 'list') {
    if (!token) return { ok: false, code: 'unauthorized' };
    return await L.rpc('mt_chat_list', { p_token: token });
  }

  if (action === 'send') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const text = L.str(body.body).slice(0, 4000);
    const photoPath = L.str(body.photo_path).trim();
    const args = { p_token: token, p_body: text };
    if (photoPath) {
      args.p_photo_path = photoPath;
      const w = Number(body.photo_w);
      const h = Number(body.photo_h);
      if (Number.isFinite(w) && w > 0) args.p_photo_w = Math.round(w);
      if (Number.isFinite(h) && h > 0) args.p_photo_h = Math.round(h);
    }
    // 답장(인용): 원본 메시지 id (없으면 null)
    const replyRaw = body.reply_to_id;
    if (replyRaw != null && replyRaw !== '') {
      const rn = Number(replyRaw);
      if (Number.isFinite(rn) && rn > 0 && Math.floor(rn) === rn) args.p_reply_to_id = rn;
    }
    const out = await L.rpc('mt_chat_send', args);
    // 저장에 성공한 새 메시지는 보낸 사람을 뺀 가족 기기로 푸시한다.
    // 푸시 발송 실패는 메시지 전송 결과에 영향을 주지 않는다.
    if (out && out.ok && out.message) {
      try {
        await P.notifyNewMessage(token, out.message);
      } catch (e) { /* 푸시 실패는 조용히 넘어간다 */ }
    }
    return out;
  }

  if (action === 'delete') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const id = intId(body.id);
    if (!id) return { ok: false, code: 'bad_request' };
    const out = await L.rpc('mt_chat_delete', { p_token: token, p_id: id });
    if (out && out.ok && out.photo_path) {
      try {
        await L.storageDelete(out.photo_path);
        out.photo_deleted = true;
      } catch (e) {
        out.photo_deleted = false;
      }
    }
    return out;
  }

  if (action === 'delete_photo') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const id = intId(body.id);
    if (!id) return { ok: false, code: 'bad_request' };
    const out = await L.rpc('mt_chat_delete_photo', { p_token: token, p_id: id });
    if (out && out.ok && out.photo_path) {
      try {
        await L.storageDelete(out.photo_path);
        out.photo_deleted = true;
      } catch (e) {
        out.photo_deleted = false;
      }
    }
    return out;
  }

  if (action === 'react') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const id = intId(body.id);
    if (!id) return { ok: false, code: 'bad_request' };
    return await L.rpc('mt_chat_react', { p_token: token, p_id: id, p_emoji: L.str(body.emoji).slice(0, 16) });
  }

  if (action === 'pin') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const pin = L.bool(body.pin);
    const id = pin ? intId(body.id) : (body.id == null || body.id === '' ? null : intId(body.id));
    if (pin && !id) return { ok: false, code: 'bad_request' };
    return await L.rpc('mt_chat_pin', { p_token: token, p_id: id, p_pin: pin });
  }

  // 공지 직접 작성·수정·해제 (빈 text 는 해제)
  if (action === 'notice') {
    if (!token) return { ok: false, code: 'unauthorized' };
    return await L.rpc('mt_set_notice', { p_token: token, p_text: L.str(body.text).slice(0, 600) });
  }

  // 전체 대화 삭제 (엄마 전용 — 서버 RPC 가 role 검증). DB 를 먼저 비우고
  // 채팅 사진(mt-chat-photos, avatars/ 제외)을 Storage 에서도 실제로 지운다.
  if (action === 'delete_all') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const out = await L.rpc('mt_chat_delete_all', { p_token: token });
    if (out && out.ok) {
      const paths = [];
      function addPath(raw) {
        const s = L.str(raw);
        if (PHOTO_PATH_RE.test(s) && paths.indexOf(s) < 0) paths.push(s);
      }
      (out.photo_paths || []).forEach(addPath);
      let listed = {};
      try { listed = await L.storageListAll(); } catch (e) { listed = {}; }
      Object.keys(listed).forEach(function (p) {
        if (p.indexOf('avatars/') === 0 || p === 'avatars') return;
        addPath(p);
      });
      try {
        const r = await L.storageDeleteMany(paths);
        out.photos_deleted = r.deleted;
        out.photos_failed = r.failed;
      } catch (e) {
        out.photos_deleted = 0;
        out.photos_failed = paths.length;
      }
      delete out.photo_paths;
    }
    return out;
  }

  // 가족 일정 (가족 모두가 함께 보고 추가·수정·삭제)
  if (action === 'events') {
    if (!token) return { ok: false, code: 'unauthorized' };
    return await L.rpc('mt_events_list', { p_token: token });
  }

  if (action === 'event_save') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const args = {
      p_token: token,
      p_title: L.str(body.title).slice(0, 200),
      p_event_date: L.str(body.event_date).slice(0, 20),
      p_start_time: L.str(body.start_time).slice(0, 10) || null,
      p_end_time: L.str(body.end_time).slice(0, 10) || null,
      p_memo: L.str(body.memo).slice(0, 600)
    };
    const id = intId(body.id);
    if (id) args.p_id = id;
    return await L.rpc('mt_event_upsert', args);
  }

  if (action === 'event_delete') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const id = intId(body.id);
    if (!id) return { ok: false, code: 'bad_request' };
    return await L.rpc('mt_event_delete', { p_token: token, p_id: id });
  }

  if (action === 'photo_upload_url') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const me = await L.rpc('mt_auth_me', { p_token: token });
    if (!me || !me.ok || !me.member) return { ok: false, code: 'unauthorized' };
    const size = Number(body.size);
    const mime = L.str(body.mime).toLowerCase() || 'image/jpeg';
    if (mime !== 'image/jpeg') return { ok: false, code: 'bad_type' };
    if (!Number.isFinite(size) || size <= 0) return { ok: false, code: 'bad_size' };
    if (size > L.MAX_PHOTO_BYTES) return { ok: false, code: 'too_large' };
    const path = 'mt-' + me.member.id + '-' + newSlug() + '.jpg';
    let up;
    try {
      up = await L.storageSignedUploadUrl(path);
    } catch (e) {
      return { ok: false, code: 'sign_failed' };
    }
    return { ok: true, upload_url: up.uploadUrl, path: path, max_bytes: L.MAX_PHOTO_BYTES };
  }

  if (action === 'photo_urls') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const me = await L.rpc('mt_auth_me', { p_token: token });
    if (!me || !me.ok) return { ok: false, code: 'unauthorized' };
    const raw = Array.isArray(body.paths) ? body.paths : [];
    const paths = [];
    raw.slice(0, 80).forEach(function (p) {
      const s = L.str(p);
      if ((PHOTO_PATH_RE.test(s) || AVATAR_PATH_RE.test(s)) && paths.indexOf(s) < 0) paths.push(s);
    });
    const urls = await L.storageSignUrls(paths, L.PHOTO_SIGN_TTL_SEC);
    return { ok: true, urls: urls, expires_in: L.PHOTO_SIGN_TTL_SEC };
  }

  // ── 커스텀: 단톡방 이름 · 내 이름 · 배경색 · 프로필 사진 ─────────────────────
  if (action === 'room_name') {
    if (!token) return { ok: false, code: 'unauthorized' };
    return await L.rpc('mt_set_room_name', { p_token: token, p_name: L.str(body.name).slice(0, 60) });
  }

  if (action === 'my_name') {
    if (!token) return { ok: false, code: 'unauthorized' };
    return await L.rpc('mt_set_my_name', { p_token: token, p_name: L.str(body.name).slice(0, 60) });
  }

  if (action === 'chat_bg') {
    if (!token) return { ok: false, code: 'unauthorized' };
    return await L.rpc('mt_set_chat_bg', { p_token: token, p_bg: L.str(body.bg).slice(0, 20) });
  }

  if (action === 'avatar_upload_url') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const me = await L.rpc('mt_auth_me', { p_token: token });
    if (!me || !me.ok || !me.member) return { ok: false, code: 'unauthorized' };
    const size = Number(body.size);
    const mime = L.str(body.mime).toLowerCase() || 'image/jpeg';
    if (mime !== 'image/jpeg') return { ok: false, code: 'bad_type' };
    if (!Number.isFinite(size) || size <= 0) return { ok: false, code: 'bad_size' };
    if (size > MAX_AVATAR_BYTES) return { ok: false, code: 'too_large' };
    const path = 'avatars/' + me.member.id + '-' + newSlug() + '.jpg';
    let up;
    try {
      up = await L.storageSignedUploadUrl(path);
    } catch (e) {
      return { ok: false, code: 'sign_failed' };
    }
    return { ok: true, upload_url: up.uploadUrl, path: path, max_bytes: MAX_AVATAR_BYTES };
  }

  if (action === 'avatar_set' || action === 'avatar_remove') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const path = action === 'avatar_remove' ? null : L.str(body.path).trim();
    if (action === 'avatar_set' && !AVATAR_PATH_RE.test(path)) return { ok: false, code: 'bad_avatar' };
    const out = await L.rpc('mt_set_avatar', { p_token: token, p_path: path });
    if (out && out.ok && out.old_avatar_path && out.old_avatar_path !== out.avatar_path) {
      try {
        await L.storageDelete(out.old_avatar_path);
        out.old_avatar_deleted = true;
      } catch (e) {
        out.old_avatar_deleted = false;
      }
    }
    return out;
  }

  if (action === 'photos') {
    if (!token) return { ok: false, code: 'unauthorized' };
    const info = await L.rpc('mt_photos_list', { p_token: token });
    if (!info || !info.ok) return info || { ok: false, code: 'unauthorized' };
    let sizes = {};
    try { sizes = await L.storageListAll(); } catch (e) { sizes = {}; }
    let bytes = 0;
    const photos = (info.photos || []).map(function (p) {
      const meta = sizes[p.photo_path] || null;
      const size = meta ? Number(meta.size) || 0 : 0;
      bytes += size;
      return Object.assign({}, p, { size: size });
    });
    return { ok: true, photos: photos, total: { count: photos.length, bytes: bytes } };
  }

  return { ok: false, code: 'bad_action' };
});
