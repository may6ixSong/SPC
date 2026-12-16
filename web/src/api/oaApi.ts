import { useQuery } from '@tanstack/react-query';
import { ApiEnvelope, oaClient, USE_MOCK } from './client';
import { MOCK_PROJECTS } from './mock/projects';

/**
 * OA 과제 — OA api `GET /projects`(ProjectDto)에서 HPC 화면이 쓰는 칸만 남긴 모양.
 * HPC는 과제를 만들거나 고치지 않는다 — OA에서 만든 과제를 그대로 읽어 같은 과제로 들어간다.
 */
export interface OaMilestone { id: string; name: string; start: string; end: string }
export interface OaProject {
  _id: string;
  name: string;
  code: string;
  projectCode: string;
  verOpt: string;
  revision: string;
  status: 'ACTIVE' | 'ARCHIVED' | string;
  milestones: OaMilestone[];
  departments: { id: string; name: string }[];
  /** 내 부서가 이 과제에 속하는지(My Projects 탭) — OA 응답에 없으면 화면이 departments로 판단한다. */
  mine?: boolean;
}

export const oaKeys = { projects: ['oa', 'projects'] as const };

export function useOaProjects() {
  return useQuery({
    queryKey: oaKeys.projects,
    queryFn: async (): Promise<OaProject[]> => {
      if (USE_MOCK) return MOCK_PROJECTS;
      const res = await oaClient.get<ApiEnvelope<OaProject[]>>('/projects');
      return res.data.data;
    },
    staleTime: 60_000,
  });
}

export function useOaProject(projectId: string | undefined) {
  const q = useOaProjects();
  return { ...q, data: q.data?.find((p) => p._id === projectId) };
}

/** 마일스톤 진행 — 오늘이 들어 있는 마일스톤과 완료 개수(OA Project Information과 같은 계산). */
export function milestoneProgress(ms: OaMilestone[], now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const done = ms.filter((m) => m.end < today).length;
  const current = ms.find((m) => m.start <= today && today <= m.end) ?? null;
  return { done, total: ms.length, current: current?.name ?? (done === ms.length && ms.length ? 'Done' : '—'), pct: ms.length ? done / ms.length : 0 };
}
