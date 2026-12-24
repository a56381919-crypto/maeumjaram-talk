-- 마음자람 톡 · 가족 단톡방 Supabase 스키마
-- 기존 테이블(함께챌린지·study_*, 마음자람홈스쿨·hy_*)과 완전히 분리된 mt_ 접두사 테이블만 만든다.
-- 모든 접근은 Vercel 서버리스 함수(service_role)에서만 하고, anon/authenticated 는 아무 권한도 주지 않는다.
-- 재실행해도 안전(idempotent).

-- 0. 확장 ---------------------------------------------------------------------
create extension if not exists pgcrypto with schema extensions;

-- 1. 가족 구성원 (역할당 1계정: mom·dad·hamin·hayul) ---------------------------
create table if not exists public.mt_members (
  id uuid primary key default gen_random_uuid(),
  role text not null unique check (role in ('mom','dad','hamin','hayul')),
  display_name text not null,
  username text not null unique,
  password_hash text not null,
  avatar_color text not null default '#6FC2A0',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. 로그인 세션 (토큰은 SHA-256 해시로만 저장) -------------------------------
create table if not exists public.mt_sessions (
  token_hash text primary key,
  member_id uuid not null references public.mt_members(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists mt_sessions_member_idx on public.mt_sessions (member_id);

-- 3. 가족 단톡방 메시지 -------------------------------------------------------
create table if not exists public.mt_messages (
  id bigserial primary key,
  member_id uuid not null references public.mt_members(id) on delete cascade,
  body text not null default '',
  photo_path text,
  photo_w int,
  photo_h int,
  reactions jsonb not null default '{}'::jsonb,
  deleted boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists mt_messages_created_idx on public.mt_messages (created_at, id);
create index if not exists mt_messages_member_idx on public.mt_messages (member_id);

-- 4. 단톡방 설정 (한 줄: 상단 공지 1개) ---------------------------------------
create table if not exists public.mt_settings (
  id int primary key default 1 check (id = 1),
  pinned_message_id bigint,
  pinned_by_role text,
  pinned_at timestamptz,
  updated_at timestamptz not null default now()
);
insert into public.mt_settings (id) values (1) on conflict (id) do nothing;

-- 5. RLS + 권한: anon/authenticated 전부 차단, service_role 만 -----------------
alter table public.mt_members enable row level security;
alter table public.mt_sessions enable row level security;
alter table public.mt_messages enable row level security;
alter table public.mt_settings enable row level security;

revoke all on public.mt_members from anon, authenticated;
revoke all on public.mt_sessions from anon, authenticated;
revoke all on public.mt_messages from anon, authenticated;
revoke all on public.mt_settings from anon, authenticated;

grant usage on schema public to service_role;
grant all on public.mt_members to service_role;
grant all on public.mt_sessions to service_role;
grant all on public.mt_messages to service_role;
grant all on public.mt_settings to service_role;
grant usage, select on sequence public.mt_messages_id_seq to service_role;

-- 6. 공용 도우미 -------------------------------------------------------------
-- 세션 토큰 → 구성원 id (없거나 만료면 null), last_seen_at 갱신
create or replace function public.mt_auth_member(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_hash text := encode(extensions.digest(coalesce(btrim(p_token), ''), 'sha256'), 'hex');
begin
  if p_token is null or length(btrim(p_token)) < 32 then return null; end if;
  select s.member_id into v_id
    from public.mt_sessions s
   where s.token_hash = v_hash and s.expires_at > now();
  if v_id is null then return null; end if;
  update public.mt_sessions set last_seen_at = now() where token_hash = v_hash;
  return v_id;
end $$;

create or replace function public.mt_member_json(p_m public.mt_members)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'id', p_m.id, 'role', p_m.role, 'display_name', p_m.display_name,
    'username', p_m.username, 'avatar_color', p_m.avatar_color
  );
$$;

create or replace function public.mt_roles_json()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'role', r.role, 'display_name', r.name, 'avatar_color', r.color,
           'taken', exists (select 1 from public.mt_members m where m.role = r.role)
         ) order by r.ord), '[]'::jsonb)
    from (values
      ('mom','엄마','#6FC2A0',1),
      ('dad','아빠','#4E9E8A',2),
      ('hamin','하민','#9CCB7E',3),
      ('hayul','하율','#F0C76E',4)
    ) as r(role, name, color, ord);
$$;

create or replace function public.mt_message_json(p_id bigint, p_mid uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', m.id,
    'role', mb.role,
    'display_name', mb.display_name,
    'avatar_color', mb.avatar_color,
    'body', case when m.deleted then '' else m.body end,
    'photo_path', case when m.deleted then null else m.photo_path end,
    'photo_w', case when m.deleted then null else m.photo_w end,
    'photo_h', case when m.deleted then null else m.photo_h end,
    'reactions', case when m.deleted then '{}'::jsonb else m.reactions end,
    'deleted', m.deleted,
    'created_at', m.created_at,
    'mine', (m.member_id = p_mid)
  )
  from public.mt_messages m
  join public.mt_members mb on mb.id = m.member_id
  where m.id = p_id;
$$;

-- 7. 가입 가능한 역할 목록 ----------------------------------------------------
create or replace function public.mt_roles()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('ok', true, 'roles', public.mt_roles_json());
$$;

-- 8. 회원가입 · 로그인 · 로그아웃 · 세션 확인 · 비밀번호 변경 ------------------
create or replace function public.mt_auth_signup(p_role text, p_username text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_role text := lower(btrim(coalesce(p_role, '')));
  v_name text := lower(btrim(coalesce(p_username, '')));
  v_pw text := coalesce(p_password, '');
  v_m public.mt_members;
  v_token text;
  v_exp timestamptz := now() + interval '60 days';
begin
  if v_role not in ('mom','dad','hamin','hayul') then
    return jsonb_build_object('ok', false, 'code', 'bad_role');
  end if;
  if v_name !~ '^[가-힣a-z0-9]{2,20}$' then
    return jsonb_build_object('ok', false, 'code', 'bad_username');
  end if;
  if length(v_pw) < 4 or length(v_pw) > 100 then
    return jsonb_build_object('ok', false, 'code', 'bad_password');
  end if;
  if exists (select 1 from public.mt_members where role = v_role) then
    return jsonb_build_object('ok', false, 'code', 'role_taken');
  end if;
  if exists (select 1 from public.mt_members where username = v_name) then
    return jsonb_build_object('ok', false, 'code', 'username_taken');
  end if;

  insert into public.mt_members (role, display_name, username, password_hash, avatar_color)
  select v_role, r.name, v_name, extensions.crypt(v_pw, extensions.gen_salt('bf', 10)), r.color
    from (values
      ('mom','엄마','#6FC2A0'),
      ('dad','아빠','#4E9E8A'),
      ('hamin','하민','#9CCB7E'),
      ('hayul','하율','#F0C76E')
    ) as r(role, name, color)
   where r.role = v_role
  on conflict do nothing
  returning * into v_m;

  if v_m.id is null then
    if exists (select 1 from public.mt_members where role = v_role) then
      return jsonb_build_object('ok', false, 'code', 'role_taken');
    end if;
    return jsonb_build_object('ok', false, 'code', 'username_taken');
  end if;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.mt_sessions (token_hash, member_id, expires_at)
  values (encode(extensions.digest(v_token, 'sha256'), 'hex'), v_m.id, v_exp);

  return jsonb_build_object('ok', true, 'token', v_token, 'member', public.mt_member_json(v_m), 'expires_at', v_exp);
end $$;

create or replace function public.mt_auth_login(p_username text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := lower(btrim(coalesce(p_username, '')));
  v_pw text := coalesce(p_password, '');
  v_m public.mt_members;
  v_token text;
  v_exp timestamptz := now() + interval '60 days';
begin
  select * into v_m from public.mt_members where username = v_name;
  if v_m.id is null or extensions.crypt(v_pw, v_m.password_hash) <> v_m.password_hash then
    return jsonb_build_object('ok', false, 'code', 'invalid_credentials');
  end if;
  delete from public.mt_sessions where member_id = v_m.id and expires_at <= now();
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.mt_sessions (token_hash, member_id, expires_at)
  values (encode(extensions.digest(v_token, 'sha256'), 'hex'), v_m.id, v_exp);
  return jsonb_build_object('ok', true, 'token', v_token, 'member', public.mt_member_json(v_m), 'expires_at', v_exp);
end $$;

create or replace function public.mt_auth_logout(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  delete from public.mt_sessions
   where token_hash = encode(extensions.digest(coalesce(btrim(p_token), ''), 'sha256'), 'hex');
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.mt_auth_me(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_m public.mt_members;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select * into v_m from public.mt_members where id = v_mid;
  if v_m.id is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'member', public.mt_member_json(v_m));
end $$;

create or replace function public.mt_change_password(p_token text, p_old text, p_new text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_m public.mt_members;
  v_new text := coalesce(p_new, '');
  v_hash text := encode(extensions.digest(coalesce(btrim(p_token), ''), 'sha256'), 'hex');
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if length(v_new) < 4 or length(v_new) > 100 then
    return jsonb_build_object('ok', false, 'code', 'bad_password');
  end if;
  select * into v_m from public.mt_members where id = v_mid;
  if v_m.id is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if extensions.crypt(coalesce(p_old, ''), v_m.password_hash) <> v_m.password_hash then
    return jsonb_build_object('ok', false, 'code', 'wrong_password');
  end if;
  update public.mt_members
     set password_hash = extensions.crypt(v_new, extensions.gen_salt('bf', 10)), updated_at = now()
   where id = v_mid;
  delete from public.mt_sessions where member_id = v_mid and token_hash <> v_hash;
  return jsonb_build_object('ok', true, 'changed', true);
end $$;

-- 9. 단톡방 전체 상태 (최근 메시지 500개 + 가족 + 공지) ----------------------
create or replace function public.mt_chat_list(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_m public.mt_members;
  v_messages jsonb;
  v_members jsonb;
  v_pinned jsonb;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select * into v_m from public.mt_members where id = v_mid;
  if v_m.id is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;

  select coalesce(jsonb_agg(public.mt_message_json(x.id, v_mid) order by x.id), '[]'::jsonb)
    into v_messages
    from (select id from public.mt_messages order by id desc limit 500) x;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', mb.id, 'role', mb.role, 'display_name', mb.display_name,
           'avatar_color', mb.avatar_color, 'username', mb.username,
           'online', exists (select 1 from public.mt_sessions s
                              where s.member_id = mb.id
                                and s.last_seen_at > now() - interval '25 seconds'
                                and s.expires_at > now())
         ) order by mb.created_at), '[]'::jsonb)
    into v_members
    from public.mt_members mb;

  select jsonb_build_object(
           'id', m.id, 'role', mb.role, 'display_name', mb.display_name,
           'body', m.body, 'has_photo', (m.photo_path is not null),
           'photo_path', m.photo_path, 'by_role', st.pinned_by_role,
           'by_name', (select b.display_name from public.mt_members b where b.role = st.pinned_by_role),
           'pinned_at', st.pinned_at
         )
    into v_pinned
    from public.mt_settings st
    join public.mt_messages m on m.id = st.pinned_message_id and not m.deleted
    join public.mt_members mb on mb.id = m.member_id
   where st.id = 1;

  return jsonb_build_object(
    'ok', true,
    'me', public.mt_member_json(v_m),
    'members', v_members,
    'roles', public.mt_roles_json(),
    'messages', v_messages,
    'pinned', coalesce(v_pinned, null),
    'server_time', now()
  );
end $$;

-- 10. 메시지 보내기 ----------------------------------------------------------
create or replace function public.mt_chat_send(p_token text, p_body text, p_photo_path text default null, p_photo_w int default null, p_photo_h int default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_body text := btrim(coalesce(p_body, ''));
  v_photo text := nullif(btrim(coalesce(p_photo_path, '')), '');
  v_w int := case when p_photo_w between 1 and 12000 then p_photo_w else null end;
  v_h int := case when p_photo_h between 1 and 12000 then p_photo_h else null end;
  v_id bigint;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if length(v_body) > 2000 then return jsonb_build_object('ok', false, 'code', 'too_long'); end if;
  if v_photo is not null and v_photo !~ ('^mt-' || v_mid::text || '-[a-z0-9]{4,24}\.jpg$') then
    return jsonb_build_object('ok', false, 'code', 'bad_photo');
  end if;
  if v_body = '' and v_photo is null then
    return jsonb_build_object('ok', false, 'code', 'empty');
  end if;
  insert into public.mt_messages (member_id, body, photo_path, photo_w, photo_h)
  values (v_mid, v_body, v_photo, v_w, v_h)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'message', public.mt_message_json(v_id, v_mid));
end $$;

-- 11. 본인 메시지 삭제 (사진 경로를 돌려주면 API 가 Storage 파일도 지운다) -----
create or replace function public.mt_chat_delete(p_token text, p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_msg public.mt_messages;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select * into v_msg from public.mt_messages where id = p_id;
  if v_msg.id is null or v_msg.deleted then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  if v_msg.member_id <> v_mid then
    return jsonb_build_object('ok', false, 'code', 'forbidden');
  end if;
  update public.mt_messages
     set deleted = true, body = '', photo_path = null, photo_w = null, photo_h = null,
         reactions = '{}'::jsonb
   where id = p_id;
  update public.mt_settings
     set pinned_message_id = null, pinned_by_role = null, pinned_at = null, updated_at = now()
   where id = 1 and pinned_message_id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'photo_path', v_msg.photo_path);
end $$;

-- 12. 사진만 삭제 (글은 남기고 사진 파일만) — 본인 또는 엄마 --------------------
create or replace function public.mt_chat_delete_photo(p_token text, p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_role text;
  v_msg public.mt_messages;
  v_deleted_msg boolean := false;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select role into v_role from public.mt_members where id = v_mid;
  select * into v_msg from public.mt_messages where id = p_id;
  if v_msg.id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_msg.deleted or v_msg.photo_path is null then
    return jsonb_build_object('ok', false, 'code', 'no_photo');
  end if;
  if v_msg.member_id <> v_mid and v_role <> 'mom' then
    return jsonb_build_object('ok', false, 'code', 'forbidden');
  end if;
  if btrim(coalesce(v_msg.body, '')) = '' then
    update public.mt_messages
       set deleted = true, body = '', photo_path = null, photo_w = null, photo_h = null,
           reactions = '{}'::jsonb
     where id = p_id;
    update public.mt_settings
       set pinned_message_id = null, pinned_by_role = null, pinned_at = null, updated_at = now()
     where id = 1 and pinned_message_id = p_id;
    v_deleted_msg := true;
  else
    update public.mt_messages set photo_path = null, photo_w = null, photo_h = null where id = p_id;
  end if;
  return jsonb_build_object('ok', true, 'id', p_id, 'photo_path', v_msg.photo_path,
                            'message_deleted', v_deleted_msg, 'by_role', v_role);
end $$;

-- 13. 이모지 반응 토글 (❤️ 👍 😊 😂 🎉) ---------------------------------------
create or replace function public.mt_chat_react(p_token text, p_id bigint, p_emoji text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_role text;
  v_emoji text := btrim(coalesce(p_emoji, ''));
  v_msg public.mt_messages;
  v_list jsonb;
  v_react jsonb;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select role into v_role from public.mt_members where id = v_mid;
  if v_emoji = '❤' then v_emoji := '❤️'; end if;
  if v_emoji not in ('❤️', '👍', '😊', '😂', '🎉') then
    return jsonb_build_object('ok', false, 'code', 'bad_emoji');
  end if;
  select * into v_msg from public.mt_messages where id = p_id and not deleted;
  if v_msg.id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  v_list := coalesce(v_msg.reactions -> v_emoji, '[]'::jsonb);
  if v_list ? v_role then
    v_list := v_list - v_role;
  else
    v_list := v_list || to_jsonb(v_role);
  end if;
  if jsonb_array_length(v_list) = 0 then
    v_react := coalesce(v_msg.reactions, '{}'::jsonb) - v_emoji;
  else
    v_react := jsonb_set(coalesce(v_msg.reactions, '{}'::jsonb), array[v_emoji], v_list, true);
  end if;
  update public.mt_messages set reactions = v_react where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'reactions', v_react);
end $$;

-- 14. 상단 공지 1개 고정 / 해제 -----------------------------------------------
create or replace function public.mt_chat_pin(p_token text, p_id bigint, p_pin boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_role text;
  v_msg public.mt_messages;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select role into v_role from public.mt_members where id = v_mid;
  if coalesce(p_pin, false) then
    select * into v_msg from public.mt_messages where id = p_id and not deleted;
    if v_msg.id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
    update public.mt_settings
       set pinned_message_id = p_id, pinned_by_role = v_role, pinned_at = now(), updated_at = now()
     where id = 1;
    return jsonb_build_object('ok', true, 'pinned', p_id, 'by_role', v_role);
  else
    update public.mt_settings
       set pinned_message_id = null, pinned_by_role = null, pinned_at = null, updated_at = now()
     where id = 1 and (p_id is null or pinned_message_id = p_id);
    return jsonb_build_object('ok', true, 'pinned', null);
  end if;
end $$;

-- 15. 사진함 목록 (사진이 있는 메시지 — 삭제 권한 포함) -------------------------
create or replace function public.mt_photos_list(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_role text;
  v_photos jsonb;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select role into v_role from public.mt_members where id = v_mid;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', m.id, 'photo_path', m.photo_path, 'body', m.body,
           'role', mb.role, 'display_name', mb.display_name, 'avatar_color', mb.avatar_color,
           'created_at', m.created_at, 'photo_w', m.photo_w, 'photo_h', m.photo_h,
           'mine', (m.member_id = v_mid),
           'can_delete', (m.member_id = v_mid or v_role = 'mom')
         ) order by m.id desc), '[]'::jsonb)
    into v_photos
    from public.mt_messages m
    join public.mt_members mb on mb.id = m.member_id
   where not m.deleted and m.photo_path is not null;
  return jsonb_build_object('ok', true, 'photos', v_photos);
end $$;

-- 16. 함수 실행 권한: service_role 만 ----------------------------------------
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.mt_auth_member(text)',
    'public.mt_roles_json()',
    'public.mt_roles()',
    'public.mt_message_json(bigint,uuid)',
    'public.mt_auth_signup(text,text,text)',
    'public.mt_auth_login(text,text)',
    'public.mt_auth_logout(text)',
    'public.mt_auth_me(text)',
    'public.mt_change_password(text,text,text)',
    'public.mt_chat_list(text)',
    'public.mt_chat_send(text,text,text,int,int)',
    'public.mt_chat_delete(text,bigint)',
    'public.mt_chat_delete_photo(text,bigint)',
    'public.mt_chat_react(text,bigint,text)',
    'public.mt_chat_pin(text,bigint,boolean)',
    'public.mt_photos_list(text)'
  ] loop
    execute 'revoke all on function ' || fn || ' from public, anon, authenticated';
    execute 'grant execute on function ' || fn || ' to service_role';
  end loop;
end $$;

-- 17. 비공개 버킷 mt-chat-photos (5MB, JPEG 만) ------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mt-chat-photos', 'mt-chat-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
