# 구성

## 세 조각: frontend · backend · CLI

모든 설계 데이터 도구는 같은 모양으로 만든다.

1. **frontend** (`web/`) — 입력·검증 결과·진행률·결과 파일을 보여 준다. 파일을 직접 만들지 않는다.
2. **backend** (SIREN HPC backend) — frontend의 API 호출을 받아 CLI를 띄우고, CLI가 낸 JSON을 그대로 돌려준다.
   오래 걸리는 작업(생성·변환)은 job으로 만들고 frontend가 1초마다 상태를 조회한다.
3. **CLI** (도구마다 하나, 예: `liberty-gen`) — 검사·생성·변환의 실제 로직. GUI 없이 단독 실행·테스트할 수 있다.
   기존 PyQt 앱(`LibertyGenScript`)의 `core/` 로직이 여기로 간다.

## frontend 구조 (`web/src`)

| 경로 | 내용 |
|---|---|
| `theme/`, `components/layout`, `components/common` | SIREN OA web에서 그대로 가져온 토큰·앱 바·SubHeader·SideNav·버튼·테이블 스타일 |
| `api/client.ts` | `hpcClient`(HPC backend), `oaClient`(OA API), `USE_MOCK` |
| `api/oaApi.ts` | OA 프로젝트 목록/상세(읽기 전용) |
| `api/liberty/` | Liberty Generator 타입과 API 파사드(`libertyApi` — 목업/HTTP 전환) |
| `api/mock/` | 목업 OA 프로젝트, 목업 HPC backend(가짜 파일시스템·job) |
| `lib/liberty/` | 화면에서 바로 계산하는 순수 로직 — PDK/DBS 파일명 추천(★), Serial/Parallel 핀 배치 미리보기 |
| `store/libertyStore.ts` | 단계·검증 상태·설정(zustand) |
| `pages/liberty/` | 4단계 화면, 파일 뷰어, Serial 레이아웃 편집기 |
| `config/tools.ts` | HPC 도구 목록(좌측 메뉴·프로젝트 정보의 도구 카드) |

## 단계 규칙 (Liberty Generator)

- 1 → 2 → 3 → 4 순서. **Next는 그 단계의 Validate가 통과해야** 열린다.
- 앞 단계로 돌아가면 돌아간 그 단계의 검증이 풀린다(다시 Validate 필요).
- Validate 통과 시 설정을 프로젝트별로 저장한다(`PUT .../tools/liberty/config`). 상단 Save로도 저장한다.
- Import/Export Config는 PyQt 앱과 같은 JSON 형식(`LibertyConfig`)을 주고받는다.

## 인증·프로젝트

- 사용자는 HPC backend가 정한다. 개발 중엔 `VITE_DEV_USER`를 `X-Knox-Id` 헤더로 보낸다.
- 프로젝트는 SIREN OA가 원본이다. HPC는 OA API로 목록을 읽고, 같은 `projectId`로 도구 설정·결과를 저장한다.
