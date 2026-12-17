# 구성

## 세 조각: frontend · backend · CLI

1. **frontend** (`web/`) — 입력·검증 결과·진행률·결과 파일을 보여 준다. 파일을 직접 만들지 않는다.
2. **backend** (SIREN HPC backend, 사내 하네스로 개발) — API를 받아 CLI를 띄우고 CLI의 JSON을 돌려준다.
   도구 설정(config)만 DB에 저장하고, 실행 기록은 OA로 보낸다. 규칙은 [backend-guideline.md](backend-guideline.md).
3. **CLI** (도구마다 하나, 예: `liberty-gen`) — 검사·생성·변환의 실제 로직. PyQt 앱 `LibertyGenScript`의 `core/`가 여기로 간다.

## OA망 · HPC망

- 두 망은 분리돼 있다(HPC는 VM으로 접속, vwp에는 Firefox만). HPC 화면에서 OA로 이동하는 링크는 두지 않는다.
- 과제·멤버는 OA가 정본이고 HPC는 읽기만 한다. 멤버가 아닌 과제는 들어갈 수 없고, 화면은 **OA망 PC에서** 멤버 권한을 신청하라고 안내하며 주소 복사만 제공한다.
- Liberty Generator 실행 기록(누가·언제·어느 config)은 HPC backend가 OA로 보내 OA에서 본다.

## frontend 구조 (`web/src`)

| 경로 | 내용 |
|---|---|
| `theme/`, `components/layout`, `components/common` | SIREN OA web과 같은 토큰·앱 바·SubHeader·SideNav·버튼·테이블 스타일(라이트만) |
| `api/client.ts`, `api/types.ts` | `hpcClient`, `ApiError`, 공통 DTO(UserDto·AuthTokenResponse·ProjectDto·ApiErrorBody) |
| `app/AuthProvider.tsx`, `app/ProjectGate.tsx` | 로그인, 과제 접근 검사(403이면 OA망 신청 안내) |
| `api/projectApi.ts`, `api/liberty/` | 과제 조회, Liberty Generator API 파사드(목업/HTTP 전환) |
| `api/mock/` | 목업 로그인·과제(멤버십)·HPC backend(가짜 파일시스템, config DB=localStorage, job, OA 기록 흉내) |
| `lib/liberty/pyqtFormat.ts` | 화면 모델 ↔ PyQt Export 형식 변환(파일·DB·CLI 공통 형식) |
| `lib/fsCache.ts`, `components/liberty/PathInput.tsx`, `FileBrowserDialog.tsx` | 경로 입력·자동완성·Browse — 캐시·요청 취소·가상 스크롤 |
| `store/libertyStore.ts` | 단계·검증 상태·설정·불러온 config(id·rev)·저장 안 된 변경 여부 |
| `pages/liberty/` | 4단계 화면, 저장/불러오기 다이얼로그, 파일 뷰어, Serial 레이아웃 편집기 |
| `config/tools.ts` | 도구 목록(좌측 메뉴·과제 정보 카드·도구별 사용자 가이드 경로) |
| `public/guides/` | 도구별 사용자 가이드 HTML(가이드 버튼이 새 창으로 연다). Liberty Generator는 PyQt 가이드를 그대로 쓴다 |

## 단계 규칙 (Liberty Generator)

- 1 → 2 → 3 → 4 순서. **다음은 그 단계의 Validate가 통과해야** 열린다. 앞으로 돌아가면 그 단계 검증이 풀린다.
- 편집 중인 내용은 브라우저에 임시 보관(사용자·과제별)되고, 서버 저장은 "저장"(덮어쓰기 / 새 config)으로만 한다.
- Generate는 저장된 config(id + revision)로만 돈다. 저장 안 된 변경이 있으면 Generate 전에 저장 창이 뜬다.
- Import/Export Config는 PyQt 앱과 같은 파일(`liberty_generator_config.json`)을 주고받는다.
