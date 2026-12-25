# 마음자람 톡 💬

엄마 · 아빠 · 하민 · 하율, 우리 가족만 모여 이야기하고 사진을 나누는 가족 단톡방 1개짜리 독립 웹앱(PWA)입니다.

- **실서비스**: https://maeumjaram-talk.vercel.app
- **저장소**: https://github.com/a56381919-crypto/maeumjaram-talk (`main` push → Vercel 자동 배포)
- **Supabase**: 기존 프로젝트(`nwvnwhucpfjuplectnij`)를 쓰되 `mt_` 접두사 테이블·RPC 와 비공개 버킷 `mt-chat-photos` 로 완전히 분리 (함께챌린지 `studies`·`study_*`, 마음자람홈스쿨/투플 `hy_*` 는 건드리지 않음)

## 계정 (역할당 1개)

- 역할: `엄마(mom)` · `아빠(dad)` · `하민(hamin)` · `하율(hayul)` — 이미 가입된 역할은 `가입됨`으로 잠깁니다.
- 아이디: 한글·영문·숫자 2~20자 / 비밀번호: 4자 이상 / **pgcrypto bcrypt 해시**로만 저장(평문 0)
- 로그인 세션: 랜덤 32바이트 토큰, DB 에는 **SHA-256 해시**만 저장, 60일 유지
- 설정 시트에서 비밀번호 변경(현재 비번 검증 → 새 bcrypt 해시, 다른 기기 세션은 해제) · 로그아웃

## 기능

- 가족 단톡방 1개: 날짜 구분선, 내 말풍선(오른쪽 연노랑) · 가족 말풍선(왼쪽 연민트), 보낸 시각, 링크 자동 연결, 긴 글 줄바꿈
- 공유·링크 카드·사진 여러 장: 안드로이드 share_target / 단축어 URL 로 받은 내용을 입력창에 자동 채움 · 입력창 위 `🔗 링크 붙여넣기` · 말풍선 안 네이버지도·카카오맵·구글지도·유튜브·일반 링크 카드(서버 OG 미리보기) · 사진 최대 10장 골라 순차 전송 → 카톡식 묶음 격자(2분 이내 연속) · 라이트박스 ‹/› 넘기기와 핀치·더블탭·버튼 확대(1x~4x) · 엔터는 줄바꿈(전송은 버튼으로)
- 실시간 반영: 3.5초 폴링 + 탭 복귀 시 즉시 갱신 + 보낼 때 낙관적 표시(보내는 중…) — 바뀐 내용이 있을 때만 다시 그림
- 사진: 고르면 클라이언트에서 최대 1280px JPEG 로 압축 → 비공개 버킷 `mt-chat-photos` 에 서명 업로드 URL 로 직접 업로드 → 말풍선 썸네일 → 누르면 전체 화면 보기(라이트박스)
- 이모지 반응: `❤️ 👍 😊 😂 🎉` 토글 (누가 눌렀는지 색 점·이름으로 표시)
- 상단 공지 1개: 메시지 메뉴에서 `공지 고정` / 배너에서 `수정`·`해제`, 접고 펼치기(localStorage 로 기기별 기억) + **설정 → 공지** 또는 배너 `수정`에서 메시지를 거치지 않고 직접 작성·수정·해제(최대 200자)
- 안 읽은 가족 수: 카톡처럼 각 메시지 시각 옆에 `3 → 2 → 1 → 사라짐` (서버 `unread_count`·`members_read`, 가족이 읽으면 3.5초 폴링으로 줄어듦)
- 가족 일정: 헤더 📅 버튼 → 월간 달력(일~토, 오늘 강조, 일정 있는 날 파란 점) + 날짜별 일정 목록 + 추가·수정·삭제 (가족 4명 공용)
- 전체 대화 삭제: 설정 맨 아래 위험 영역(엄마 계정에만) → 이중 확인 → 메시지 전체 + 채팅 사진(avatars/ 제외) Storage 실제 삭제
- 메시지 삭제: 본인 메시지만 — 글은 `삭제된 메시지예요`로 남고, **사진 파일은 Storage 에서도 바로 삭제**
- `사진만 삭제`: 글은 남기고 사진 파일만 Storage 에서 완전 삭제 (본인 또는 `엄마`)
- 사진함(설정 → 사진 관리): 사진 N장 · 약 X MB, 썸네일 모아 보기, 개별 삭제(확인 창 → Storage 파일까지 실제 삭제). 본인 사진은 본인이, 엄마는 가족 사진 정리 가능 (프로필 사진 `avatars/` 는 채팅 사진 집계에서 제외)
- 커스텀 (설정): ① **내 프로필** — 내 이름(닉네임, 1~12자) 변경 · 프로필 사진 등록/교체/제거(정사각형 가운데 크롭 → 256×256 JPEG, 가족 모두의 말풍선·상단 버튼·우리 가족 목록에 서명 URL + blob 캐시로 표시, 이전 사진 파일은 Storage 에서도 삭제) ② **단톡방 이름**(1~20자, 가족 누구나) — 헤더·문서 title·푸시 알림 제목에 반영 ③ **화면 / 배경색** — 저자극 프리셋 6종(민트·오트밀·스카이·라벤더·피치·화이트) + 직접 고르기(color picker) + 기본색으로 초기화, `localStorage` 즉시 반영 + `mt_members.chat_bg` 서버 저장, 다크 테마에서는 어두운 톤으로 자동 톤다운
- 메시지 검색: 돋보기 → 키워드 필터·하이라이트·개수
- 디자인: 저자극 소프트 민트·그린 + 연노랑 포인트(light/dark, 기기 설정/밝게/어둡게), NanumSquareRound 자체 호스팅, 320~1024px 대응
- 채팅 화면 높이: `html, body` 잠금(`position: fixed; inset: 0; overflow: hidden`) + `#app` flex column(헤더·공지·입력창 `flex: 0 0 auto`, 메시지 영역 `flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain`)로 입력창을 바닥에 고정. `visualViewport`는 **입력창에 focus가 있고 `innerHeight - vv.height > 120`(키보드 열림)일 때만** `--app-h`/`--app-top`으로 줄이고, blur·focusout·키보드 닫힘·`scroll`이면 무조건 `100%`/`top: 0` 복귀 + `window.scrollTo(0,0)` 보정
- PWA: `manifest.json`, 말풍선+하트 아이콘(180·192·512·SVG), `apple-mobile-web-app-title` `"마음자람 톡"`

