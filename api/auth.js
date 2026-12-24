/* 가족 계정 — 역할별 가입(역할당 1계정)·로그인·로그아웃·세션 확인·비밀번호 변경
 * 비밀번호는 Postgres(pgcrypto bcrypt)에서만 해시하고, 세션 토큰은 SHA-256 해시로만 저장합니다. */
'use strict';

const L = require('./_lib.js');

module.exports = L.handle(async function (body) {
  const action = L.str(body.action);
  const token = L.str(body.token).slice(0, 200);

  if (action === 'roles') {
    return await L.rpc('mt_roles', {});
  }
  if (action === 'signup') {
    const role = L.str(body.role).slice(0, 20);
    const username = L.str(body.username).slice(0, 60);
    const password = L.str(body.password).slice(0, 200);
    if (!role || !username || !password) return { ok: false, code: 'bad_request' };
    return await L.rpc('mt_auth_signup', { p_role: role, p_username: username, p_password: password });
  }
  if (action === 'login') {
    const username = L.str(body.username).slice(0, 60);
    const password = L.str(body.password).slice(0, 200);
    if (!username || !password) return { ok: false, code: 'bad_request' };
    return await L.rpc('mt_auth_login', { p_username: username, p_password: password });
  }
  if (action === 'logout') {
    if (token) {
      // 이 기기의 푸시 구독도 함께 해제한다(다른 계정으로 로그인했을 때 알림이 섞이지 않도록)
      const endpoint = L.str(body.endpoint).slice(0, 1024);
      await L.rpc('mt_auth_logout', { p_token: token, p_endpoint: endpoint || null });
    }
    return { ok: true };
  }
  if (action === 'me') {
    if (!token) return { ok: false, code: 'unauthorized' };
    return await L.rpc('mt_auth_me', { p_token: token });
  }
  if (action === 'change_password') {
    const oldPassword = L.str(body.oldPassword).slice(0, 200);
    const newPassword = L.str(body.newPassword).slice(0, 200);
    if (!token) return { ok: false, code: 'unauthorized' };
    if (!oldPassword || !newPassword) return { ok: false, code: 'bad_password' };
    return await L.rpc('mt_change_password', { p_token: token, p_old: oldPassword, p_new: newPassword });
  }
  return { ok: false, code: 'bad_action' };
});
