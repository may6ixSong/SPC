import { createContext, ReactNode, useContext, useMemo } from 'react';
import { setKnoxId } from '@/api/client';

/**
 * 로그인 — 초안은 고정 사용자(.env VITE_DEV_USER)다.
 * HPC망 로그인 방식(OA ADSSO 쿠키 공유 / HPC 계정 / OA 토큰 위임)은 미정 — 정해지면 이 파일만 바꾼다.
 * OA api는 X-Knox-Id 헤더로 호출자를 식별하므로 같은 값을 HPC backend에도 실어 보낸다.
 */
export interface HpcUser { knoxId: string; name: string; department: string }

const Ctx = createContext<HpcUser | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const user = useMemo<HpcUser>(() => {
    const knoxId = import.meta.env.VITE_DEV_USER || 'sdp.op';
    setKnoxId(knoxId);
    return { knoxId, name: knoxId === 'sdp.op' ? 'Doyun Kim' : knoxId, department: 'Analog Design' };
  }, []);
  return <Ctx.Provider value={user}>{children}</Ctx.Provider>;
}

export function useAuth(): HpcUser {
  const u = useContext(Ctx);
  if (!u) throw new Error('useAuth must be used within AuthProvider');
  return u;
}