## 구조

```
index.html                 앱 껍데기 (정적 오버레이: 메뉴·확인창·라이트박스·설정 시트·토스트)
manifest.json              PWA 매니페스트
sw.js                      Service Worker (웹 푸시 수신 · 숫자 배지 · network-first · 알림 클릭)
assets/app.js              앱 본체 (바닐라 JS, 빌드 없음)
assets/styles.css          스타일 (라이트/다크 토큰)
assets/fonts/              NanumSquareRound R/B/EB woff2
assets/icon*.png, icon.svg 앱 아이콘
api/_lib.js                서버리스 공용 도구 (Supabase RPC·Storage 서명/삭제/목록)
api/_push.js               웹 푸시 발송 도우미 (web-push · VAPID · 404/410 구독 정리)
api/auth.js                roles · signup · login · logout · me · change_password
api/chat.js                list · send(푸시 발송 · reply_to_id) · delete · delete_photo · react · pin · notice · delete_all · events · event_save · event_delete · photo_upload_url · photo_urls · photos · room_name · my_name · chat_bg · avatar_upload_url · avatar_set · avatar_remove
api/push.js                key · subscribe · unsubscribe · read · unread · test
api/link-preview.js        링크 OG 미리보기 (세션 토큰 필요 · HTTPS 공인 IP 만 · 3초 타임아웃 · 300KB 상한 · 리다이렉트 3회 제한 · 캐시)
supabase/mt-schema.sql     mt_* 테이블 · RPC · RLS/권한 · 비공개 버킷 (재실행 안전)
supabase/mt-migration-v2-push.sql  v2 마이그레이션: last_read_message_id · mt_push_subscriptions · 푸시/읽음 RPC · reply_to_id (재실행 안전)
supabase/mt-migration-v3-custom.sql v3 마이그레이션: room_name · avatar_path · chat_bg · mt_set_room_name/mt_set_my_name/mt_set_chat_bg/mt_set_avatar · mt_chat_list/mt_message_json/mt_list_push_targets 갱신 (재실행 안전)
supabase/mt-migration-v4-features.sql v4 마이그레이션: mt_settings.notice_* · mt_events + mt_chat_delete_all/mt_set_notice/mt_events_list/mt_event_upsert/mt_event_delete · mt_message_json(unread_count)·mt_chat_list(members_read·공지 kind)·mt_chat_pin 갱신 (재실행 안전)
```

### 보안

- 모든 테이블은 RLS 켜짐 + `anon`/`authenticated` 권한 회수, `service_role` 만 접근. 클라이언트는 Supabase 에 직접 붙지 않고 Vercel 함수(`/api/*`)만 호출.
- 모든 RPC 는 `security definer`, `service_role` 에만 execute. 세션 토큰은 SHA-256 해시로만 조회, 비밀번호는 pgcrypto bcrypt.
- 비공개 버킷 `mt-chat-photos`(5MB, image/jpeg) — 사진 보기는 6시간 서명 URL 로만.
- Vercel 환경변수: `SUPABASE_URL` (`https://nwvnwhucpfjuplectnij.supabase.co`), `SUPABASE_SERVICE_ROLE_KEY` (Supabase service_role 키 — 서버에만), `VAPID_PUBLIC_KEY` · `VAPID_PRIVATE_KEY`(암호화) · `VAPID_SUBJECT` (웹 푸시 서명 키 — 개인키는 Vercel 에만 있고 저장소·로그에 없음).

## 로컬 테스트

```bash
# 로컬 정적 + 같은 계약의 Python API (실제 Supabase 사용)
SUPABASE_SERVICE_ROLE_KEY="..." python3 work/maeumjaram-talk/local_server.py ...
# E2E
SUPABASE_SERVICE_ROLE_KEY="..." LD_LIBRARY_PATH=/workspace/.libs-all python3 work/maeumjaram-talk/qa.py local
SUPABASE_SERVICE_ROLE_KEY="..." LD_LIBRARY_PATH=/workspace/.libs-all python3 work/maeumjaram-talk/qa.py mirror
```

테스트 계정·메시지·사진은 검증 후 `work/maeumjaram-talk/reset_db.py` 로 모두 지웠습니다.

## 입력창 고정·말풍선 색 수정 (2026-12-24)

- 증상: iOS Safari/홈 화면 앱에서 채팅 입력창이 화면 아래에 붙지 않고 둥둥 떠다님
- 원인: `syncVH()`가 `visualViewport.resize/scroll`마다 무조건 `--app-h = visualViewport.height`를 덮어쓰고(키보드 닫힘·바운스·URL바 변화 중간값까지), `offsetTop`을 무시했으며, `body`가 스크롤/바운스될 수 있었음
- 수정: 위 "채팅 화면 높이" 구조 + 키보드 열림일 때만 높이 축소·`offsetTop` 보정, 그 외 100% 고정
- 말풍선: 내 말풍선 연노랑(라이트 `#fff3bf`/`#f0dfa0`/`#24332d`, 다크 `#4a4221`/`#6b5f2f`/`#f7f0d2`), 다른 사람 말풍선 연민트(라이트 `#cdeede`/`#b2e2cd`, 다크 `#1f4639`/`#2c6a56`) — 사진 캡션 말풍선·반응에도 동일 적용
- 검증(`work/maeumjaram-talk/test_composer.py`, API 모킹): **95/95 통과** — 320/390/768/1024px에서 입력창 하단−`innerHeight` 오차 0px, 키보드 열림(vv 500)→offsetTop 변화(90→0)→높이 변화→닫힘→5회 반복→전송·스크롤→offsetTop 흔들림 뒤에도 하단 오차 0px·변수 누적 없음, 라이트/다크 말풍선 색 계산값 일치
- 스크린샷: `screenshots/mt-composer-fixed.png`

