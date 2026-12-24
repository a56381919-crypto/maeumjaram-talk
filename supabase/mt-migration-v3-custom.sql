-- 마음자람 톡 · 커스텀 마이그레이션 (v3)
--   ① 단톡방 이름 (mt_settings.room_name)
--   ② 내 이름 변경 (기존 mt_members.display_name 그대로 사용)
--   ③ 프로필 사진 (mt_members.avatar_path — 비공개 버킷 mt-chat-photos 의 avatars/ 경로)
--   ④ 채팅 배경색 (mt_members.chat_bg)
-- 기존 mt_members · mt_sessions · mt_messages · mt_settings 데이터는 건드리지 않는다.
-- 여러 번 실행해도 안전(idempotent). anon/authenticated 는 전부 차단, service_role 전용.

-- 1. 컬럼 추가 (재실행 안전) ---------------------------------------------------
alter table public.mt_settings
  add column if not exists room_name text not null default '마음자람 톡';

alter table public.mt_members
  add column if not exists avatar_path text;

alter table public.mt_members
  add column if not exists chat_bg text;

-- 2. 구성원 JSON 에 avatar_path · chat_bg 포함 -----------------------------------
create or replace function public.mt_member_json(p_m public.mt_members)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'id', p_m.id, 'role', p_m.role, 'display_name', p_m.display_name,
    'username', p_m.username, 'avatar_color', p_m.avatar_color,
    'avatar_path', p_m.avatar_path, 'chat_bg', p_m.chat_bg
  );
$$;

-- 3. 메시지 JSON 에 보낸 사람 avatar_path 포함 -----------------------------------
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
    'avatar_path', mb.avatar_path,
    'body', case when m.deleted then '' else m.body end,
    'photo_path', case when m.deleted then null else m.photo_path end,
    'photo_w', case when m.deleted then null else m.photo_w end,
    'photo_h', case when m.deleted then null else m.photo_h end,
    'reactions', case when m.deleted then '{}'::jsonb else m.reactions end,
    'deleted', m.deleted,
    'created_at', m.created_at,
    'mine', (m.member_id = p_mid),
    'reply_to_id', case when m.deleted then null else m.reply_to_id end,
    'reply_sender_name', case
        when m.deleted or m.reply_to_id is null then null
        when r.id is null or r.deleted then null
        else rb.display_name end,
    'reply_body', case when m.deleted or r.id is null or r.deleted then '' else r.body end,
    'reply_has_photo', case when m.deleted or r.id is null or r.deleted then false else (r.photo_path is not null) end,
    'reply_deleted', case
        when m.deleted or m.reply_to_id is null then false
        else (r.id is null or r.deleted) end
  )
  from public.mt_messages m
  join public.mt_members mb on mb.id = m.member_id
  left join public.mt_messages r on r.id = m.reply_to_id
  left join public.mt_members rb on rb.id = r.member_id
  where m.id = p_id;
$$;

-- 4. 단톡방 전체 상태: room_name · 가족 avatar_path 추가 -------------------------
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
  v_room text;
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
           'avatar_path', mb.avatar_path,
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

  select coalesce(st.room_name, '마음자람 톡') into v_room from public.mt_settings st where st.id = 1;
  if v_room is null or btrim(v_room) = '' then v_room := '마음자람 톡'; end if;

  return jsonb_build_object(
    'ok', true,
    'me', public.mt_member_json(v_m),
    'room_name', v_room,
    'members', v_members,
    'roles', public.mt_roles_json(),
    'messages', v_messages,
    'pinned', coalesce(v_pinned, null),
    'server_time', now()
  );
end $$;

