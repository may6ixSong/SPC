# SIREN HPC backend 가이드라인 (목업 기준 설계)

backend는 사내 하네스로 개발한다. 이 문서와 `web/src/api/mock/*`는 **frontend가 기대하는 계약**을 적어 둔 것이고,
하네스 쪽에서 구현하며 이름·경로를 바꿔도 된다(바꾸면 `web/src/api/**`도 같이 고친다).
Job/pipeline(OA의 Action과 연결되는 것)은 HPC에 해당 도구가 없어 여기서 다루지 않는다.

## 1. 원칙

| # | 규칙 |
|---|---|
| P1 | **HPC에는 사용자 DB가 없다.** 사람은 `userId`(= unixId, Knox ID)로만 남긴다. 이름·부서·메일은 DB에 저장하지 않는다. 화면의 이름·부서는 로그인 응답(SSO 클레임)에서만 온다. |
| P2 | **설계 결과물은 DB에 저장하지 않는다.** `.lib`/`.db`/로그 파일은 사용자가 지정한 HPC 파일시스템 경로(Output Path)에만 생긴다. DB에는 **도구 설정(config)** 만 저장한다. |
| P3 | **과제는 OA SIREN이 정본이다.** 과제 생성·수정·멤버 관리는 OA에서만 한다. HPC는 과제와 멤버십을 읽기만 한다(동기화 방식은 하네스 쪽에서 정한다 — OA→HPC 단방향). |
| P4 | **과제 범위 API는 전부 멤버십을 검사한다.** `/projects/:slug/**` 요청마다 요청자가 그 과제의 멤버인지 보고, 아니면 `403 PROJECT_FORBIDDEN`. 과제 목록은 내가 멤버인 과제만 준다. 화면에서 숨기는 것은 편의일 뿐이다. |
| P5 | HPC 응답에는 **멤버 목록·내 역할·과제 상태를 싣지 않는다**(화면에 보이지 않는다). 멤버 신청은 OA망에서 한다 — 화면은 403을 받으면 OA망 PC에서 `https://siren.samsungds.net/`로 신청하라고 안내한다. |
| P6 | **실행 기록(action log)은 OA에 남긴다.** Generate를 누르면 HPC backend가 OA로 기록을 보낸다(§5). HPC DB에는 실행 이력을 두지 않는다(config 행에 마지막 Generate 시각·횟수 정도만). |
| P7 | 화면 언어는 한국어, 테마는 라이트 하나. 에러 `message`는 사용자에게 그대로 보여 줄 수 있는 한국어로 쓴다. |

## 2. 인증

| 메서드 · 경로 | 요청 | 응답 |
|---|---|---|
| `POST /auth/sso-login` | (ADSSO) | `AuthTokenResponse { accessToken, tokenType, expiresIn, user: UserDto }` |
| `POST /auth/dev-login` | `{ unixId }` — 개발 환경에서만 | 위와 같음 |

이후 모든 요청은 `Authorization: Bearer <accessToken>`. 토큰이 없거나 만료되면 `401 UNAUTHENTICATED`.
`UserDto`는 토큰을 만들 때 SSO 클레임으로 채우며 DB에서 읽지 않는다(P1).

## 3. 과제

| 메서드 · 경로 | 응답 | 비고 |
|---|---|---|
| `GET /projects` | `ProjectSummaryDto[]` | 내가 멤버인 과제만 |
| `GET /projects/:slug` | `ProjectDto` | 없으면 404 `PROJECT_NOT_FOUND`, 멤버가 아니면 403 `PROJECT_FORBIDDEN` |

`ProjectSummaryDto = { slug, code, name, createdAt, updatedAt }` — 역할·상태·멤버·카운트는 없다(P5).

## 4. Liberty Generator config 저장 (HPC DB)

### 테이블 `liberty_config`

