import { ApiError, sleep } from '../client';
import type { AuthTokenResponse, ProjectDto, ProjectSummaryDto } from '../types';
import { mockProjects } from './projects';

/** 목업 HPC backend — 로그인 · 과제 조회. 권한 판정은 서버 몫이라 목업도 서버처럼 403을 던진다. */
let me = '';

export const authMock = {
  async login(): Promise<AuthTokenResponse> {
    await sleep(150);
    me = import.meta.env.VITE_DEV_USER || 'sdp.op';
    return {
      accessToken: `mock.${me}`, tokenType: 'bearer', expiresIn: 28_800,
      user: { id: me, unixId: me, name: me === 'sdp.op' ? '김도윤' : me, email: null, dept: 'Analog설계그룹', isActive: true, isAdmin: false, createdAt: null },
    };
  },
};

export function mockMe() { return me || import.meta.env.VITE_DEV_USER || 'sdp.op'; }

export const projectMock = {
  /** 백엔드 규칙: 내가 멤버인 과제만 돌려준다. */
  async list(): Promise<ProjectSummaryDto[]> {
    await sleep(120);
    return mockProjects(mockMe()).filter((p) => p.members.includes(mockMe())).map(({ members: _m, ...p }) => p);
  },
  async get(slug: string): Promise<ProjectDto> {
    await sleep(80);
    const p = mockProjects(mockMe()).find((x) => x.slug === slug);
    if (!p) throw new ApiError(404, { code: 'PROJECT_NOT_FOUND', message: '과제를 찾을 수 없습니다.' });
    if (!p.members.includes(mockMe())) throw new ApiError(403, { code: 'PROJECT_FORBIDDEN', message: '이 과제의 멤버가 아니라 들어갈 수 없습니다.' });
    const { members: _m, ...dto } = p;
    return dto;
  },
};

/** 과제 권한 확인 — 목업의 모든 과제 범위 API가 먼저 부른다(실제 backend도 같은 검사를 한다). */
export async function assertMember(slug: string) {
  await projectMock.get(slug);
}