-- 5. 단톡방 이름 변경 (가족 누구나, 1~20자) --------------------------------------
create or replace function public.mt_set_room_name(p_token text, p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if char_length(v_name) < 1 or char_length(v_name) > 20 then
    return jsonb_build_object('ok', false, 'code', 'bad_name');
  end if;
  update public.mt_settings set room_name = v_name, updated_at = now() where id = 1;
  return jsonb_build_object('ok', true, 'room_name', v_name);
end $$;

-- 6. 내 이름(닉네임) 변경 (1~12자, 공백만은 불가) ---------------------------------
create or replace function public.mt_set_my_name(p_token text, p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_m public.mt_members;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if char_length(v_name) < 1 or char_length(v_name) > 12 then
    return jsonb_build_object('ok', false, 'code', 'bad_name');
  end if;
  update public.mt_members set display_name = v_name, updated_at = now() where id = v_mid;
  select * into v_m from public.mt_members where id = v_mid;
  return jsonb_build_object('ok', true, 'member', public.mt_member_json(v_m));
end $$;

-- 7. 채팅 배경색 저장 (null/빈 값은 기본색으로 초기화) -----------------------------
create or replace function public.mt_set_chat_bg(p_token text, p_bg text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_bg text := lower(btrim(coalesce(p_bg, '')));
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if v_bg = '' then
    v_bg := null;
  elsif v_bg !~ '^#[0-9a-f]{6}$' then
    return jsonb_build_object('ok', false, 'code', 'bad_color');
  end if;
  update public.mt_members set chat_bg = v_bg, updated_at = now() where id = v_mid;
  return jsonb_build_object('ok', true, 'chat_bg', v_bg);
end $$;

-- 8. 프로필 사진 경로 설정/제거 (p_path null 이면 제거). 이전 경로를 돌려주면 API 가 Storage 파일 삭제
create or replace function public.mt_set_avatar(p_token text, p_path text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_path text := nullif(btrim(coalesce(p_path, '')), '');
  v_old text;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if v_path is not null and v_path !~ ('^avatars/' || v_mid::text || '-[a-z0-9]{4,24}\.jpg$') then
    return jsonb_build_object('ok', false, 'code', 'bad_avatar');
  end if;
  select avatar_path into v_old from public.mt_members where id = v_mid;
  update public.mt_members set avatar_path = v_path, updated_at = now() where id = v_mid;
  return jsonb_build_object('ok', true, 'avatar_path', v_path,
                            'old_avatar_path', case when v_old is distinct from v_path then v_old else null end);
end $$;

-- 9. 발송 대상 목록에 room_name 추가 (푸시 알림 제목에 사용) ------------------------
create or replace function public.mt_list_push_targets(p_token text, p_include_self boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_m public.mt_members;
  v_targets jsonb;
  v_room text;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select * into v_m from public.mt_members where id = v_mid;
  if v_m.id is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'subscription_id', s.id,
           'member_id', mb.id,
           'role', mb.role,
           'display_name', mb.display_name,
           'endpoint', s.endpoint,
           'p256dh', s.p256dh,
           'auth', s.auth,
           'unread_count', public.mt_unread_for(mb.id)
         ) order by mb.created_at, s.id), '[]'::jsonb)
    into v_targets
    from public.mt_push_subscriptions s
    join public.mt_members mb on mb.id = s.member_id
   where (coalesce(p_include_self, false) or mb.id <> v_mid);
  select coalesce(st.room_name, '마음자람 톡') into v_room from public.mt_settings st where st.id = 1;
  if v_room is null or btrim(v_room) = '' then v_room := '마음자람 톡'; end if;
  return jsonb_build_object('ok', true, 'me', public.mt_member_json(v_m),
                            'room_name', v_room, 'targets', v_targets);
end $$;

-- 10. 함수 실행 권한: service_role 만 --------------------------------------------
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.mt_member_json(public.mt_members)',
    'public.mt_message_json(bigint,uuid)',
    'public.mt_chat_list(text)',
    'public.mt_set_room_name(text,text)',
    'public.mt_set_my_name(text,text)',
    'public.mt_set_chat_bg(text,text)',
    'public.mt_set_avatar(text,text)',
    'public.mt_list_push_targets(text,boolean)'
  ] loop
    execute 'revoke all on function ' || fn || ' from public, anon, authenticated';
    execute 'grant execute on function ' || fn || ' to service_role';
  end loop;
end $$;

notify pgrst, 'reload schema';
