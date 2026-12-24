-- 마음자람 톡 · v4 기능 마이그레이션
--   ① 전체 대화 삭제 (엄마 전용 RPC: mt_chat_delete_all — API 가 Storage 채팅 사진도 함께 삭제)
--   ② 공지 직접 작성/수정/해제 (mt_settings.notice_* 컬럼 + mt_set_notice, mt_chat_list 가 kind 로 구분해 반환)
--   ③ 카톡식 안 읽은 가족 수 (mt_message_json.unread_count + mt_chat_list.members_read)
--   ④ 가족 일정 달력 (mt_events 테이블 + mt_events_list / mt_event_upsert / mt_event_delete)
-- 기존 mt_members · mt_sessions · mt_messages · mt_settings 데이터와 mt-migration-v2/v3 기능은 건드리지 않는다.
-- 여러 번 실행해도 안전(idempotent) — ADD COLUMN IF NOT EXISTS / CREATE TABLE IF NOT EXISTS / CREATE OR REPLACE FUNCTION 만 사용.
-- anon/authenticated 는 전부 차단, service_role 전용.

-- 1. 공지 직접 작성 컬럼 (재실행 안전) -----------------------------------------
alter table public.mt_settings add column if not exists notice_text text;
alter table public.mt_settings add column if not exists notice_by_role text;
alter table public.mt_settings add column if not exists notice_at timestamptz;
alter table public.mt_settings add column if not exists notice_updated_at timestamptz;

