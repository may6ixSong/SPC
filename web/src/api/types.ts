/**
 * SIREN HPC backend 공통 DTO — 지금 HPC frontend(사내 하네스 개발본)가 쓰는 모양을 그대로 옮겼다.
 * backend는 사내 하네스로 개발하므로, 여기와 목업(`api/mock/`)은 **frontend가 기대하는 계약의 예시**다.
 *
 * HPC망 원칙(docs/backend-guideline.md):
 *   - HPC는 사용자 DB를 두지 않는다. DB에 사람을 남길 때는 `userId`(= KnoxID = unixId)만 저장한다.
 *     이름·부서·메일은 저장하지 않는다. 화면에도 userId(Knox ID)로 보인다.
 *   - 과제는 OA SIREN이 정본이다. HPC는 조회만 한다.
 */

export interface UserDto {
  id: string;
  unixId: string;
  name: string;
  email: string | null;
  /** 사내 소속 부서. 과제 계층의 Department 와는 무관하다. */
  dept: string | null;
  isActive: boolean;
  /**
   * 전역 관리자. 이 값으로 진입점을 숨기는 것은 편의일 뿐이고 판정의 정본은 서버다.
   */
  isAdmin: boolean;
  createdAt: string | null;
}

/** `POST /auth/sso-login` · `POST /auth/dev-login` 응답. `AuthGate` 만 쓴다. */
export interface AuthTokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserDto;
}

/**
 * 과제 — HPC 화면이 쓰는 칸만. 과제 생성·수정·멤버 관리는 OA SIREN에서만 한다.
 * 멤버 목록·내 역할·상태는 HPC 화면에 보이지 않으므로 응답에 싣지 않는다(권한은 backend가 판정해 403으로 알려 준다).
 */
export interface ProjectSummaryDto {
  slug: string;
  code: string;
  name: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export type ProjectDto = ProjectSummaryDto;

/** 서버가 돌려주는 에러 본문. `message` 는 사용자에게 그대로 보여줄 수 있는 한국어다. */
export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

/** 화면이 다루는 에러 코드(backend-guideline §에러). */
export type ApiErrorCode =
  | 'UNAUTHENTICATED'
  | 'PROJECT_NOT_FOUND'
  | 'PROJECT_FORBIDDEN'
  | 'CONFIG_NOT_FOUND'
  | 'CONFIG_STALE'
  | 'CONFIG_NAME_TAKEN'
  | 'CONFIG_FORBIDDEN'
  | 'VALIDATION_FAILED'
  | 'PATH_FORBIDDEN';
