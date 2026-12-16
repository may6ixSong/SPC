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
        │                                │
        └── OA 프로젝트 목록 (SIREN OA API) └── HPC 파일시스템 (PDK, DBS, Port List, OUTPUT)
```

자세한 구성은 [docs/architecture.md](docs/architecture.md), backend와의 계약(초안)은
[docs/liberty-generator-api.md](docs/liberty-generator-api.md).

## 현재 상태 (초안)

- `web/` — frontend만 있다. **backend와 CLI는 아직 없다**(HPC 개발 쪽에서 구현한다).
- `VITE_USE_MOCK=true`(개발 기본값)이면 목업 backend·목업 OA 프로젝트·가짜 HPC 파일시스템으로 끝까지 돌아간다.
- UI는 SIREN OA와 같은 디자인 토큰·앱 바·SubHeader·좌측 메뉴·테이블 스타일을 그대로 쓴다(영어 UI).

## 실행

```bash
cd web
npm install
npm run dev          # http://localhost:5174, 목업 모드
npm run dev:hpc      # .env.hpc — 실제 HPC backend (VITE_USE_MOCK=false)
```

환경 변수(`web/.env.*`): `SIREN_HPC_API`, `SIREN_OA_API`, `SIREN_OA_WEB`, `VITE_USE_MOCK`, `VITE_DEV_USER`.
`package.json`은 vwp 반입 패키지 목록에 맞춰 고정했다(i18n·lucide 등은 쓰지 않고 `@mui/icons-material`로 대체).

## 화면

`docs/screenshots/` — 목업 모드에서 찍은 화면(라이트, 일부 다크).

| | |
|---|---|
| ![](docs/screenshots/light_01_projects.png) 프로젝트 목록 | ![](docs/screenshots/light_02_project_info.png) 프로젝트 정보 |
| ![](docs/screenshots/light_04_step1_valid.png) 1. Setup & Validate | ![](docs/screenshots/light_07_step2_valid.png) 2. UDC Settings |
| ![](docs/screenshots/light_11_step3_valid.png) 3. Constants & Pin Settings | ![](docs/screenshots/light_13_step4_done.png) 4. Generate |
