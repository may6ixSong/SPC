import axios, { AxiosError } from 'axios';
import type { ApiErrorBody } from './types';

/** 초안은 backend 없이 목업으로 돈다(.env.development VITE_USE_MOCK=true). */
export const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? 'true') === 'true';

/**
 * SIREN HPC backend. 응답은 `{ data }` 봉투, 에러는 `ApiErrorBody`.
 * 과제 목록·멤버도 이 backend가 OA에서 읽어 와 준다 — 브라우저(HPC VM)는 OA망에 직접 닿지 않는다.
 */
export const hpcClient = axios.create({ baseURL: import.meta.env.SIREN_HPC_API, timeout: 60_000 });

/** `AuthGate`가 로그인 뒤 한 번 부른다. */
export function setAccessToken(token: string | null) {
  if (token) hpcClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete hpcClient.defaults.headers.common.Authorization;
}

export interface ApiEnvelope<T> { data: T }

/** 화면에서 던지고 받는 에러 — 목업도 같은 모양으로 던진다. */
export class ApiError extends Error {
  constructor(public status: number, public body: ApiErrorBody) { super(body.message); }
  get code() { return this.body.code; }
}

export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  const ax = e as AxiosError<ApiErrorBody>;
  if (ax?.isAxiosError) {
    const status = ax.response?.status ?? 0;
    const body = ax.response?.data && typeof ax.response.data === 'object' && 'code' in ax.response.data
      ? ax.response.data
      : { code: status ? `HTTP_${status}` : 'NETWORK', message: status ? `요청이 실패했습니다 (${status}).` : 'HPC backend에 연결할 수 없습니다.' };
    return new ApiError(status, body);
  }
  return new ApiError(0, { code: 'UNKNOWN', message: (e as Error)?.message ?? '알 수 없는 오류' });
}

export const get = async <T,>(url: string, params?: object, signal?: AbortSignal) => {
  try { return (await hpcClient.get<ApiEnvelope<T>>(url, { params, signal })).data.data; } catch (e) { throw toApiError(e); }
};
export const post = async <T,>(url: string, body?: unknown) => {
  try { return (await hpcClient.post<ApiEnvelope<T>>(url, body)).data.data; } catch (e) { throw toApiError(e); }
};
export const put = async <T,>(url: string, body?: unknown) => {
  try { return (await hpcClient.put<ApiEnvelope<T>>(url, body)).data.data; } catch (e) { throw toApiError(e); }
};
export const patch = async <T,>(url: string, body?: unknown) => {
  try { return (await hpcClient.patch<ApiEnvelope<T>>(url, body)).data.data; } catch (e) { throw toApiError(e); }
};
export const del = async (url: string) => {
  try { await hpcClient.delete(url); } catch (e) { throw toApiError(e); }
};

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
