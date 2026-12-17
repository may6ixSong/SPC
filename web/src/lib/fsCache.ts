import { libertyApi } from '@/api/liberty/libertyApi';
import type { FsListResult } from '@/api/liberty/types';

/**
 * HPC 파일시스템 폴더 목록 캐시 — 경로 입력·Browse 창이 같이 쓴다.
 *
 * vwp(Firefox)에서 경로 찾기가 버벅이던 원인을 frontend에서 줄이는 장치들:
 *   - 같은 폴더는 한 번만 묻는다(30초 캐시). 타자를 칠 때마다 요청하지 않고, 받아 둔 목록을 브라우저에서 거른다.
 *   - 같은 폴더를 동시에 두 번 묻지 않는다(진행 중 요청 공유).
 *   - 더 이상 필요 없는 요청은 끊는다(AbortController) — 늦게 온 옛 응답이 화면을 덮지 않는다.
 * 서버 쪽 규칙(목록 개수 제한·stat 생략 등)은 docs/backend-guideline.md §파일시스템.
 */
const TTL = 30_000;
const cache = new Map<string, { at: number; data: FsListResult }>();
const inflight = new Map<string, Promise<FsListResult>>();

const key = (projectId: string, dir: string) => `${projectId}\u0000${dir}`;
export const normDir = (p: string) => (p.trim().replace(/\/+$/, '') || '/');

export function cachedList(projectId: string, dir: string): FsListResult | null {
  const hit = cache.get(key(projectId, normDir(dir)));
  return hit && Date.now() - hit.at < TTL ? hit.data : null;
}

export async function listDir(projectId: string, dir: string, signal?: AbortSignal): Promise<FsListResult> {
  const d = normDir(dir);
  const k = key(projectId, d);
  const hit = cachedList(projectId, d);
  if (hit) return hit;
  let p = inflight.get(k);
  if (!p) {
    // 공유 요청은 개별 호출자의 abort와 무관하게 끝까지 받아 캐시에 넣는다(다음 호출이 바로 쓴다)
    p = libertyApi.browse(projectId, d).then((r) => {
      cache.set(k, { at: Date.now(), data: r });
      if (r.path !== d) cache.set(key(projectId, r.path), { at: Date.now(), data: r });
      return r;
    }).finally(() => inflight.delete(k));
    inflight.set(k, p);
  }
  if (!signal) return p;
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new DOMException('aborted', 'AbortError'));
    if (signal.aborted) { onAbort(); return; }
    signal.addEventListener('abort', onAbort, { once: true });
    p!.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

/** 폴더 내용이 바뀌었을 수 있을 때(예: Generate 뒤 OUTPUT) */
export function invalidateDir(projectId: string, dir: string) {
  cache.delete(key(projectId, normDir(dir)));
}
