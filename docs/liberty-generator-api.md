# Liberty Generator — backend API 계약 (초안)

frontend가 부르는 엔드포인트. 타입은 `web/src/api/liberty/types.ts`가 정본이고, 목업 구현
`web/src/api/mock/libertyMock.ts`가 기대 동작의 예시다. HPC 개발 쪽에서 확정하면서 바꿔도 된다
(바꾸면 `types.ts`·`libertyApi.ts`도 같이 고친다).

- 기본 경로: `SIREN_HPC_API` (예: `http://<hpc-host>:44302/api/v1`)
- 응답은 `{ "data": <T> }` 로 감싼다(`ApiEnvelope<T>`).
- 경로(`path`)는 전부 HPC 파일시스템의 절대 경로다.

| 메서드 · 경로 | 요청 | 응답 | CLI (예시) |
|---|---|---|---|
| `GET /projects/:projectId/tools/liberty/config` | | `LibertyConfig \| null` | — (DB/파일 저장) |
| `PUT /projects/:projectId/tools/liberty/config` | `LibertyConfig` | | — |
| `GET /fs/list?path=` | | `{ path, entries: FsEntry[] }` | — (Browse 다이얼로그) |
| `GET /fs/read?path=&maxLines=` | | `FileContent` | — (파일 뷰어) |
| `POST /tools/liberty/validate/step1` | `InputPaths` | `Step1Result` | `liberty-gen validate step1` |
| `POST /tools/liberty/sweep-export` | `{pdk_folder, dff_cell_name, lut_table, output_folder}` | `SweepExportResult` | `liberty-gen sweep-export` |
| `POST /tools/liberty/ports` | `{port_list_file}` | `PortPin[]` | `liberty-gen ports` |
| `POST /tools/liberty/validate/step2` | `LibertyConfig` | `ValidateResult` | `liberty-gen validate step2` |
| `POST /tools/liberty/check-dbs-pins` | `{port_list_file, pattern}` | `DbsCheckResult` | `liberty-gen check-dbs-pins` |
| `POST /tools/liberty/validate/step3` | `LibertyConfig` | `ValidateResult` | `liberty-gen validate step3` |
| `POST /projects/:projectId/tools/liberty/jobs/generate` | `LibertyConfig` | `Job` | `liberty-gen generate --config <job>/config.json --out <output_path>` |
| `POST /projects/:projectId/tools/liberty/jobs/convert-db` | `{lib_paths: string[]}` | `Job` | `liberty-gen convert-db --lib ...` (lc_shell read_lib / write_lib) |
| `GET /tools/liberty/jobs/:jobId` | | `Job` | — (frontend가 1초마다 조회) |

## 동작 메모

- **ValidateResult.missing** — 비어 있어 실패한 칸의 field id. 화면이 그 칸을 빨간 "Must fill/Must select"로 표시한다.
  id 규칙은 `pages/liberty/Step2Udc.tsx`, `Step3Settings.tsx`와 목업을 참고.
- **Step1Result** — 단계별(PDK Folder / Port List / DBS Simulation) 통과 여부, 상세 줄, PDK `.lib*`·DBS `.mt0` 파일 이름.
  PDK/DBS 추천(★)과 자동 매칭은 frontend가 파일 이름으로 계산한다(`lib/liberty/fileMatch.ts`, PyQt `udc_field_defs` 이식).
- **Job** — `status`(queued/running/succeeded/failed), `progress`(0..1), `done/total`, `files`(생성된 파일), `log`(CLI 출력 줄).
  CLI는 진행 상황을 줄 단위 JSON 등으로 내고 backend가 job에 반영한다.
- Sweep Data export는 선택 기능이라 Validate 없이 바로 실행한다.