## 키보드 열릴 때 마지막 메시지가 입력창에 가리지 않게 수정 (2026-12-24)

- 증상: 채팅 입력창을 눌러 키보드가 열리면(입력창 focus) 마지막 메시지·반응 줄이 줄어든 메시지 영역 아래로 숨어 입력창에 가려짐
- 원인: 키보드가 열리며 `#app`/`.msg-scroll` 높이가 줄어들 때 `scrollTop`이 예전 값에 머물렀고, `focus` 후 280ms 재시도도 이미 줄어든 높이에서 `isNearBottom()`(90px)이 false라 실행되지 않음
- 수정: 입력창 `focus` 시 즉시+80/220/400ms 맨 아래로(`pinBottom`), `applyVH()`에서 키보드 열림·높이 변화 시 포커스 직후(900ms 이내)이거나 줄기 전 바닥 350px 이내였으면 맨 아래 재정렬, `autoGrow()`(여러 줄 확장)·임시 사진 영역·사진 로드로 목록 높이가 늘 때도 바닥 근처면 맨 아래 유지, `.msg-scroll` 하단 여유 패딩 20px
- 검증: `work/maeumjaram-talk/test_composer.py` **95/95 통과**(회귀), `work/maeumjaram-talk/test_kb_lastmsg.py` **96/96 통과** — 키보드 열림(vv 844→500, offsetTop 0→90) 직후 마지막 메시지·반응 줄·시각 줄의 `bottom <= composer.top - 4px`, 여러 줄 확장·blur 복귀·열림/닫힘 5회 반복·위로 스크롤 뒤 입력창 클릭에서도 동일
- 스크린샷: `screenshots/mt-keyboard-last-msg.png` (390×500 키보드 영역)

## 웹 푸시 알림 · 홈 화면 숫자 배지 (2026-12-24)

- `sw.js`: install/activate 즉시 최신으로, 정적 파일은 **network-first**(`cache: 'no-store'` 로 먼저 네트워크, 오프라인일 때만 캐시 대체), `/api/*` 는 가로채지 않음.
- `push` 수신: JSON payload(`title`·`body`·`unreadCount`·`tag`·`url`) → `showNotification(title, { body, icon: '/assets/icon-192.png', badge: '/assets/icon-192.png', tag, data: { url } })` + `navigator.setAppBadge(unreadCount)` / `clearAppBadge()`.
- `notificationclick`: 알림 닫고 열린 앱 창이 있으면 focus(없으면 `/` 열기).
- `mt_members.last_read_message_id`(읽음 위치) + `mt_push_subscriptions`(기기별 구독, endpoint 유일, RLS·service_role 전용) + RPC `mt_mark_read`·`mt_unread_count`·`mt_save_push_sub`·`mt_delete_push_sub`·`mt_list_push_targets`·`mt_prune_push_sub`(만료 정리) · `mt_unread_for`. 안 읽은 개수 = 내가 보낸 메시지·삭제된 메시지를 뺀 `id > last_read_message_id`.
- 새 메시지 저장 성공 시(`/api/chat` send, 글·사진 모두) 보낸 사람을 뺀 가족 구독으로 발송: `{ title: '마음자람 톡', body: '{보낸사람}: {미리보기 또는 📷 사진}', unreadCount: 받는 사람별 실제 안 읽은 개수, tag: 'mt-message', url: '/' }`. HTTP 404/410 구독은 `mt_prune_push_sub` 로 삭제, 발송 실패는 메시지 전송에 영향 없음(`Promise.allSettled` 로 함수 종료 전 완료).
- `/api/push`: `GET?action=key`(VAPID 공개키) · `subscribe` · `unsubscribe` · `read` · `unread` · `test`(본인 기기 테스트 알림).
- 설정 시트 → **알림**: `새 메시지 알림` (`알림 켜기` / `켜짐 · 끄기` + `테스트 알림 보내기`), 상태별 안내(아이폰 일반 탭 미지원 / 권한 거부 / 켜짐 / 꺼짐).
- 읽음·배지: 앱 열기 · 탭 복귀 · `focus` · 새 메시지 자동 갱신(화면이 보일 때) → `read` + `clearAppBadge()` + 열린 알림 닫기. 숨김 탭에서는 `unread` 로 `setAppBadge(unreadCount)` 유지.
- 로그아웃 시 이 기기 구독을 `/api/push unsubscribe` + `mt_auth_logout(p_endpoint)` 로 해제하고 배지·알림 정리.

## 답장(인용) · 안드로이드 송신 버튼 1회 탭 (2026-12-24)

- `mt_messages.reply_to_id bigint null references mt_messages(id) on delete set null`(재실행 안전). `mt_message_json` 이 `reply_to_id·reply_sender_name·reply_body·reply_has_photo·reply_deleted` 반환(원본 삭제 시 `reply_deleted=true` → `삭제된 메시지예요`). `mt_chat_send(..., p_reply_to_id default null)` 은 존재하는(삭제되지 않은) 원본만 허용(`bad_reply`).
- UX: 메시지 메뉴(⋯ / 길게 누르기) → `답장` (본인·가족 메시지 모두, 삭제된 메시지 제외) → 입력창 위 미리보기 바(`{이름}에게 답장` + 원문 1줄/📷 사진 + ✕) + 입력창 자동 focus → 전송된 말풍선 맨 위 인용 블록(반투명 톤 + 왼쪽 초록 세로선). 인용 블록을 누르면 원본으로 `scrollIntoView` + 1.2초 `flash` 하이라이트. 원본이 지워지면 `원본 메시지 · 삭제된 메시지예요`.
- 안드로이드 한 번에 전송: 송신(`#sendBtn`)·사진(`#photoBtn`) 버튼의 `pointerdown`·`mousedown` 에서 `preventDefault()` 로 textarea 포커스/키보드를 유지(레이아웃 점프 없음), 전송은 `click` 하나로만 하고 `S.sending` 가드로 중복 방지, 전송 후에도 포커스 유지. `a2b1b72`·`99bd0ef` 높이 고정 로직과 함께 동작.

