import { Box } from '@mui/material';
import { Link } from 'react-router-dom';
import ArrowRightIcon from '@mui/icons-material/ArrowForwardRounded';
import { AppShell } from '@/components/layout/AppShell';
import { SubHeader } from '@/components/common/SubHeader';
import { useCurrentProject } from '@/app/ProjectGate';
import { HPC_TOOLS } from '@/config/tools';
import { FONT_MONO, T } from '@/theme/tokens';

/** 과제 정보 — 이 과제에서 쓸 수 있는 HPC 도구. (멤버는 HPC에 보이지 않는다 — OA에서 관리) */
export function ProjectInfoPage() {
  const p = useCurrentProject();
  return (
    <AppShell>
      <SubHeader title="과제 정보" meta={<IdPill>{p.code}</IdPill>} />
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', p: '12px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <Box>
          <SectionTitle>Design Data 도구</SectionTitle>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '12px' }}>
            {HPC_TOOLS.map((t) => (
              <Box key={t.key} component={Link} to={`/projects/${p.slug}/tools/${t.key}`} sx={{
                display: 'flex', flexDirection: 'column', gap: '8px', p: '14px 16px', textDecoration: 'none', color: T.tx, background: T.sf,
                border: `1px solid ${T.ln2}`, borderRadius: '4px', transition: 'border-color .15s, background-color .15s',
                '&:hover': { borderColor: T.pr, background: T.rowHover },
              }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Box sx={{ width: 32, height: 32, borderRadius: '6px', display: 'grid', placeItems: 'center', background: T.prSoft, color: T.pr }}><t.Icon sx={{ fontSize: 18 }} /></Box>
                  <Box sx={{ fontSize: 14, fontWeight: 700 }}>{t.name}</Box>
                  <Box sx={{ flex: 1 }} />
                  <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: 12, fontWeight: 600, color: T.pr }}>열기 <ArrowRightIcon sx={{ fontSize: 14 }} /></Box>
                </Box>
                <Box sx={{ fontSize: 12, color: T.tx2, lineHeight: '18px' }}>{t.description}</Box>
                <Box sx={{ display: 'flex', gap: '16px', fontSize: 11, color: T.dm }}>
                  <span><b>입력</b> {t.inputs}</span>
                  <span><b>출력</b> {t.outputs}</span>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </AppShell>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Box component="h2" sx={{ m: '0 0 8px', fontSize: 14, fontWeight: 700, color: T.tx }}>{children}</Box>;
}

export function IdPill({ children }: { children: React.ReactNode }) {
  return (
    <Box component="span" sx={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, lineHeight: '18px', px: '8px', borderRadius: 9999, border: `1px solid ${T.ln2}`, background: T.sf, color: T.tx }}>
      {children}
    </Box>
  );
}

