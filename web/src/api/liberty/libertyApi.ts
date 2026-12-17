/**
 * Liberty Generator API — 화면은 이 객체만 부른다. USE_MOCK이면 목업, 아니면 SIREN HPC backend.
 *
 * 전부 과제 범위다(`/projects/:projectId/...`) — backend는 매 요청마다 "이 사용자가 이 과제의 멤버인가"를 보고
 * 아니면 403 PROJECT_FORBIDDEN. 엔드포인트 표와 규칙: docs/liberty-generator-api.md, docs/backend-guideline.md.
 *
 * 화면 안의 설정 모양(LibertyConfig)은 backend로 나갈 때 **PyQt Export 형식**(pyqtFormat.ts)으로 바뀐다 —
 * backend·DB·liberty-gen CLI는 그 형식 하나만 안다.
 */
import { del, get, patch, post, put, USE_MOCK } from '../client';
import { libertyMock } from '../mock/libertyMock';
import { toPyqtPayload } from '@/lib/liberty/pyqtFormat';
import type {
  DbsCheckResult, FileContent, FsListResult, Job, LibertyConfig, PortPin, SavedConfigDto, SavedConfigSummary, Step1Result, SweepExportResult, ValidateResult,
} from './types';

const base = (p: string) => `/projects/${encodeURIComponent(p)}/tools/liberty`;

const http = {
  /* 파일시스템 — HPC 파일 탐색 · 결과 파일 보기 */
  browse: (p: string, path: string, signal?: AbortSignal) => get<FsListResult>(`/projects/${encodeURIComponent(p)}/fs/list`, { path, limit: 5000 }, signal),
  readFile: (p: string, path: string) => get<FileContent>(`/projects/${encodeURIComponent(p)}/fs/read`, { path, maxLines: 200_000 }),

  /* 검사 */
  validateStep1: (p: string, paths: LibertyConfig['paths']) => post<Step1Result>(`${base(p)}/validate/step1`, paths),
  exportSweep: (p: string, req: { pdk_folder: string; dff_cell_name: string; lut_table: string; output_folder: string }) => post<SweepExportResult>(`${base(p)}/sweep-export`, req),
  listPorts: (p: string, portListFile: string) => post<PortPin[]>(`${base(p)}/ports`, { port_list_file: portListFile }),
  validateStep2: (p: string, cfg: LibertyConfig) => post<ValidateResult>(`${base(p)}/validate/step2`, toPyqtPayload(cfg)),
  checkDbsPins: (p: string, portListFile: string, pattern: string) => post<DbsCheckResult>(`${base(p)}/check-dbs-pins`, { port_list_file: portListFile, pattern }),
  validateStep3: (p: string, cfg: LibertyConfig) => post<ValidateResult>(`${base(p)}/validate/step3`, toPyqtPayload(cfg)),

  /* 저장된 config (HPC DB) */
  listConfigs: (p: string) => get<SavedConfigSummary[]>(`${base(p)}/configs`),
  getConfig: (p: string, id: string) => get<SavedConfigDto>(`${base(p)}/configs/${id}`),
  createConfig: (p: string, body: { name: string; memo: string; payload: Record<string, unknown> }) => post<SavedConfigDto>(`${base(p)}/configs`, body),
  overwriteConfig: (p: string, id: string, body: { payload: Record<string, unknown>; ifRevision: number }) => put<SavedConfigDto>(`${base(p)}/configs/${id}`, body),
  updateConfigMeta: (p: string, id: string, body: { name: string; memo: string }) => patch<SavedConfigSummary>(`${base(p)}/configs/${id}`, body),
  deleteConfig: (p: string, id: string) => del(`${base(p)}/configs/${id}`),

  /* 실행 — Generate는 저장된 config(id + revision)로만 돈다. backend가 시작할 때 OA에 실행 기록을 남긴다. */
  startGenerate: (p: string, body: { configId: string; configRevision: number }) => post<Job>(`${base(p)}/jobs/generate`, body),
  startConvertDb: (p: string, body: { generateJobId: string; libPaths: string[] }) => post<Job>(`${base(p)}/jobs/convert-db`, body),
  getJob: (p: string, jobId: string) => get<Job>(`${base(p)}/jobs/${jobId}`),
};

export type LibertyApi = typeof http;

export const libertyApi: LibertyApi = USE_MOCK ? libertyMock : http;
