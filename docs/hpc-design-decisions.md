# SIREN HPC 설계 결정 사항

SIREN HPC(HPC망)의 frontend·backend·CLI를 만들 때 **바꾸지 않고 지켜야 하는 결정**을 모았다.
"어떻게"(API 모양·스키마)는 [backend-guideline.md](backend-guideline.md)·[liberty-generator-api.md](liberty-generator-api.md)에 있다.
OA와 주고받는 계약은 OA 저장소 `SensorDesiginWorkflow/docs/08-service-integration.md` §5가 정본이다.
결정을 바꿀 때는 이 문서를 먼저 고치고, 날짜와 이유를 남긴다.

- 결정일: 2026-12-17
- 실제 값(과제 코드·서버·계정·토큰)은 저장소에 넣지 않는다. 예시는 전부 가짜 값이다.

---

## 1. 시스템 경계

| ID | 결정 | 이유 |
|---|---|---|
| D-01 | SIREN은 **OA망 SIREN**(저장소 `SensorDesiginWorkflow`)과 **HPC망 SIREN**(이 저장소)으로 나뉜다. 두 망은 분리돼 있고 사용자는 HPC를 VM(vwp, Firefox만)으로 쓴다. | 망 분리 |
| D-02 | 설계 데이터를 다루는 도구는 전부 HPC 화면에 둔다. **화면(GUI) = frontend**, **검사·생성·변환 = 도구별 CLI**, **CLI 실행·저장·OA 연동 = HPC backend**. frontend는 파일을 직접 만들지 않는다. | PyQt 앱을 웹 + CLI로 나누기 위해 |
| D-03 | HPC 화면에서 OA로 가는 **링크·버튼을 두지 않는다**(앱 바의 OA 버튼 없음). OA 주소를 알려야 할 때는 **복사만** 제공하고 "OA망 PC에서" 열라고 쓴다. | HPC VM에서는 OA가 열리지 않는다 |
| D-04 | 망을 넘는 것은 **서버 간 JSON**뿐이다(HPC backend ↔ OA api, Service Manage의 HPC 서비스 토큰). 파일은 넘지 않는다. | OA 설계 원칙과 같다 |
| D-05 | backend는 사내 하네스로 만든다. 이 저장소의 `web/src/api/mock/*`는 기대 동작의 예시이고, 이름·경로는 하네스에서 바꿔도 되지만 **이 문서의 결정은 바꾸지 않는다**. | — |

## 2. 사용자·인증

| ID | 결정 |
|---|---|
| D-10 | HPC에는 **사용자 DB가 없다**. 사람은 `userId`(= Knox ID = unixId)로만 저장한다. 이름·부서·메일은 DB에 저장하지 않는다. |
| D-11 | 로그인은 `POST /auth/sso-login`(ADSSO), 개발은 `POST /auth/dev-login {unixId}`. 응답 `AuthTokenResponse { accessToken, tokenType, expiresIn, user: UserDto }`. 화면의 이름·부서는 **로그인 응답(SSO 클레임)에서만** 온다. |
| D-12 | 이후 모든 요청은 `Authorization: Bearer`. 없거나 만료면 `401 UNAUTHENTICATED`. |
| D-13 | DB·기록에는 Knox ID만 쓴다. 화면에도 다른 사람은 Knox ID로 보인다(HPC는 이름을 찾을 곳이 없다). |

## 3. 과제와 권한 — OA가 정본

| ID | 결정 |
|---|---|
| D-20 | 과제 생성·수정·멤버 관리는 **OA에서만** 한다. HPC에는 과제를 만들거나 멤버를 바꾸는 화면·API가 없다. |
| D-21 | HPC는 과제·멤버를 **저장하지 않고 OA에 묻는다**: `GET {OA}/hub/hpc/projects?userId=`(내가 멤버인 과제), `GET {OA}/hub/hpc/projects/:slug/access?userId=`(한 과제의 접근). |
| D-22 | 판정 기준은 **OA 과제의 멤버 명단**이다. OA의 Admin 예외·목업 과제 예외는 HPC에 적용하지 않는다. |
| D-23 | HPC backend는 **과제 범위 API(`/projects/:slug/**`) 전부**에서 멤버인지 확인하고, 아니면 `403 PROJECT_FORBIDDEN`. 화면에서 숨기는 것은 편의일 뿐이다. |
| D-24 | OA 응답은 **60초까지** 캐시해도 된다. OA에 닿지 않고 캐시도 없으면 **거절**한다. 권한을 넓히는 쪽으로 실패하지 않는다. |
| D-25 | 과제 목록에는 **내가 멤버인 과제만** 보인다. |
| D-26 | HPC 화면·API에는 **멤버 목록·내 역할·과제 상태·카운트를 싣지 않는다**. `ProjectSummaryDto = { slug, code, name, createdAt, updatedAt }`. |
| D-27 | 멤버가 아닌 과제에 들어오면 잠금 화면을 보여 준다. 이 화면은 다음을 지킨다. <br>• **"멤버 권한 신청은 HPC망이 아니라 OA망에서 합니다"**를 눈에 띄게(경고 상자) 쓴다. <br>• 순서를 적는다: ① 주소 복사 ② **OA망 PC** 브라우저에서 SIREN 접속 ③ 과제 찾아 멤버 신청. <br>• 주소 `https://siren.samsungds.net/`(`web/src/config/oa.ts`)는 **링크가 아니라 읽기 전용 입력 + 복사 버튼**으로 둔다. |
| D-28 | 과제 식별자 `slug` = OA 과제 `{code}-{revision}` 소문자(예: `s5kjmbsp03-evt0`). 주소에 쓴다. OA로 보낼 때는 `code`·`revision`을 따로 보낸다. |

