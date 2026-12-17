# Liberty Generator — backend API 계약 (초안)

타입은 `web/src/api/liberty/types.ts`가 정본이고, 목업 `web/src/api/mock/libertyMock.ts`가 기대 동작의 예시다.
공통 규칙(인증·멤버십·에러·config DB·OA 실행 기록)은 [backend-guideline.md](backend-guideline.md).

- 기본 경로: `SIREN_HPC_API` (예: `http://<hpc-host>:44302/api/v1`). 응답은 `{ "data": <T> }`.
- **모든 경로가 과제 범위**(`/projects/:slug/…`)이고 멤버가 아니면 403 `PROJECT_FORBIDDEN`.
- `path`는 전부 HPC 파일시스템의 절대 경로다.
- 검사 요청의 `PyqtConfigPayload`는 PyQt Export 형식(guideline §4.3) 그대로다.

`P = /projects/:slug`, `L = P/tools/liberty`

| 메서드 · 경로 | 요청 | 응답 | CLI (예시) |
|---|---|---|---|
| `GET P/fs/list?path=&limit=` | | `FsListResult` | — (경로 자동완성·Browse) |
| `GET P/fs/read?path=&maxLines=` | | `FileContent` | — (파일 뷰어) |
| `POST L/validate/step1` | `InputPaths` | `Step1Result` | `liberty-gen validate step1` |
| `POST L/sweep-export` | `{pdk_folder, dff_cell_name, lut_table, output_folder}` | `SweepExportResult` | `liberty-gen sweep-export` |
| `POST L/ports` | `{port_list_file}` | `PortPin[]` | `liberty-gen ports` |
| `POST L/validate/step2` | `PyqtConfigPayload` | `ValidateResult` | `liberty-gen validate step2` |
| `POST L/check-dbs-pins` | `{port_list_file, pattern}` | `DbsCheckResult` | `liberty-gen check-dbs-pins` |
| `POST L/validate/step3` | `PyqtConfigPayload` | `ValidateResult` | `liberty-gen validate step3` |
| `GET/POST L/configs`, `GET/PUT/PATCH/DELETE L/configs/:id` | guideline §4 | | — (HPC DB) |
| `POST L/jobs/generate` | `{configId, configRevision}` | `Job` | `liberty-gen generate --config <job>/config.json --out <output_path>` |
| `POST L/jobs/convert-db` | `{generateJobId, libPaths}` | `Job` | `liberty-gen convert-db --lib …` (lc_shell read_lib / write_lib) |
| `GET L/jobs/:id` | | `Job` | — (1초마다 조회) |

## 동작 메모

- **ValidateResult.missing** — 비어 있어 실패한 칸의 field id. 화면이 그 칸을 빨간 "필수 입력/필수 선택"으로 표시한다.
- **Step1Result** — 단계별(PDK Folder / Port List / DBS Simulation) 통과 여부, 상세 줄, PDK `.lib*`·DBS `.mt0` 파일 이름.
  PDK/DBS 추천(★)과 자동 매칭은 frontend가 파일 이름으로 계산한다(`lib/liberty/fileMatch.ts`).
- **Job** — `status`, `progress`, `done/total`, `files`, `log`에 더해 `configId/configName/configRevision`, `requestedBy`(userId),
  `actionLog`(OA 실행 기록 전송 상태).
- Sweep Data export는 선택 기능이라 Validate 없이 바로 실행한다.
