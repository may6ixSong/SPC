# SIREN HPC

SIREN은 두 시스템으로 나뉜다.

| | SIREN OA (OA망) | SIREN HPC (HPC망) |
|---|---|---|
| 저장소 | `SensorDesiginWorkflow` | **이 저장소** |
| 역할 | 프로젝트·마일스톤·산출물 관리, 프로젝트 생성 | 설계 데이터 조작(liberty 생성 등), Smart D&E(PDK/DK) 조회 |
| 프로젝트 | 만든다 | OA에서 만든 프로젝트를 읽어 같은 프로젝트로 들어간다 |

설계 데이터를 다루는 도구는 전부 SIREN HPC frontend에 화면을 두고, 실제 작업은 CLI가 한다.
첫 도구는 **Liberty Generator**(기존 PyQt 앱 `LibertyGenScript`의 UI를 옮긴 것)이다.

```
SIREN HPC web (web/) ──HTTP──▶ SIREN HPC backend ──spawn──▶ liberty-gen CLI (검사·생성·.db 변환)
                                   │   │
                                   │   └── HPC 파일시스템 (PDK, DBS, Port List, OUTPUT) — 설계 결과물은 여기에만
                                   ├── HPC DB: 도구 설정(config)만, 사람은 userId만
                                   └──▶ SIREN OA: 실행 기록(action log) 전송 · 과제/멤버십은 OA가 정본
```

- 구성: [docs/architecture.md](docs/architecture.md)
- **설계 결정 사항**: [docs/hpc-design-decisions.md](docs/hpc-design-decisions.md) — 바꾸지 않는 정책(권한·저장 위치·실행 기록·형식·성능)
- **backend 가이드라인**: [docs/backend-guideline.md](docs/backend-guideline.md) — 원칙·인증·config DB·OA 실행 기록·파일시스템·에러
- Liberty Generator API: [docs/liberty-generator-api.md](docs/liberty-generator-api.md)

## 현재 상태 (목업)

- `web/` — frontend만 있다. **backend와 CLI는 없다**(사내 하네스로 구현). `VITE_USE_MOCK=true`면 목업으로 끝까지 돈다.
- UI는 SIREN OA와 같은 디자인이고, HPC는 **한국어 · 라이트 테마만** 쓴다. 앱 바에 OA 이동 버튼·User Guide는 없다.
- 도구마다 화면 오른쪽 위 **가이드** 버튼이 사용자 가이드 HTML을 새 창으로 연다.
- 내가 멤버인 과제만 보이고 들어갈 수 있다. 멤버가 아니면 OA망 PC에서 신청하라는 안내와 주소 복사를 보여 준다.

## 실행

```bash
cd web
npm install
npm run dev          # http://localhost:5174, 목업 모드
npm run dev:hpc      # .env.hpc — 실제 HPC backend (VITE_USE_MOCK=false)
```

환경 변수(`web/.env.*`): `SIREN_HPC_API`, `VITE_USE_MOCK`, `VITE_DEV_USER`. OA망 주소(안내용)는 `web/src/config/oa.ts`.
`package.json`은 vwp 반입 패키지 목록에 맞춰 고정했다(i18n·lucide 등은 쓰지 않고 `@mui/icons-material`로 대체).

## 화면

`docs/screenshots/` — 목업 모드에서 찍은 화면.

| | |
|---|---|
| ![](docs/screenshots/01_projects.png) 과제 목록(내가 멤버인 과제만) | ![](docs/screenshots/02_no_permission.png) 권한 없는 과제 — OA망 신청 안내 |
| ![](docs/screenshots/05_path_autocomplete.png) 경로 자동완성 | ![](docs/screenshots/06_saved_configs.png) 저장된 Config |
| ![](docs/screenshots/10_save_before_generate.png) Generate 전 저장 | ![](docs/screenshots/12_step4_done.png) 4. Generate — OA 실행 기록 |
