-- 마음자람 톡 · 웹 푸시 알림 + 읽음 상태 + 숫자 배지 마이그레이션 (v2)
-- 기존 mt_members · mt_sessions · mt_messages · mt_settings 데이터는 건드리지 않는다.
-- 여러 번 실행해도 안전(idempotent). anon/authenticated 는 전부 차단, service_role 전용.

-- 1. 읽음 위치: 구성원마다 마지막으로 읽은 메시지 id ----------------------------
--    (처음 추가할 때만) 기존 구성원이 예전 대화를 새 알림으로 받지 않도록
--    현재 마지막 메시지 id 로 맞춰 둔다. 다시 실행해도 이미 읽은 위치를 덮지 않는다.
do $$
declare
  v_has boolean;
begin
  select exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'mt_members' and column_name = 'last_read_message_id'
  ) into v_has;
  if not v_has then
    alter table public.mt_members add column last_read_message_id bigint not null default 0;
    update public.mt_members
       set last_read_message_id = coalesce((select max(id) from public.mt_messages), 0);
  end if;
end $$;

-- 2. 푸시 구독 (기기마다 1행, endpoint 는 전역 유일) ---------------------------
create table if not exists public.mt_push_subscriptions (
  id bigserial primary key,
  member_id uuid not null references public.mt_members(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mt_push_subscriptions_member_idx on public.mt_push_subscriptions (member_id);

alter table public.mt_push_subscriptions enable row level security;
revoke all on public.mt_push_subscriptions from public, anon, authenticated;
grant all on public.mt_push_subscriptions to service_role;
grant usage, select on sequence public.mt_push_subscriptions_id_seq to service_role;

-- 3. 안 읽은 개수 (내가 보낸 메시지·삭제된 메시지는 세지 않는다) -----------------
create or replace function public.mt_unread_for(p_mid uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
    from public.mt_messages m
    join public.mt_members mb on mb.id = p_mid
   where not m.deleted
     and m.id > mb.last_read_message_id
     and m.member_id <> p_mid;
$$;

-- 4. 읽음 처리: p_message_id 가 없으면 지금 가장 최근 메시지까지 읽음 ------------
create or replace function public.mt_mark_read(p_token text, p_message_id bigint default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_target bigint;
  v_last bigint;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  v_target := coalesce(p_message_id, (select coalesce(max(id), 0) from public.mt_messages));
  if v_target < 0 then v_target := 0; end if;
  update public.mt_members
     set last_read_message_id = greatest(last_read_message_id, v_target)
   where id = v_mid
  returning last_read_message_id into v_last;
  return jsonb_build_object(
    'ok', true,
    'last_read_message_id', v_last,
    'unread_count', public.mt_unread_for(v_mid)
  );
end $$;

-- 5. 안 읽은 개수 조회 --------------------------------------------------------
create or replace function public.mt_unread_count(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  return jsonb_build_object('ok', true, 'unread_count', public.mt_unread_for(v_mid));
end $$;

-- 6. 푸시 구독 저장(같은 endpoint 는 마지막에 로그인한 구성원의 것으로 교체) ------
create or replace function public.mt_save_push_sub(
  p_token text,
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_end text := btrim(coalesce(p_endpoint, ''));
  v_key text := btrim(coalesce(p_p256dh, ''));
  v_auth text := btrim(coalesce(p_auth, ''));
  v_ua text := left(btrim(coalesce(p_user_agent, '')), 300);
  v_id bigint;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if length(v_end) < 10 or length(v_end) > 1024 or v_end !~ '^https://' then
    return jsonb_build_object('ok', false, 'code', 'bad_endpoint');
  end if;
  if length(v_key) < 20 or length(v_key) > 200 or length(v_auth) < 8 or length(v_auth) > 200 then
    return jsonb_build_object('ok', false, 'code', 'bad_keys');
  end if;
  insert into public.mt_push_subscriptions (member_id, endpoint, p256dh, auth, user_agent)
  values (v_mid, v_end, v_key, v_auth, nullif(v_ua, ''))
  on conflict (endpoint) do update
    set member_id = excluded.member_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_agent = excluded.user_agent,
        updated_at = now()
  returning id into v_id;
  -- 구성원당 최근 12대까지만 유지
  delete from public.mt_push_subscriptions
   where member_id = v_mid
     and id not in (
       select id from public.mt_push_subscriptions
        where member_id = v_mid
        order by updated_at desc, id desc
        limit 12
     );
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

-- 7. 푸시 구독 삭제 (본인 구독만. endpoint 가 없으면 본인 구독 전체) --------------
create or replace function public.mt_delete_push_sub(p_token text, p_endpoint text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mid uuid := public.mt_auth_member(p_token);
  v_end text := nullif(btrim(coalesce(p_endpoint, '')), '');
  v_n int := 0;
begin
  if v_mid is null then return jsonb_build_object('ok', false, 'code', 'unauthorized'); end if;
  if v_end is not null then
    delete from public.mt_push_subscriptions where member_id = v_mid and endpoint = v_end;
  else
    delete from public.mt_push_subscriptions where member_id = v_mid;
  end if;
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'deleted', v_n);
end $$;

-- 8. 만료된 구독 정리 (발송 중 404/410 을 받은 endpoint — 서버 전용) ---------------
create or replace function public.mt_prune_push_sub(p_endpoint text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_end text := btrim(coalesce(p_endpoint, ''));
  v_n int := 0;
begin
  if v_end = '' then return jsonb_build_object('ok', false, 'code', 'bad_request'); end if;
  delete from public.mt_push_subscriptions where endpoint = v_end;
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'deleted', v_n);
end $$;

-- 9. 발송 대상 목록: 본인을 뺀 가족 구독 + 각자의 실제 안 읽은 개수 -----------------
--    p_include_self = true 이면 본인 구독도 포함(테스트 알림용)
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
  return jsonb_build_object('ok', true, 'me', public.mt_member_json(v_m), 'targets', v_targets);
end $$;

-- 10. 로그아웃: 세션 삭제 + 이 기기의 푸시 구독도 함께 해제 ----------------------
drop function if exists public.mt_auth_logout(text);
create or replace function public.mt_auth_logout(p_token text, p_endpoint text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text := encode(extensions.digest(coalesce(btrim(p_token), ''), 'sha256'), 'hex');
  v_mid uuid;
  v_end text := nullif(btrim(coalesce(p_endpoint, '')), '');
begin
  select member_id into v_mid from public.mt_sessions where token_hash = v_hash;
  if v_mid is not null and v_end is not null then
    delete from public.mt_push_subscriptions where member_id = v_mid and endpoint = v_end;
  end if;
  delete from public.mt_sessions where token_hash = v_hash;
  return jsonb_build_object('ok', true);
end $$;

-- 11. 답장(인용) — mt_messages.reply_to_id -----------------------------------
alter table public.mt_messages
  add column if not exists reply_to_id bigint references public.mt_messages(id) on delete set null;
create index if not exists mt_messages_reply_to_idx on public.mt_messages (reply_to_id);

-- 메시지 JSON 에 원본 메시지 정보(reply_*)를 함께 담는다. 원본이 삭제됐으면 reply_deleted = true.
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

-- 메시지 보내기 + 답장 대상(p_reply_to_id). 기존 5인자 호출도 그대로 동작하도록 기본값 null.
drop function if exists public.mt_chat_send(text, text, text, int, int);
create or replace function public.mt_chat_send(
  p_token text,
  p_body text,
  p_photo_path text default null,
  p_photo_w int default null,
  p_photo_h int default null,
  p_reply_to_id bigint default null
)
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
  v_reply bigint := p_reply_to_id;
  v_reply_ok boolean := null;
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
  if v_reply is not null then
    select true into v_reply_ok from public.mt_messages where id = v_reply and not deleted;
    if v_reply_ok is not true then
      return jsonb_build_object('ok', false, 'code', 'bad_reply');
    end if;
  end if;
  insert into public.mt_messages (member_id, body, photo_path, photo_w, photo_h, reply_to_id)
  values (v_mid, v_body, v_photo, v_w, v_h, v_reply)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'message', public.mt_message_json(v_id, v_mid));
end $$;

-- 11-1. 새 구성원이 가입할 때는 그 시점까지의 지난 대화를 '이미 지난 기록'으로 두고
--       안 읽은 개수를 0 에서 시작한다(가입 직후 옛 메시지가 새 알림처럼 쌓이지 않도록).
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

  insert into public.mt_members (role, display_name, username, password_hash, avatar_color, last_read_message_id)
  select v_role, r.name, v_name, extensions.crypt(v_pw, extensions.gen_salt('bf', 10)), r.color,
         coalesce((select max(id) from public.mt_messages), 0)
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

-- 12. 함수 실행 권한: service_role 만 -------------------------------------------
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.mt_unread_for(uuid)',
    'public.mt_mark_read(text,bigint)',
    'public.mt_unread_count(text)',
    'public.mt_save_push_sub(text,text,text,text,text)',
    'public.mt_delete_push_sub(text,text)',
    'public.mt_prune_push_sub(text)',
    'public.mt_list_push_targets(text,boolean)',
    'public.mt_auth_logout(text,text)',
    'public.mt_message_json(bigint,uuid)',
    'public.mt_chat_send(text,text,text,int,int,bigint)',
    'public.mt_auth_signup(text,text,text)'
  ] loop
    execute 'revoke all on function ' || fn || ' from public, anon, authenticated';
    execute 'grant execute on function ' || fn || ' to service_role';
  end loop;
end $$;

notify pgrst, 'reload schema';