## 검증 결과 (2026-12-24)

- 자동 E2E(`work/maeumjaram-talk/qa.py`): **로컬 89/89 · 최종 배포본 미러 91/91 통과**, 콘솔 오류 0 · 페이지 오류 0
  - 미러 = Vercel 에서 내려받은 배포 정적 파일 + 실제 Vercel 서버리스 함수(`/api/*`) + 실제 Supabase
  - 가입 물리 검증(짧은 아이디·짧은 비번·불일치·역할 미선택), 역할 중복 가입 차단(`role_taken`), 중복 아이디 차단, 로그인/로그아웃/새로고침 유지
  - bcrypt 해시 저장·SHA-256 세션 토큰, 메시지 송수신·3.5초 폴링 자동 갱신·날짜 구분선·URL 링크·긴 글 줄바꿈
  - 사진 1280px JPEG 압축·비공개 버킷 업로드·썸네일·라이트박스, 남의 사진/메시지 삭제 API 차단(`forbidden`), 본인 메뉴에만 삭제 항목
  - 사진함: `사진 N장 · 약 X MB`, 엄마는 가족 사진 정리, 일반 구성원은 본인 사진만 삭제 버튼, 삭제 확인 창(취소 시 유지)
  - 사진함 삭제 · `사진만 삭제` · 사진 메시지 삭제 → **Storage 실제 파일 삭제 확인**, 글 없는 사진 메시지는 `삭제된 메시지예요`로 정리
  - 이모지 반응 토글(개수·내 반응·색 점), 공지 고정/접기/해제, 검색 필터·하이라이트·개수
  - 비밀번호 변경: 틀린 현재 비번·불일치·4자 미만 거부 → 성공 → 옛 비번 로그인 거부 / 새 비번 로그인 성공
  - 320 / 390 / 768 / 1024px 가로 넘침·겹침 0, 다크모드 전환
