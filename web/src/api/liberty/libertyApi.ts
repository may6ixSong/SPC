/**
 * Liberty Generator API — 화면은 이 객체만 부른다. USE_MOCK이면 목업, 아니면 SIREN HPC backend.
 *
 * backend 엔드포인트(초안 — HPC 개발 에이전트가 확정·구현한다, docs/liberty-generator-api.md):
 *   GET  /projects/:projectId/tools/liberty/config            → LibertyConfig | null
 *   PUT  /projects/:projectId/tools/liberty/config            ← LibertyConfig
 *   GET  /fs/list?path=                                       → { path, entries: FsEntry[] }
 *   GET  /fs/read?path=&maxLines=                             → FileContent
 *   POST /tools/liberty/validate/step1                        ← InputPaths            → Step1Result
 *   POST /tools/liberty/sweep-export                          ← {pdk_folder,dff_cell_name,lut_table,output_folder} → SweepExportResult
 *   POST /tools/liberty/ports                                 ← {port_list_file}      → PortPin[]
 *   POST /tools/liberty/validate/step2                        ← LibertyConfig         → ValidateResult
 *   POST /tools/liberty/check-dbs-pins                        ← {port_list_file, pattern} → DbsCheckResult
 *   POST /tools/liberty/validate/step3                        ← LibertyConfig         → ValidateResult
 *   POST /projects/:projectId/tools/liberty/jobs/generate     ← LibertyConfig         → Job
 *   POST /projects/:projectId/tools/liberty/jobs/convert-db   ← {lib_paths: string[]} → Job
 *   GET  /tools/liberty/jobs/:jobId                           → Job (화면이 1초마다 조회)
 * backend는 요청을 받아 liberty-gen CLI를 띄우고(검사·생성·변환은 전부 CLI), 결과 JSON을 그대로 돌려준다.
 */
import { ApiEnvelope, hpcClient, USE_MOCK } from '../client';
import { libertyMock } from '../mock/libertyMock';
import type {
  DbsCheckResult, FileContent, FsEntry, Job, LibertyConfig, PortPin, Step1Result, SweepExportResult, ValidateResult,
} from './types';

const get = async <T,>(url: string, params?: object) => (await hpcClient.get<ApiEnvelope<T>>(url, { params })).data.data;
const post = async <T,>(url: string, body?: unknown) => (await hpcClient.post<ApiEnvelope<T>>(url, body)).data.data;

const http = {
  getConfig: (projectId: string) => get<Partial<LibertyConfig> | null>(`/projects/${projectId}/tools/liberty/config`),
  saveConfig: async (projectId: string, config: LibertyConfig) => { await hpcClient.put(`/projects/${projectId}/tools/liberty/config`, config); },
  browse: (path: string) => get<{ path: string; entries: FsEntry[] }>('/fs/list', { path }),
  readFile: (path: string) => get<FileContent>('/fs/read', { path, maxLines: 200_000 }),
  validateStep1: (paths: LibertyConfig['paths']) => post<Step1Result>('/tools/liberty/validate/step1', paths),
  exportSweep: (req: { pdk_folder: string; dff_cell_name: string; lut_table: string; output_folder: string }) =>
    post<SweepExportResult>('/tools/liberty/sweep-export', req),
  listPorts: (portListFile: string) => post<PortPin[]>('/tools/liberty/ports', { port_list_file: portListFile }),
  validateStep2: (cfg: LibertyConfig) => post<ValidateResult>('/tools/liberty/validate/step2', cfg),
  checkDbsPins: (portListFile: string, pattern: string) =>
    post<DbsCheckResult>('/tools/liberty/check-dbs-pins', { port_list_file: portListFile, pattern }),
  validateStep3: (cfg: LibertyConfig) => post<ValidateResult>('/tools/liberty/validate/step3', cfg),
  startGenerate: (projectId: string, cfg: LibertyConfig) => post<Job>(`/projects/${projectId}/tools/liberty/jobs/generate`, cfg),
  startConvertDb: (projectId: string, libPaths: string[]) => post<Job>(`/projects/${projectId}/tools/liberty/jobs/convert-db`, { lib_paths: libPaths }),
  getJob: (id: string) => get<Job>(`/tools/liberty/jobs/${id}`),
};

export type LibertyApi = typeof http;

export const libertyApi: LibertyApi = USE_MOCK ? libertyMock : http;
