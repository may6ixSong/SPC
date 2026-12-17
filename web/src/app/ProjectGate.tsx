import { createContext, useContext, useState } from 'react';
import { Box } from '@mui/material';
import LockIcon from '@mui/icons-material/LockOutlined';
import CopyIcon from '@mui/icons-material/ContentCopyRounded';
import CheckIcon from '@mui/icons-material/CheckRounded';
import WarnIcon from '@mui/icons-material/WarningAmberRounded';
import { OA_SIREN_URL } from '@/config/oa';
import { Link, Outlet, useParams } from 'react-router-dom';
import { useProject } from '@/api/projectApi';
import { ApiError } from '@/api/client';
import type { ProjectDto } from '@/api/types';
import { AppShell } from '@/components/layout/AppShell';
import { FONT_MONO, T } from '@/theme/tokens';

/**
 * 과제 안의 모든 화면은 이 문을 지난다 — `GET /projects/:slug`가 403이면 들어가지 못한다.
 * 숨기는 것은 편의일 뿐이고 판정의 정본은 backend다(과제 범위 API 전부가 같은 검사를 한다).
 */
const Ctx = createContext<ProjectDto | null>(null);

export function ProjectGate() {
  const { projectId } = useParams<{ projectId: string }>();
  const { data, error, isLoading } = useProject(projectId);
  if (isLoading) return <AppShell drawer={false}><Box sx={{ p: '40px', textAlign: 'center', color: T.dm, fontSize: 13 }}>불러오는 중…</Box></AppShell>;
  if (!data) {
    const code = error instanceof ApiError ? error.code : '';
    return (
      <AppShell drawer={false}>
        <Box sx={{ m: 'auto', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', color: T.tx2, fontSize: 13 }}>
          <Box sx={{ width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', background: T.sf3, color: T.dm }}><LockIcon /></Box>
          <Box sx={{ fontSize: 16, fontWeight: 700, color: T.tx }}>{code === 'PROJECT_FORBIDDEN' ? '접근 권한이 없는 과제입니다' : '과제를 찾을 수 없습니다'}</Box>
          {code === 'PROJECT_FORBIDDEN' ? (
            <>
              <Box>이 과제의 멤버만 들어갈 수 있습니다.</Box>
              <OaRequestNotice />
            </>
          ) : <Box>{(error as Error)?.message}</Box>}
          <Box component={Link} to="/" sx={{ color: T.pr, fontWeight: 600, textDecoration: 'none', mt: '4px' }}>과제 목록으로</Box>
        </Box>
      </AppShell>
    );
  }
  return <Ctx.Provider value={data}><Outlet /></Ctx.Provider>;
}

export function useCurrentProject(): ProjectDto {
  const p = useContext(Ctx);
  if (!p) throw new Error('useCurrentProject must be used inside ProjectGate');
  return p;
}

/**
 * 권한 신청 안내 — 사용자가 HPC VM 안에서 주소를 열려고 하지 않도록 **"OA망 PC에서"** 를 가장 크게 말한다.
 * (HPC망에서는 OA SIREN에 닿지 않는다. 링크 대신 주소 복사만 둔다.)
 */
function OaRequestNotice() {
  return (
    <Box sx={{
      mt: '8px', width: 520, textAlign: 'left', border: `1px solid ${T.warnLine}`, borderLeft: `4px solid ${T.warn}`, borderRadius: '6px',
      background: T.warnSoft, p: '14px 18px', color: T.tx, fontSize: 13, lineHeight: 1.6,
    }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 14.5, fontWeight: 800, color: T.warn }}>
        <WarnIcon sx={{ fontSize: 18 }} />
        멤버 권한 신청은 HPC망이 아니라 OA망에서 합니다
      </Box>
      <Box sx={{ mt: '4px', color: T.tx2 }}>
        이 화면(HPC VM)에서는 아래 주소가 열리지 않습니다. <b style={{ color: T.tx }}>OA망 PC</b>의 브라우저에서 접속하세요.
      </Box>
      <Box component="ol" sx={{ m: '10px 0 0', pl: '20px', '& li': { mb: '2px' } }}>
        <li>아래 주소를 복사합니다.</li>
        <li><b>OA망 PC</b>의 브라우저에서 SIREN에 접속합니다.</li>
        <li>이 과제를 찾아 <b>멤버 권한을 신청</b>합니다. 승인되면 여기서 다시 들어올 수 있습니다.</li>
      </Box>
      <CopyAddress value={OA_SIREN_URL} />
    </Box>
  );
}

/** 주소 복사 — HPC VM에서는 OA로 이동할 수 없으므로 링크가 아니라 복사만 한다. */
function CopyAddress({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); } catch {
      // http(비보안) 환경에서는 clipboard API가 막혀 있다 — 예전 방식으로 복사
      const t = document.createElement('textarea'); t.value = value; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    }
    setDone(true); setTimeout(() => setDone(false), 1500);
  };
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', mt: '10px' }}>
      <Box
        component="input"
        readOnly
        value={value}
        onFocus={(e: React.FocusEvent<HTMLInputElement>) => e.target.select()}
        aria-label="OA망 SIREN 주소"
        sx={{ flex: 1, minWidth: 0, height: 30, px: '10px', border: `1px solid ${T.ln2}`, borderRadius: '4px', background: T.sf, fontFamily: FONT_MONO, fontSize: 12, color: T.tx }}
      />
      <Box component="button" type="button" onClick={copy} sx={{
        display: 'inline-flex', alignItems: 'center', gap: '4px', height: 30, px: '10px', border: `1px solid ${T.ln2}`, borderRadius: '4px',
        background: T.sf, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: done ? T.ok : T.tx, fontFamily: 'inherit',
      }}
      >
        {done ? <CheckIcon sx={{ fontSize: 14 }} /> : <CopyIcon sx={{ fontSize: 14 }} />}
        {done ? '복사됨' : '주소 복사'}
      </Box>
    </Box>
  );
}
