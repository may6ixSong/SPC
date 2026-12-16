import axios from 'axios';

/** 초안은 backend 없이 목업으로 돈다(.env.development VITE_USE_MOCK=true). */
export const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? 'true') === 'true';

/** SIREN HPC backend — Liberty Generator 등 HPC 도구 API. 응답은 OA와 같은 `{ data }` 봉투. */
export const hpcClient = axios.create({ baseURL: import.meta.env.SIREN_HPC_API, timeout: 60_000 });

/** SIREN OA api — 과제 목록·과제 정보를 읽기만 한다(OA가 과제의 정본). */
export const oaClient = axios.create({ baseURL: import.meta.env.SIREN_OA_API, timeout: 20_000 });

/** OA api는 X-Knox-Id 헤더로 호출자를 식별한다 — HPC도 같은 신원을 실어 보낸다(로그인 연동 시 교체). */
export function setKnoxId(knoxId: string) {
  oaClient.defaults.headers.common['X-Knox-Id'] = knoxId;
  hpcClient.defaults.headers.common['X-Knox-Id'] = knoxId;
}

export interface ApiEnvelope<T> { data: T }

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