## 4. 데이터 저장 — 무엇을 어디에

| 데이터 | 어디에 | 비고 |
|---|---|---|
| 도구 설정(config) | **HPC DB** | §5. 사람은 userId만 |
| 실행 기록(action log) | **OA DB** | §6. HPC DB에는 이력 테이블을 두지 않는다(config 행에 마지막 Generate 시각·횟수만) |
| 설계 결과물(.lib/.db/로그) | **HPC 파일시스템**(사용자가 고른 Output Path)에만 | DB에 넣지 않는다. OA로도 보내지 않는다(이름·개수·경로만) |
| 화면에서 편집 중인 내용 | 브라우저 localStorage(사용자·과제별 임시본) | 서버 저장은 사용자가 "저장"을 눌렀을 때만 |
| 과제·멤버 | OA | HPC는 묻기만(§3) |

## 5. Liberty Generator config

| ID | 결정 |
|---|---|
| D-40 | config의 형식은 **PyQt 앱의 Export 형식 그대로**다: `{ format: "liberty_generator_config", version: 1, user_config, udc_settings, step3_settings }`. **파일 Import/Export, DB payload, CLI 입력이 모두 이 한 형식**이다. |
| D-41 | PyQt에서 Export한 파일을 웹에서 Import할 수 있어야 하고, 웹에서 Export한 파일을 PyQt에서 열 수 있어야 한다. |
| D-42 | 화면 모델 ↔ PyQt 형식 변환은 frontend 한 곳(`web/src/lib/liberty/pyqtFormat.ts`)에서만 한다. **모르는 키는 지우지 않고 보존**한다. |
| D-43 | backend는 payload를 해석해 고치지 않고 그대로 저장한다. `format`·`version`만 검사하고(틀리면 `422 VALIDATION_FAILED`), 내용 검사는 CLI가 한다. |
| D-44 | config는 **과제별**로 저장한다. 이름은 과제 안에서 유일하다(`409 CONFIG_NAME_TAKEN`). |
| D-45 | 같은 과제 멤버는 누구나 불러오고 **덮어쓸** 수 있다. 덮어쓰기는 `ifRevision`이 현재 revision과 같을 때만 된다. 다르면 `409 CONFIG_STALE`이고, 화면은 "새 config로 저장"으로 바꿔 준다. |
| D-46 | 저장할 때마다 `revision + 1`. 기록하는 사람은 `created_by`·`updated_by`(userId)뿐이다. |
| D-47 | 삭제는 **만든 사람만** 한다(`403 CONFIG_FORBIDDEN`). |
| D-48 | 화면 머리에 불러온 config 이름·rev와 **"저장 안 됨"** 표시를 둔다. 저장 버튼은 "덮어쓰기(rev.N → N+1) / 새 config로 저장" 중 하나를 고르게 한다. |

## 6. Generate와 실행 기록(action log)