- 배포 정적 파일 13개 SHA-256 일치(불일치 0·누락 0)
- 실서비스(https://maeumjaram-talk.vercel.app)를 실제 브라우저로도 확인: 로그인 → 사진 2장이 blob URL 로 정상 표시(CORS 정상) → 로그아웃 후 정리된 로그인 화면
- 검증 후 정리: `mt_members 0 · mt_sessions 0 · mt_messages 0 · mt-chat-photos 객체 0 · 공지 해제`, 임시 Supabase PAT · Vercel 토큰 · vault 시크릿 삭제. 기존 `studies` · `study_*` · `hy_*` 무사.

- 웹 푸시·답장·안드로이드 전송 검증(2026-12-24, 커밋 `b6f8d9d` · `ad57346`): `test_push_node.js` **31/31** · `test_push.py` 로컬 **46/46** · `test_reply.py` 로컬 **29/29** · `test_composer.py` **95/95** · `test_kb_lastmsg.py` **96/96**. 배포 정적 파일 미러로도 `test_push` 46/46 · `test_reply` 29/29 · `test_composer` 95/95 · `test_kb_lastmsg` 96/96 통과.
- 배포본 확인: 정적 파일 14개 SHA-256 전부 일치, `sw.js` `200 application/javascript`(`max-age=0, must-revalidate`), `GET/POST /api/push?action=key` 가 `enabled:true` 와 VAPID 공개키(비밀값 없음) 반환, 토큰 없는 push 액션 전부 `unauthorized`.
- VAPID: `web-push` `generateVAPIDKeys()` 로 만든 새 쌍을 Vercel 환경변수에만 등록(`VAPID_PUBLIC_KEY` plain · `VAPID_PRIVATE_KEY` encrypted · `VAPID_SUBJECT` plain, production/preview/development). 실제 키로 `web-push.sendNotification` → httpbin 200/410/404 응답 확인(410/404 정리 경로).
- DB: `mt_members.last_read_message_id` · `mt_push_subscriptions`(RLS, anon/authenticated 권한 0, service_role 만) · RPC 8개 + `reply_to_id` 적용·재실행 안전 확인. 기존 `mt_*` 데이터 보존, `studies`·`hy_*` 무접촉.
- 스크린샷 `mt-push-settings.png`(390 설정 알림 섹션)·`mt-reply.png`(390 답장 미리보기 바 + 인용 블록).

## 커스텀 기능 · iOS 푸시 배너 보강 (2026-12-24)

- DB `mt-migration-v3-custom.sql`(재실행 2회 안전): `mt_settings.room_name text not null default '마음자람 톡'`, `mt_members.avatar_path text`, `mt_members.chat_bg text` 추가 + `mt_member_json`(avatar_path·chat_bg) · `mt_message_json`(avatar_path) · `mt_chat_list`(room_name·가족 avatar_path) · `mt_list_push_targets`(room_name) 갱신, RPC `mt_set_room_name`(1~20자·가족 누구나) · `mt_set_my_name`(1~12자) · `mt_set_chat_bg`(#rrggbb·빈 값 초기화) · `mt_set_avatar`(본인 `avatars/<id>-<slug>.jpg` 만·이전 경로 반환) — 전부 service_role 전용, 기존 가족 데이터 무수정
- 프로필 사진: 클라이언트 `compressAvatar`(정사각형 가운데 크롭 → 256×256 JPEG quality 0.82→필요 시 ≤45KB, 보통 15~30KB) → `avatar_upload_url` 서명 업로드 → PUT → `avatar_set`(이전 파일 Storage 실제 삭제) / `avatar_remove`. 보기 URL 은 `photo_urls` 가 `avatars/` 경로도 서명 → 기존 blob 캐시로 깜빡임 없음. 잘못된 경로는 API·SQL 양쪽에서 차단
- 사진함(`photos`)은 `mt_photos_list`(메시지 사진만) 그대로 집계 — 아바타 파일 크기 제외
- 배경색: 프리셋 6종(`#eef7f3 #f6f2ea #eaf2fb #f2eef9 #fcf0ea #f7f9f8`) + `<input type="color">` + `기본색으로`, `--chat-bg` 로 `.chat-screen`/`.msg-scroll` 즉시 반영, 다크 테마에서는 `mixHex` 로 어두운 톤(약 86% dark blend)
- 단톡방 이름·내 이름·프로필 사진·배경색 모두 3.5초 폴링으로 가족 모두의 화면에 반영. 이름을 바꾸면 말풍선 `.who` · 답장 인용 `reply_sender_name` · 공지 작성자 · 우리 가족 목록 · 사진함 · 푸시 body(보낸 사람) 모두 새 이름, 아바타 기본 글자는 새 이름 첫 글자로 갱신
- iOS 푸시 배너: `sw.js` `showNotification` 옵션에 **`renotify: true`** + tag 없으면 `mt-msg-<id|ts>` 고유 tag. `api/_push.js` 는 새 메시지 `tag: 'mt-msg-<message id>'`, 테스트 `tag: 'mt-test-<Date.now()>'`, 제목은 `room_name`. `setAppBadge(unreadCount)`/`clearAppBadge()` 기존 동작 유지
- 검증(API 모킹, 실제 `mt_*` 무접촉): `test_custom.py` **86/86** — 프리셋 6종·직접 고르기·기본색 초기화·새로고침 유지·다크 톤다운, 단톡방 이름 헤더/title/다른 가족 폴링 반영, 내 이름 말풍선·답장 인용·가족 목록·기본 글자, 프로필 사진 256×256 가운데 크롭 JPEG(업로드 바이트 검증)·상단/말풍선/가족 목록 표시·교체·제거·새로고침 유지, 320/390/768/1024 넘침·겹침 0, 콘솔 오류 0, sw.js `renotify`·고유 tag 단위 검증 · `test_push_node.js` **48/48** · 회귀 `test_composer.py` **95/95** · `test_kb_lastmsg.py` **96/96** · `test_reply.py` **29/29** · `test_push.py` **46/46**
- 스크린샷 `mt-custom-settings.png`(390, 설정의 내 프로필·이름·방 이름·배경색) · `mt-custom-chat.png`(390, 바뀐 방 이름·배경색·프로필 사진·이름·답장 인용)
- 배포 검증(커밋 `babe576`): Vercel 자동 배포 READY · 배포 정적 파일 **14/14 SHA-256 일치** · 배포본 미러로 `test_custom` **86/86** · `test_push` **46/46** · `test_composer` **95/95** · `test_kb_lastmsg` **96/96** · `test_reply` **29/29** 재통과 · 실서비스 새 액션(`room_name·my_name·chat_bg·avatar_upload_url·avatar_set·avatar_remove·photo_urls`) 모두 토큰 없음/가짜 토큰 `unauthorized` · DB `mt_migration v3` 재실행 2회 안전, 기존 가족 데이터(구성원 4명·이름·메시지) 무손상 (가족 사용으로 메시지·읽음 위치·구독만 자연 증가) · 임시 Supabase PAT·vault 시크릿 삭제

## v4 기능 — 전체 대화 삭제·공지 배너·상태 표시 제거·안 읽은 숫자·가족 일정 (2026-12-24)

- **전체 대화 삭제**: `설정` 맨 아래 `위험 영역`(엄마 계정에만 표시) → `전체 대화 삭제` → 1차 확인(대화 N개 안내, `다음`) → 2차 확인(`정말 모든 대화와 사진을 삭제할까요? 되돌릴 수 없어요.`, `전체 대화 삭제`). 서버 `mt_chat_delete_all` 이 `role = 'mom'` 을 다시 검증하고 `mt_messages` 전체 삭제 + 메시지 고정 해제 + 사진 경로 반환 → API 가 `mt-chat-photos` 의 채팅 사진(메시지 사진 + 버킷에 남은 고아 파일, **`avatars/` 는 제외**)을 Storage 에서 실제 삭제(`storageDeleteMany`, 100개씩 묶음·실패 시 개별 재시도). 화면은 즉시 `아직 대화가 없어요` 로 비워진다
- **공지 배너(접고 펴기 + 직접 작성)**: 평소엔 `📣/📌 공지` 배지 + 내용 1줄 말줄임 + `펼치기 ▾` 로 접혀 있고, 탭하면 전체 내용 + 작성자/날짜 + `접기 ▴` / `수정` / `해제`. 접고/펴기 상태는 기기별 `localStorage`(`mt.notice.open.v1`)에 기억. 메시지 메뉴 `공지 고정` 은 그대로, **설정 → 공지** 또는 배너 `수정`에서 직접 작성·수정(1~200자, 빈 값은 해제) — `mt_settings.notice_text/notice_by_role/notice_at/notice_updated_at` 에 저장하고 메시지 고정과 서로 하나만 유지(고정하면 다른 쪽을 비움). `mt_chat_list.pinned` 는 `kind: 'notice' | 'message'` 로 구분해 반환
- **상태 표시 제거**: 헤더의 `● 실시간 연결됨`/연결 끊김 문구, 우리 가족 목록의 `접속 중`/`오프라인` 과 초록 온라인 점(`.presence`)을 모두 제거. 내부 3.5초 폴링·웹 푸시·오류 토스트는 그대로
- **카톡식 안 읽은 가족 수**: `mt_message_json.unread_count` = 보낸 사람을 뺀 가족 중 `last_read_message_id < 메시지 id` 인 사람 수(삭제 메시지는 0), `mt_chat_list.members_read`([{id, role, display_name, last_read_message_id}]). 메시지 시각 옆에 노란 톤의 작은 숫자로 표시하고 0명이면 사라짐 — 다른 가족이 읽으면 다음 폴링(3.5초)에 `3 → 2 → 1 → 사라짐`
- **가족 일정 달력**: 헤더 오른쪽 `일정` 아이콘(`#calBtn`) → 바텀시트/큰 창 달력. `◀ 2026년 12월 ▶` 월 이동·`오늘`, 일~토 7열(42칸), 오늘 강조, 일정 있는 날 파란 점(`.cal-dot`), 날짜를 탭하면 그날 일정 시간순 목록(시간·제목·메모·작성자 + `수정`·`삭제`) + `+ 일정 추가` 폼(제목·날짜·시작/종료 시간·메모; 2026-12-24 수정 후 480px 미만은 날짜·시작·종료 세로 1열, 480px 이상은 날짜 1행 + 시간 2열). 가족 4명 모두 같은 달력을 보고 추가·수정·삭제(가족 누구나) — `mt_events`(RLS·service_role 전용) + `mt_events_list`/`mt_event_upsert`/`mt_event_delete`
- **DB** `mt-migration-v4-features.sql`: 재실행 2회 안전 확인, 기존 가족 데이터 무수정. SQL RPC 는 `BEGIN … ROLLBACK` 트랜잭션으로 검증(공지 작성·수정·해제·200자 제한·메시지 고정 교체, 아빠 `delete_all` `forbidden`·엄마 성공·사진 경로 반환·고정 해제, 일정 추가/수정/삭제·정렬·유효성 코드, `unread_count` 실제 가족 `last_read_message_id` 와 전수 일치, anon/authenticated 실행 권한 0)
- **검증(API 모킹 — 실제 `mt_*` 무접촉)**: `test_v4.py` **127/127** (로컬) — 위 5기능 전 흐름·폴링 감소·새로고침 유지·320/390/768/1024 가로 넘침·겹침 0·콘솔 오류 0. `test_v4_node.js` **23/23** (chat.js 새 액션·`storageDeleteMany` 묶음/개별·avatars 제외). 회귀: `test_composer` **95/95** · `test_kb_lastmsg` **96/96** · `test_reply` **29/29** · `test_push` **46/46** · `test_custom` **86/86** · `test_push_node.js` **48/48**
- **스크린샷**: `screenshots/mt-v4-chat.png`(390, 펼친 공지 배너 + 안 읽은 숫자 + 깔끔한 헤더) · `mt-v4-chat-collapsed.png`(접힌 배너) · `mt-v4-calendar.png`(가족 일정 달력 + 파란 점 + 그날 일정) · `mt-v4-settings.png`(접속 표시 없는 우리 가족 + 공지 + 맨 아래 전체 대화 삭제)

### 가족 일정 날짜·시간 칸 겹침 수정 · 프로필 아바타 확대 · 전체 대화 삭제 실패 수정 (2026-12-24)

- **가족 일정 폼 (iOS Safari 날짜·시간 칸 붙음/겹침)**: `assets/app.js` 에서 `날짜` + `.cal-time-row` 를 `.cal-when` 그리드로 묶고, `assets/styles.css` 에서 `input[type=date|time]` 에 `-webkit-appearance:none; appearance:none; box-sizing:border-box; display:block; width:100%; max-width:100%; min-width:0; min-height:44px`(+ `::-webkit-date-and-time-value` 정렬, `::-webkit-calendar-picker-indicator` margin-left:auto)을 적용. `@supports (-webkit-touch-callout:none)`(iOS)에서만 `width:auto` + flex column `align-self:stretch` 로 content-box 강제에도 넘치지 않게 함. **480px 미만(320·360·390·430 아이폰 전체)은 날짜·시작·종료 세로 1열(gap 12px)**, 480px 이상은 날짜 1행 전체 + 시작/종료 2열(gap 12px). 기존 `≤360px` 1열 규칙·시간칸 14px 가운데정렬 제거(16px 왼쪽정렬 → iOS 자동 확대 방지)
  - 검증 `work/maeumjaram-talk/test_event_form.py` **103/103** (API 모킹): 320/360/390/430/768/1024px에서 입력칸 사이 실측 간격(세로 스택 33.4px — gap 12 + 라벨, 면적 겹침 0.0, 좌우 넘침 0.0, form·field 안, 스크롤 0), 넓은 화면 start/end 가로 간격 12.0px, `appearance:none·border-box·min-height 44px`, iOS content-box 강제 시뮬·고유 최소 너비 180px 시뮬에서도 겹침 0·폼 안, 390 일정 저장·수정 폼 값 유지, 콘솔 오류 0
  - 스크린샷: `screenshots/mt-v4-event-form-390.png`(390, 세로 1열 폼)
- **프로필 아바타 확대**: 채팅 말풍선 아바타 34→**40px**(≤360px 30→36px), 헤더 내 프로필 버튼 36→**40px**(≤360px 33→38px), 설정 `내 프로필` 카드 54→**80px**(글자 30px), 설정 `우리 가족` 목록 34→**42px**(글자 17px, 행 padding 8→6px 로 시트 높이 유지). 320/390/768/1024px에서 헤더·말풍선·설정 시트 가로 넘침·겹침 0, 320px 12자 긴 이름에서도 프로필 카드 자식 겹침 0
  - 스크린샷: `screenshots/mt-avatar-larger.png`(390 채팅) · `mt-avatar-larger-settings.png`(390 설정)
- **전체 대화 삭제 실패 수정(DB 반영 완료)**: 증상 — 앱에서 `전체 대화 삭제` → "전체 대화를 삭제하지 못했어요"(API 502). 원인 — `mt_chat_delete_all` 안의 `delete from public.mt_messages;` 가 WHERE 절이 없어 PostgREST(pg_safeupdate)가 `400 {"code":"21000","message":"DELETE requires a WHERE clause"}` 로 거부(Management API SQL 테스트에서는 통과해 놓쳤음). 임시 진단 함수로 PostgREST 경유 호출 시 WHERE 없는 DELETE 는 400, `where id is not null` DELETE 는 200 임을 재현 확인
  - 수정: `supabase/mt-migration-v5-delete-all-fix.sql` (및 원본 `mt-migration-v4-features.sql` 동일 반영) — `update public.mt_messages set reply_to_id = null where reply_to_id is not null;` 로 자기 참조 FK(답장)를 먼저 끊고 `delete from public.mt_messages where id is not null;` → `mt_messages` 전체 + 고정 해제 + `photo_paths` 반환, service_role 전용 권한 유지. **실제 DB(`nwvnwhucpfjuplectnij`)에 적용·재실행 안전 확인**
  - DB 검증 `work/maeumjaram-talk/v5-sql-test.sql` (`BEGIN … ROLLBACK`, `SET LOCAL ROLE service_role`, 임시 엄마·아빠 토큰): 아빠 `forbidden`·가짜 토큰 `unauthorized`·엄마 `{ok:true, deleted:103, photo_paths:[2장]}`·삭제 후 `mt_messages 0`·공지 메시지 고정 해제·멤버 4명 유지·삭제 후 새 메시지 id 268(>267)에 `unread_count 3` → 아빠 읽으면 2 → 다시 삭제 `deleted:1` → 답장(reply_to_id) 1건 있는 상태에서도 삭제 `deleted:3` 성공. 롤백 후 실제 데이터 무변경(메시지 103·사진 2·답장 1·멤버 4·일정 1·세션 9), 진단용 임시 테이블/함수 삭제 완료. `api/chat.js` delete_all 은 RPC 성공 후 Storage 정리 실패를 try/catch 로 `photos_failed` 로만 계산해 삭제 성공을 막지 않음(변경 없음)
- 회귀: `test_v4.py` **127/127** · `test_custom.py` **86/86** · `test_composer.py` **95/95** · `test_kb_lastmsg.py` **96/96** · `test_reply.py` **29/29** · `test_push.py` **46/46**
- 배포 검증(커밋 `16044d5`): Vercel 자동 배포 · 배포 정적 파일 **14/14 SHA-256 일치** · 배포본 미러로 `test_event_form.py` **103/103** · 실서비스 `POST /api/chat {action:'delete_all'}` 가짜 토큰 → `{"ok":false,"code":"unauthorized"}`(502 아님) · DB v5 적용 후 실제 가족 데이터 무변경(메시지 103·사진 2·답장 1·멤버 4·일정 1) · 임시 Supabase PAT(`mt-delete-all-fix-temp`) 삭제, vault 임시 시크릿(`SUPABASE_PAT`·`SUPABASE_SERVICE_ROLE_KEY`) 삭제

## 공유·링크 카드·사진 묶음·라이트박스 확대·줄바꿈 (2026-12-25)

### 1. 외부 공유(share_target) · 단축어 호환
- `manifest.json` 에 `share_target`(action `/`, method `GET`, params `title`·`text`·`url`) 추가 — 안드로이드 크롬 공유 시트에서 "마음자람 톡"으로 사진 말고 링크·글을 보낼 수 있음
- `assets/app.js` `captureShareFromUrl()` 이 앱 시작 시 URL 쿼리를 읽어 **중복 제거**(text 안에 이미 있는 제목·URL, 프로토콜 없는 주소까지 비교) 후 `title → text → url` 순으로 줄바꿈 조합 → `history.replaceState` 로 쿼리 파라미터를 즉시 제거
- 로그인된 상태면 채팅 화면이 그려지자마자 `#msgInput` 에 채우고 포커스 + `autoGrow()`; 미로그인이면 `sessionStorage('mt.share.draft.v1')` 에 잠시 보관했다가 **로그인 직후** 입력창에 채움
- 아이폰 단축어 형식: `https://maeumjaram-talk.vercel.app/?text=<URL 인코딩한 내용>` (또는 `?share=<내용>`, `?title=…&url=…` 도 동일하게 동작)

### 2. 링크 붙여넣기 버튼 (아이폰/공통)
- 입력창이 비어 있을 때 입력창 위에 작은 `🔗 링크 붙여넣기` 칩(`#pasteBtn`) — 누르면 `navigator.clipboard.readText()` 로 읽어 입력창에 채움(자동 클립보드 폴링 없음). 권한 거부·미지원이면 `입력창을 길게 눌러 붙여넣기 해 주세요.` 토스트. 텍스트가 있거나 사진을 고르면 칩은 자동으로 숨김

### 3. 말풍선 안 링크·지도 카드
- 메시지의 URL 마다 둥근 흰색 반투명 카드(`제목 · 도메인/설명 · 열기 →`, `target=_blank rel=noopener noreferrer`) 자동 표시 (한 메시지 최대 3개, 버블당 3개 이상 중복 링크는 하나만)
- **패턴 카드(서버 실패에도 항상 예쁘게)**: 네이버지도(`naver.me`·`map.naver.com`·`m.place.naver.com`) 🗺️ · 카카오맵(`kko.to`·`place.map.kakao.com`·`map.kakao.com`) 📍 · 구글지도(`maps.app.goo.gl`·`goo.gl/maps`·`maps.google.com` 등) 🗺️ · 유튜브(`youtu.be`·`youtube.com`) ▶️ · 일반 웹사이트 🔗(호스트 이름)
- **서버 OG 미리보기** `POST /api/link-preview {token, url}`: 가족 세션 토큰(`mt_auth_me`) 필수 · HTTPS + 기본 포트(443)만 · IP 리터럴·localhost/.local/.internal 등 차단 · DNS 로 해석한 모든 주소가 공인 IP 인지 검사(리다이렉트도 매번 검사, 최대 3회) · 전체 3초 타임아웃 · `text/html` 만 · HTML 300KB 상한 · 토큰별 분당 40회 제한 · 성공 응답 `Cache-Control: public, max-age=0, s-maxage=86400, stale-while-revalidate=604800` + 인스턴스 메모 캐시(10분) + 클라이언트 `sessionStorage` 캐시
- **검색 하이라이트·XSS 안전**: `bodyHTML()` 은 원문을 URL/텍스트로 나눠 각각 `esc()` 후 검색어 `<mark>` — URL 은 표시 글자에만 `<mark>` 가 들어가고 `href` 는 원본을 `esc()` 한 값 그대로라 링크가 깨지지 않음. 카드 제목·설명·URL 모두 `esc()`

### 4. 사진 여러 장 전송 · 카톡식 묶음 격자 · 라이트박스 넘기기
- `#fileInput` 에 `multiple` — 한 번에 최대 **10장**(초과 선택 시 앞 10장만 담고 안내 토스트). `S.draftPhotos` 배열로 각각 1280px JPEG 압축(`compressPhoto`) → 입력창 위 **가로 스크롤 썸네일 스트립**(`N장 선택됨 · 약 X KB`, 각 사진 오른쪽 위 `✕` 로 개별 제거). 1장은 기존 단일 미리보기 그대로
- 전송: `sendCurrent()` 가 **한 장씩 순차적**으로 `photo_upload_url → PUT → send`. 캡션·`reply_to_id` 는 **첫 번째 사진에만**, 나머지는 빈 본문. pending 말풍선에 `사진 올리는 중… (1/3)` → `(2/3)` → `(3/3)` 진행 표시. 한 장 실패해도 나머지는 계속 보내고 실패 건이 있을 때만 토스트. DB 스키마·`api/chat` 변경 없음(기존처럼 1장 = 1 레코드)
- **묶음 격자**: `listHTML()` 이 같은 발신자 · 삭제 안 된 사진 메시지 · **120초 이내 연속** · 두 번째 이후는 본문·답장 없음 → 2장 이상이면 `.msg-album` 하나의 말풍선 `.photo-grid` 로 묶음. 2장·4장은 2열(`pg-2col`), 3장·5~10장은 3열(`pg-3col`), 타일 정사각형(`aspect-ratio 1/1; object-fit: cover`) 간격 3px. 캡션·답장은 첫 사진 것만, 시각·안 읽은 수·⋯ 메뉴·반응은 마지막 메시지 것. 사진 한 장 길게 누르면 그 사진 메시지 메뉴. 1장이면 기존 단일 말풍선 그대로
- **라이트박스**: 묶음 사진을 열면 `‹ / ›` 버튼 + `2 / 4` 카운터(키보드 ←/→ 도 동작). 닫기·다른 사진으로 넘기기 시 확대 자동 1x 복구
- 기존 `사진만 삭제`·`사진함`·Storage 실제 삭제·라이트박스 크게 보기 그대로

### 5. 키패드 엔터 = 줄바꿈
- `#msgInput` 의 Enter 자동전송 핸들러 제거, `enterkeyhint="enter"` 추가 — 모바일 키패드·PC 엔터 모두 줄바꿈, 전송은 오른쪽 전송 버튼으로만. `autoGrow()` 로 입력창 높이 증가, 말풍선은 `white-space: pre-wrap` 로 줄바꿈 그대로 표시

### 6. 라이트박스 확대·축소
- `#lightboxDlg { touch-action: none; }` + `#lightboxDlg img { touch-action: none; transform-origin: center; }` — viewport 메타에는 확대 금지 옵션 없음(`width=device-width,initial-scale=1,viewport-fit=cover` 유지)
- **두 손가락 핀치 1x~4x**(pointer events, 두 손가락 거리 비율 + 가운데 점 이동), **더블탭/PC 더블클릭 1x ↔ 2.5x**(누른 위치 중심), **확대 상태 한 손가락/마우스 드래그 팬 + 이미지 밖으로 안 벗어나게 클램핑**, 하단 `− / 100% / +` 버튼(1x→2x→3x→4x, 확대 상태는 `data-zoom`), 트랙패드 ctrl+wheel 도 지원. 확대 중에는 버튼·캡션이 이미지 위에 떠서 누를 수 있음(z-index)
- 검증: `work/maeumjaram-talk/test_share_album.py` **92/92** (API 모킹, 실제 `mt_*` 무접촉) — 320/390/768px 링크 카드(네이버지도·카카오맵·구글지도·유튜브·일반 OG 성공/실패) 렌더·겹침 0·가로 넘침 0·XSS 방지·검색 하이라이트+카드 공존, share_target 자동 채움·중복 제거·쿼리 제거·미로그인 후 로그인 채움·`?share=`, 붙여넣기 성공/거부 토스트, 엔터 줄바꿈·2줄 전송·pre-wrap, 11장 선택→10장 제한·개별 제거·3장 순차 전송·캡션 첫 장만·진행 상태 (1/3)(2/3)(3/3)·3장/4장(2×2) 묶음·타일 정사각형, 라이트박스 1/4→2/4→3/4·+200%·300%·전환 시 1x 복구·더블클릭 250%·팬 클램핑·핀치·터치 더블탭 1x 복귀. 콘솔 오류 0
- `api/link-preview.js` 단위 검증 `work/maeumjaram-talk/lp/run_lp_tests.py` **56/56** (quickjs) — 사설/루프백/메타데이터 IP 차단, http·비기본 포트·IP 리터럴·localhost/.local/.internal 차단, DNS 해석 결과 검사, 리다이렉트 목적지 검사·3회 제한, content-type/메타 없음/404 처리, OG 파싱·엔티티 디코딩, 메모 캐시, 401/429
- 회귀: `test_v4.py` **127/127** · `test_event_form.py` **103/103** · `test_custom.py` **86/86** · `test_kb_lastmsg.py` **96/96** · `test_composer.py` **95/95** · `test_push.py` **46/46** · `test_reply.py` **29/29**
- 스크린샷: `screenshots/mt-link-cards-390.png`(390 링크·지도 카드) · `mt-share-filled-390.png`(390 share_target 자동 채움) · `mt-multi-photo.png`(390 4장 2×2 묶음) · `mt-multi-draft-390.png`(4장 선택 썸네일 스트립) · `mt-lightbox-zoom.png`(라이트박스 250% 확대)
- `sw.js` 변경 없음(network-first 로 `manifest.json`·`assets/app.js` 즉시 반영, `/api/*` 는 가로채지 않음)

### 스크린샷 (`screenshots/`)

- `mt-login.png` — 390px 로그인 화면
- `mt-chat-mobile.png` — 390px 가족 대화(공지 배너 · 날짜 구분선 · 사진 · 이모지 반응)
- `mt-chat-tablet.png` — 1024px 태블릿
- `mt-settings.png` — 390px 설정 시트(가족 · 사진 관리 · 비밀번호 변경)
- 추가: `mt-signup.png`, `mt-photos.png`(사진함), `mt-lightbox.png`, `mt-dark.png`, `mt-320.png`, `mt-live.png`(실서비스)