| 열 | 타입 | 설명 |
|---|---|---|
| `id` | string PK | |
| `project_slug` | string | 과제 |
| `name` | string | **과제 안에서 유일** (`UNIQUE(project_slug, name)`) |
| `memo` | string | |
| `revision` | int | 저장할 때마다 +1 (낙관적 동시성) |
| `payload` | JSON | **PyQt 앱 Export 형식 그대로**(§4.3) |
| `created_by`, `updated_by` | string | userId만 |
| `created_at`, `updated_at` | timestamp | |
| `last_generated_at`, `last_generated_by`, `generate_count` | | Generate 때 갱신 |

### API (`/projects/:slug/tools/liberty/configs`)

| 메서드 · 경로 | 요청 | 응답 | 실패 |
|---|---|---|---|
| `GET …/configs` | | `SavedConfigSummary[]` (payload 없음) | |
| `GET …/configs/:id` | | `SavedConfigDto` | 404 `CONFIG_NOT_FOUND` |
| `POST …/configs` | `{ name, memo, payload }` | `SavedConfigDto` (rev 1) | 409 `CONFIG_NAME_TAKEN`, 422 `VALIDATION_FAILED`(형식 아님) |
| `PUT …/configs/:id` | `{ payload, ifRevision }` | `SavedConfigDto` (rev+1) — **덮어쓰기** | 409 `CONFIG_STALE`(그 사이 다른 사람이 저장) |
| `PATCH …/configs/:id` | `{ name?, memo? }` | `SavedConfigSummary` | 409 `CONFIG_NAME_TAKEN` |
| `DELETE …/configs/:id` | | 204 | 403 `CONFIG_FORBIDDEN`(만든 사람만 지운다) |

- 같은 과제 멤버면 누구나 불러오고 덮어쓸 수 있다. 덮어쓰기는 `ifRevision`이 현재 revision과 같을 때만 성공한다.
  화면은 `CONFIG_STALE`을 받으면 "새 config로 저장"으로 바꿔 준다.
- 화면은 저장하지 않은 편집을 브라우저(localStorage)에 임시로 둔다. 서버에 저장하는 것은 사용자가 "저장"을 누를 때뿐이다.

### 4.3 payload 형식 = PyQt Export 형식

```jsonc
{
  "format": "liberty_generator_config",
  "version": 1,
  "user_config":   { /* Step 1 입력 경로 등 — PyQt user_config 그대로 */ },
  "udc_settings":  { "common": {…}, "liberty_settings": [ {…}, … ], … },
  "step3_settings":{ "scalars": {…}, "voltage_map": {…}, "pins": {…}, "output_path": "…" }
}
```

- PyQt에서 Export한 파일을 웹에서 Import할 수 있고, 그 반대도 된다. **파일·DB·CLI 입력이 모두 이 한 형식**이다.
- 웹 화면 모델 ↔ 이 형식 변환은 `web/src/lib/liberty/pyqtFormat.ts`가 한다(키 대응표는 파일 머리 주석).
  모르는 키는 지우지 않고 그대로 돌려 보낸다 — backend도 payload를 해석해 고치지 말고 그대로 저장한다.
- backend는 `format`/`version`만 검사한다. 내용 검사는 CLI(`liberty-gen validate …`)가 한다.

## 5. Generate와 실행 기록(OA action log)

1. **Generate는 저장된 config로만 돈다.** 요청: `POST /projects/:slug/tools/liberty/jobs/generate { configId, configRevision }`.
   revision이 현재와 다르면 409 `CONFIG_STALE`. 화면은 저장 안 된 변경이 있으면 Generate 전에 저장(덮어쓰기/새 config)을 받는다.
2. backend는 DB의 payload를 job 폴더에 `config.json`으로 쓰고 CLI를 띄운다:
   `liberty-gen generate --config <job>/config.json --out <output_path>`.
3. **시작하자마자** OA로 실행 기록을 만든다(HPC backend → OA backend, 서버 간 호출). `.lib`만 만들고 `.db` 변환을 안 해도 기록은 남는다.