| ID | 결정 |
|---|---|
| D-50 | Generate는 **저장된 config(id + revision)로만** 돈다. 저장 안 된 변경이 있으면 Generate 전에 저장 창이 뜬다("저장하고 Generate"). 요청은 `{ configId, configRevision }`이고, revision이 다르면 `409 CONFIG_STALE`. |
| D-51 | backend는 DB payload를 job 폴더의 `config.json`으로 쓰고 CLI를 띄운다(`liberty-gen generate --config … --out …`). |
| D-52 | **Generate를 누르면** 실행 기록을 OA에 남긴다. `.lib`만 만들고 `.db` 변환을 안 해도 남는다. 사용 이력은 OA의 Project Information → **Tool Usage** 탭에서 본다. |
| D-53 | 기록은 `POST {OA}/hub/events/tool-run` 하나로 보낸다. **상태가 바뀔 때마다 같은 `hpcRunId`로 그 실행의 지금 모습 전체**를 보낸다(멱등 upsert, PATCH 없음). |
| D-54 | 상태는 `started` → (`lib_done` \| `failed`) → (`db_done` \| `db_failed`)로만 나아간다. 보내는 시점: 시작 직후, `.lib` 단계 끝, `.db` 변환 끝(했을 때만). |
| D-55 | 기록에 넣는 것은 `tool`, `projectCode`, `projectRevision`, `userId`, `config{id,name,revision}`, `outputs{outputPath, libCount, dbCount, libFiles, dbFiles}`, `message`, 시각들뿐이다. **파일 내용·설정 내용은 넣지 않는다.** DTO에 없는 키를 넣으면 OA가 400으로 거절한다. |
| D-56 | OA 호출이 실패해도 생성은 멈추지 않는다. `Job.actionLog = { status: pending\|sent\|failed, oaRunId?, error? }`로 화면에 보이고, backend가 재시도 큐로 다시 보낸다. |
| D-57 | 실행한 사람이 그 과제 멤버가 아니면 OA가 403으로 거절한다. HPC의 권한 검사 누락을 드러내기 위해서다. |
| D-58 | OA의 Job/Action(파이프라인)과는 무관하다. HPC에는 Action을 지원하는 도구가 아직 없다. |

## 7. 화면 정책

| ID | 결정 |
|---|---|
| D-60 | UI는 OA SIREN과 같은 디자인(토큰·앱 바·좌측 메뉴·SubHeader·표)이다. HPC는 **한국어만, 라이트 테마만** 쓴다(언어·테마 메뉴 없음). |
| D-61 | 앱 바에 User Guide를 두지 않는다. **도구 화면마다 [가이드] 버튼**이 그 도구의 사용자 가이드 HTML을 새 창(popup)으로 연다. 경로는 `config/tools.ts`의 `guide`다. Liberty Generator는 PyQt 가이드를 그대로 쓴다(`public/guides/liberty-generator.html`). |
| D-62 | 화면 용어는 PyQt 앱의 항목 이름(PDK Folder, Corner, Validate, Generate …)을 그대로 두고, 나머지 문장은 한국어로 쓴다. 필수 칸 표시는 "필수 입력 / 필수 선택"이다. |
| D-63 | 단계 규칙은 1 → 2 → 3 → 4 순서다. "다음"은 그 단계의 Validate를 통과해야 열린다. 앞 단계로 돌아가면 그 단계의 검증이 풀린다. |

## 8. 성능 — vwp Firefox

| ID | 결정 |
|---|---|
| D-70 | 경로 입력은 **타자마다 서버에 묻지 않는다**. 폴더 목록을 한 번 받아 30초 캐시하고, 브라우저에서 거른다. 동시에 같은 폴더를 두 번 묻지 않고, 필요 없어진 요청은 끊는다(`lib/fsCache.ts`, `components/liberty/PathInput.tsx`). |
| D-71 | 경로 입력 칸은 자기 상태를 가지고 blur·Enter·선택·400ms 뒤에만 전체 설정에 반영한다(화면 전체가 타자마다 다시 그려지지 않게). |
| D-72 | 긴 목록(Browse 창, 파일 뷰어)은 **보이는 줄만 그린다**(가상 스크롤, 일반 div). 자동완성 후보는 최대 50개다. |
| D-73 | backend `fs/list`는 한 폴더만 `scandir`로 읽고 **파일마다 stat하지 않는다**. `limit`(기본 5000)을 넘으면 자르고 `truncated: true`다. `path`가 폴더가 아니면 부모 폴더를 준다. |
| D-74 | 허용 루트 밖 경로는 `403 PATH_FORBIDDEN`이다. 심볼릭 링크·`..`는 실제 경로로 검사한다. |

## 9. 에러 코드

`401 UNAUTHENTICATED` · `403 PROJECT_FORBIDDEN` · `404 PROJECT_NOT_FOUND` · `404 CONFIG_NOT_FOUND` · `409 CONFIG_STALE` · `409 CONFIG_NAME_TAKEN` ·
`403 CONFIG_FORBIDDEN` · `422 VALIDATION_FAILED` · `403 PATH_FORBIDDEN`. 본문은 `{ code, message, details? }`이고, `message`는 사용자에게 그대로 보여 줄 한국어다.

## 10. 열린 문제

- OA 과제의 `code`·`revision`을 OA에서 고칠 수 있다(OA 2026-12-08 결정). 바뀌면 HPC의 slug와 config의 과제 연결이 끊긴다. → HPC config 테이블에 OA `oaProjectId`도 같이 저장해 두기를 권한다(`/hub/hpc/projects` 응답에 있다).
- HPC 서비스 토큰을 HPC backend 어디에 보관할지는 하네스 쪽 보안 정책을 따른다.
