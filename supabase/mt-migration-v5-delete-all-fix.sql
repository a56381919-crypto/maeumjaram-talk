-- v5 수정: 전체 대화 삭제(mt_chat_delete_all)가 실제 API(PostgREST)에서 실패하던 문제
--   증상: 앱에서 '전체 대화 삭제' → "전체 대화를 삭제하지 못했어요" (API 502 server_error)
--   원인: `delete from public.mt_messages;` 에 WHERE 절이 없어 PostgREST 의 pg_safeupdate 가
--         "DELETE requires a WHERE clause" 로 거부. (Management API SQL 테스트에서는 통과했음)
--   수정: 자기 참조 FK(reply_to_id → mt_messages.id on delete set null)를 먼저 끊고,
--         WHERE 절이 있는 DELETE 로 바꿈.
-- 재실행 안전(create or replace). mt_* 외 객체는 건드리지 않는다.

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

revoke all on function public.mt_chat_delete_all(text) from public, anon, authenticated;
grant execute on function public.mt_chat_delete_all(text) to service_role;

notify pgrst, 'reload schema';