```http
POST {OA}/hub/events/tool-run
{
  "tool": "liberty-generator",
  "projectCode": "S5KJMBSP03", "projectSlug": "s5kjmbsp03-evt0",
  "userId": "sdp.op",
  "config": { "id": "cfg_…", "name": "…", "revision": 4 },
  "hpcJobId": "job_…",
  "status": "started",
  "startedAt": "2026-12-17T02:11:46Z"
}
→ { "runId": "oarun_…" }
```

4. 단계가 끝날 때 같은 기록을 갱신한다: `PATCH {OA}/hub/events/tool-run/:runId`
   - `.lib` 생성 끝: `{ status: "lib_done" | "failed", outputs: { libCount, outputPath }, finishedAt }`
   - `.db` 변환 끝(했을 때만): `{ status: "db_done" | "db_failed", outputs: { dbCount } }`
5. OA 호출이 실패해도 생성은 멈추지 않는다. `Job.actionLog = { status: pending|sent|failed, oaRunId?, error? }`로 화면에 알리고,
   backend가 나중에 다시 보낸다(재시도 큐).
6. 기록 내용에 설계 데이터(파일 내용)는 넣지 않는다 — 누가·언제·어느 과제·어느 config(rev)·몇 개를 만들었는지만.

> OA 쪽(이 이벤트를 받아 저장하고 화면에서 보여 주는 부분)은 `SensorDesiginWorkflow`에서 따로 구현해야 한다.

### Job API

| 메서드 · 경로 | 요청 | 응답 |
|---|---|---|
| `POST …/jobs/generate` | `{ configId, configRevision }` | `Job` |
| `POST …/jobs/convert-db` | `{ generateJobId, libPaths }` | `Job` (같은 OA 기록을 갱신) |
| `GET …/jobs/:id` | | `Job` — 화면이 1초마다 조회 |

## 6. 파일시스템 API — vwp Firefox에서 경로 찾기가 버벅이지 않게

| 메서드 · 경로 | 응답 |
|---|---|
| `GET /projects/:slug/fs/list?path=&limit=5000` | `{ path, entries: FsEntry[], truncated }` |
| `GET /projects/:slug/fs/read?path=&maxLines=` | `FileContent` |

- **한 번에 한 폴더만**, `scandir`로 읽고 파일마다 `stat`하지 않는다(크기는 `DirEntry`에서 공짜로 얻을 때만). NFS에서 `stat` 수천 번이 가장 느리다.
- `limit`을 넘으면 자르고 `truncated: true`. 정렬은 폴더 먼저, 이름순.
- `path`가 폴더가 아니면 그 부모 폴더를 준다(자동완성이 입력 중인 경로를 그대로 보낸다).
- 허용 루트(예: `/home/<userId>`, 과제 공유 영역) 밖이면 403 `PATH_FORBIDDEN`. `..`·심볼릭 링크로 빠져나가지 못하게 실제 경로로 검사한다.
- frontend가 하는 일(참고): 폴더 목록 30초 캐시·같은 요청 합치기·안 쓰는 요청 취소(`lib/fsCache.ts`), 타자마다 요청하지 않고 받아 둔 목록을
  브라우저에서 거르기(`components/liberty/PathInput.tsx`), 보이는 줄만 그리기(Browse 창·파일 뷰어).

## 7. 에러

본문은 `ApiErrorBody { code, message, details? }`.

| HTTP | code | 언제 |
|---|---|---|
| 401 | `UNAUTHENTICATED` | 토큰 없음·만료 |
| 403 | `PROJECT_FORBIDDEN` | 과제 멤버 아님 |
| 404 | `PROJECT_NOT_FOUND` | 과제 없음 |
| 404 | `CONFIG_NOT_FOUND` | config 없음 |
| 409 | `CONFIG_STALE` | `ifRevision`/`configRevision`이 현재와 다름 |
| 409 | `CONFIG_NAME_TAKEN` | 같은 과제에 같은 이름 |
| 403 | `CONFIG_FORBIDDEN` | 만든 사람이 아닌데 삭제 |
| 422 | `VALIDATION_FAILED` | payload `format`/`version`이 맞지 않음 등 |
| 403 | `PATH_FORBIDDEN` | 허용 루트 밖 경로 |
