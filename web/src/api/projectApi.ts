import { useQuery } from '@tanstack/react-query';
import { get, USE_MOCK } from './client';
import { projectMock } from './mock/authMock';
import type { ProjectDto, ProjectSummaryDto } from './types';

/**
 * 과제 — HPC backend `GET /projects`(내가 멤버인 과제만), `GET /projects/:slug`(멤버가 아니면 403).
 * HPC는 과제를 만들거나 고치지 않는다(OA SIREN이 정본).
 */
const http = {
  list: () => get<ProjectSummaryDto[]>('/projects'),
  get: (slug: string) => get<ProjectDto>(`/projects/${slug}`),
};
export const projectApi = USE_MOCK ? projectMock : http;

export const projectKeys = {
  list: ['projects'] as const,
  one: (slug: string) => ['projects', slug] as const,
};

export function useProjects() {
  return useQuery({ queryKey: projectKeys.list, queryFn: projectApi.list, staleTime: 60_000 });
}

export function useProject(slug: string | undefined) {
  return useQuery({ queryKey: projectKeys.one(slug ?? ''), queryFn: () => projectApi.get(slug!), enabled: !!slug, retry: false, staleTime: 60_000 });
}

