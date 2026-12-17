import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { post, setAccessToken, toApiError, USE_MOCK } from '@/api/client';
import { authMock } from '@/api/mock/authMock';
import type { AuthTokenResponse, UserDto } from '@/api/types';
import { T } from '@/theme/tokens';

/**
 * AuthGate — 처음 한 번 로그인하고 받은 accessToken을 이후 모든 요청에 싣는다.
 *   - 운영: `POST /auth/sso-login`(ADSSO). 개발: `POST /auth/dev-login`({ unixId: VITE_DEV_USER }).
 *   - UserDto의 이름·부서는 **화면 표시용으로만** 들고 있다. HPC DB에는 userId만 저장한다.
 */
const Ctx = createContext<UserDto | null>(null);

async function login(): Promise<AuthTokenResponse> {
  if (USE_MOCK) return authMock.login();
  const dev = import.meta.env.VITE_DEV_USER;
  return dev ? post<AuthTokenResponse>('/auth/dev-login', { unixId: dev }) : post<AuthTokenResponse>('/auth/sso-login');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    login()
      .then((r) => { setAccessToken(r.accessToken); setUser(r.user); })
      .catch((e) => setError(toApiError(e).message));
  }, []);
  if (!user) {
    return (
      <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', color: error ? T.danger : T.dm, fontSize: 13 }}>
        {error ? `로그인하지 못했습니다 — ${error}` : <Box sx={{ display: 'flex', gap: '8px', alignItems: 'center' }}><CircularProgress size={16} />로그인 중…</Box>}
      </Box>
    );
  }
  return <Ctx.Provider value={user}>{children}</Ctx.Provider>;
}

export function useAuth(): UserDto {
  const u = useContext(Ctx);
  if (!u) throw new Error('useAuth must be used within AuthProvider');
  return u;
}