-- 2. 가족 일정 테이블 (재실행 안전) -------------------------------------------
create table if not exists public.mt_events (
  id bigserial primary key,
  title text not null,
  event_date date not null,
  start_time text,
  end_time text,
  memo text,
  created_by uuid references public.mt_members(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mt_events_date_idx on public.mt_events (event_date, start_time, id);

alter table public.mt_events enable row level security;
revoke all on public.mt_events from public, anon, authenticated;
grant all on public.mt_events to service_role;
grant usage, select on sequence public.mt_events_id_seq to service_role;

-- 3. 메시지 JSON: v3(커스텀·답장) + unread_count 추가 ---------------------------
--    안 읽은 가족 수 = 보낸 사람을 뺀 가족 중 last_read_message_id < 이 메시지 id 인 사람 수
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
    'unread_count', case when m.deleted then 0 else (
      select count(*)::int
        from public.mt_members u
       where u.id <> m.member_id
         and u.last_read_message_id < m.id
    ) end,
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

-- 4. 단톡방 전체 상태: v3(room_name·avatar_path) + members_read + 직접 쓴 공지 ------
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
  v_members_read jsonb;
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

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', mb.id, 'role', mb.role, 'display_name', mb.display_name,
           'last_read_message_id', mb.last_read_message_id
         ) order by mb.created_at), '[]'::jsonb)
    into v_members_read
    from public.mt_members mb;

  -- 공지: 직접 쓴 공지가 있으면 그것을, 없으면 메시지 고정을 보여 준다.
  select jsonb_build_object(
           'kind', 'notice',
           'id', null,
           'role', st.notice_by_role,
           'display_name', coalesce((select b.display_name from public.mt_members b where b.role = st.notice_by_role), ''),
           'body', st.notice_text,
           'has_photo', false,
           'photo_path', null,
           'by_role', st.notice_by_role,
           'by_name', coalesce((select b.display_name from public.mt_members b where b.role = st.notice_by_role), ''),
           'pinned_at', coalesce(st.notice_updated_at, st.notice_at)
         )
    into v_pinned
    from public.mt_settings st
   where st.id = 1 and st.notice_text is not null and btrim(st.notice_text) <> '';

  if v_pinned is null then
    select jsonb_build_object(
             'kind', 'message',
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
  end if;

  select coalesce(st.room_name, '마음자람 톡') into v_room from public.mt_settings st where st.id = 1;
  if v_room is null or btrim(v_room) = '' then v_room := '마음자람 톡'; end if;

  return jsonb_build_object(
    'ok', true,
    'me', public.mt_member_json(v_m),
    'room_name', v_room,
    'members', v_members,
    'members_read', v_members_read,
    'roles', public.mt_roles_json(),
    'messages', v_messages,
    'pinned', coalesce(v_pinned, null),
    'server_time', now()
  );
end $$;

-- 5. 상단 공지 고정: 메시지를 고정하면 직접 쓴 공지는 비운다 -------------------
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
       set pinned_message_id = p_id, pinned_by_role = v_role, pinned_at = now(),
           notice_text = null, notice_by_role = null, notice_at = null, notice_updated_at = null,
           updated_at = now()
     where id = 1;
    return jsonb_build_object('ok', true, 'pinned', p_id, 'by_role', v_role);
  else
    update public.mt_settings
       set pinned_message_id = null, pinned_by_role = null, pinned_at = null, updated_at = now()
     where id = 1 and (p_id is null or pinned_message_id = p_id);
    return jsonb_build_object('ok', true, 'pinned', null);
  end if;
end $$;

-- 6. 공지 직접 작성·수정 (1~200자, 빈 값은 해제). 가족 누구나 ---------------
create or replace function public.mt_set_notice(p_token text, p_text text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_role text;
  v_name text;
  v_text text := btrim(replace(coalesce(p_text, ''), E'\r\n', E'\n'));
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select role, display_name into v_role, v_name from public.mt_members where id = v_mid;
  if v_text = '' then
    update public.mt_settings
       set notice_text = null, notice_by_role = null, notice_at = null, notice_updated_at = null,
           updated_at = now()
     where id = 1;
    return jsonb_build_object('ok', true, 'notice', null);
  end if;
  if char_length(v_text) > 200 then
    return jsonb_build_object('ok', false, 'code', 'too_long');
  end if;
  update public.mt_settings
     set notice_text = v_text, notice_by_role = v_role, notice_at = now(), notice_updated_at = now(),
         pinned_message_id = null, pinned_by_role = null, pinned_at = null,
         updated_at = now()
   where id = 1;
  return jsonb_build_object(
    'ok', true,
    'notice', jsonb_build_object(
      'kind', 'notice', 'body', v_text, 'by_role', v_role, 'by_name', v_name,
      'pinned_at', now()
    )
  );
end $$;

-- 7. 전체 대화 삭제 (엄마 전용). 메시지 전체 삭제 + 메시지 고정 해제 + 사진 경로 반환 -
--    (Storage 의 실제 파일 삭제는 API 서버가 이어서 수행한다 — avatars/ 는 제외)
create or replace function public.mt_chat_delete_all(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_role text;
  v_paths jsonb;
  v_n bigint := 0;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select role into v_role from public.mt_members where id = v_mid;
  if v_role is distinct from 'mom' then
    return jsonb_build_object('ok', false, 'code', 'forbidden');
  end if;
  select coalesce(jsonb_agg(photo_path), '[]'::jsonb)
    into v_paths
    from public.mt_messages
   where photo_path is not null;
  -- 자기 참조 FK(reply_to_id → mt_messages.id)를 먼저 끊는다.
  update public.mt_messages
     set reply_to_id = null
   where reply_to_id is not null;
  -- PostgREST(pg_safeupdate)는 WHERE 절 없는 DELETE 를 거부한다("DELETE requires a WHERE clause").
  delete from public.mt_messages
   where id is not null;
  get diagnostics v_n = row_count;
  update public.mt_settings
     set pinned_message_id = null, pinned_by_role = null, pinned_at = null, updated_at = now()
   where id = 1 and pinned_message_id is not null;
  return jsonb_build_object('ok', true, 'deleted', v_n, 'photo_paths', v_paths);
end $$;

-- 8. 가족 일정 JSON 도우미 -----------------------------------------------------
create or replace function public.mt_event_json(p_id bigint)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', e.id,
    'title', e.title,
    'event_date', to_char(e.event_date, 'YYYY-MM-DD'),
    'start_time', e.start_time,
    'end_time', e.end_time,
    'memo', coalesce(e.memo, ''),
    'created_by', e.created_by,
    'created_by_name', coalesce(mb.display_name, ''),
    'created_by_role', coalesce(mb.role, ''),
    'created_by_color', coalesce(mb.avatar_color, '#9CCB7E'),
    'created_at', e.created_at,
    'updated_at', e.updated_at
  )
  from public.mt_events e
  left join public.mt_members mb on mb.id = e.created_by
  where e.id = p_id;
$$;

-- 9. 가족 일정 목록 ------------------------------------------------------------
create or replace function public.mt_events_list(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_events jsonb;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  select coalesce(jsonb_agg(public.mt_event_json(x.id) order by x.event_date, x.start_time nulls last, x.id), '[]'::jsonb)
    into v_events
    from public.mt_events x;
  return jsonb_build_object('ok', true, 'events', v_events);
end $$;

-- 10. 가족 일정 추가·수정 (가족 누구나, id 없으면 추가 / 있으면 수정) ------------
create or replace function public.mt_event_upsert(
  p_token text,
  p_id bigint default null,
  p_title text default '',
  p_event_date text default '',
  p_start_time text default null,
  p_end_time text default null,
  p_memo text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_title text := regexp_replace(btrim(coalesce(p_title, '')), '\s+', ' ', 'g');
  v_date date;
  v_start text := nullif(btrim(coalesce(p_start_time, '')), '');
  v_end text := nullif(btrim(coalesce(p_end_time, '')), '');
  v_memo text := nullif(btrim(coalesce(p_memo, '')), '');
  v_id bigint := null;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if char_length(v_title) < 1 or char_length(v_title) > 60 then
    return jsonb_build_object('ok', false, 'code', 'bad_title');
  end if;
  if coalesce(p_event_date, '') !~ '^\d{4}-\d{2}-\d{2}$' then
    return jsonb_build_object('ok', false, 'code', 'bad_date');
  end if;
  begin
    v_date := p_event_date::date;
  exception when others then
    return jsonb_build_object('ok', false, 'code', 'bad_date');
  end;
  if v_date < date '2000-01-01' or v_date > date '2100-12-31' then
    return jsonb_build_object('ok', false, 'code', 'bad_date');
  end if;
  if v_start is not null and v_start !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    return jsonb_build_object('ok', false, 'code', 'bad_time');
  end if;
  if v_end is not null and v_end !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    return jsonb_build_object('ok', false, 'code', 'bad_time');
  end if;
  if v_end is not null and v_start is null then
    return jsonb_build_object('ok', false, 'code', 'bad_time');
  end if;
  if v_start is not null and v_end is not null and v_end <= v_start then
    return jsonb_build_object('ok', false, 'code', 'bad_time');
  end if;
  if v_memo is not null and char_length(v_memo) > 300 then
    return jsonb_build_object('ok', false, 'code', 'too_long');
  end if;

  if p_id is null then
    insert into public.mt_events (title, event_date, start_time, end_time, memo, created_by)
    values (v_title, v_date, v_start, v_end, v_memo, v_mid)
    returning id into v_id;
  else
    update public.mt_events
       set title = v_title, event_date = v_date, start_time = v_start, end_time = v_end,
           memo = v_memo, updated_at = now()
     where id = p_id
    returning id into v_id;
    if v_id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  end if;
  return jsonb_build_object('ok', true, 'event', public.mt_event_json(v_id));
end $$;

-- 11. 가족 일정 삭제 (가족 누구나) ----------------------------------------------
create or replace function public.mt_event_delete(p_token text, p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_n int := 0;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if p_id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  delete from public.mt_events where id = p_id;
  get diagnostics v_n = row_count;
  if v_n = 0 then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'deleted', p_id);
end $$;

-- 12. 함수 실행 권한: service_role 만 ------------------------------------------
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.mt_message_json(bigint,uuid)',
    'public.mt_chat_list(text)',
    'public.mt_chat_pin(text,bigint,boolean)',
    'public.mt_set_notice(text,text)',
    'public.mt_chat_delete_all(text)',
    'public.mt_event_json(bigint)',
    'public.mt_events_list(text)',
    'public.mt_event_upsert(text,bigint,text,text,text,text,text)',
    'public.mt_event_delete(text,bigint)'
  ] loop
    execute 'revoke all on function ' || fn || ' from public, anon, authenticated';
    execute 'grant execute on function ' || fn || ' to service_role';
  end loop;
end $$;

notify pgrst, 'reload schema';
