import { useCallback, useState } from 'react';

const COLLAPSED_KEY = 'siren.workspace.drawerCollapsed';

/** 접기 상태는 사람마다 편의 설정이라 브라우저에만 둔다 — 읽기·쓰기 실패는 무시한다. */
export function readFlag(key: string): boolean {
  try { return window.localStorage.getItem(key) === '1'; } catch { return false; }
}

export function writeFlag(key: string, on: boolean) {
  try { window.localStorage.setItem(key, on ? '1' : '0'); } catch { /* 무시 */ }
}

/** 왼쪽 메뉴 전체 접기 — Workspace와 ECM 메뉴가 같은 값을 쓴다. */
export function useDrawerCollapsed(): [boolean, () => void] {
  const [collapsed, setCollapsed] = useState(() => readFlag(COLLAPSED_KEY));
  const toggle = useCallback(() => setCollapsed((v) => { writeFlag(COLLAPSED_KEY, !v); return !v; }), []);
  return [collapsed, toggle];
}
