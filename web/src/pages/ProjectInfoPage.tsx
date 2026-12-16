import { Box } from '@mui/material';
import { Link, useParams } from 'react-router-dom';
import ArrowRightIcon from '@mui/icons-material/ArrowForwardRounded';
import { AppShell } from '@/components/layout/AppShell';
import { SubHeader } from '@/components/common/SubHeader';
import { milestoneProgress, OaMilestone, useOaProject } from '@/api/oaApi';
import { HPC_TOOLS } from '@/config/tools';
import { FONT_MONO, T } from '@/theme/tokens';

/** HPC 쪽 Project Information — 머리에 OA와 같은 마일스톤, 본문은 이 과제에서 쓸 수 있는 Design Data 도구. */
export function ProjectInfoPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { data: p, isLoading } = useOaProject(projectId);
  if (!p) {
    return <AppShell><Box sx={{ p: '40px', textAlign: 'center', color: T.dm }}>{isLoading ? 'Loading…' : 'Project not found in SIREN OA.'}</Box></AppShell>;
  }
  const pr = milestoneProgress(p.milestones);
  return (
    <AppShell>
      <SubHeader title="Project Information" meta={<><IdPill>{p.code}</IdPill><IdPill>{p.revision}</IdPill></>} tabs={[{ id: 'overview', label: 'Overview' }]} activeTab="overview" />
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', p: '12px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <Box>
          <SectionTitle>Milestones</SectionTitle>
          <Box sx={{ border: `1px solid ${T.ln2}`, borderRadius: '2px', background: T.sf, p: '12px 12px 10px' }}>
            <MilestoneBar ms={p.milestones} />
            <Box sx={{ mt: '10px', fontSize: 12, color: T.tx2 }}>{pr.done}/{pr.total} milestones complete</Box>
          </Box>
        </Box>
        <Box>
          <SectionTitle>Design Data Tools</SectionTitle>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '12px' }}>
            {HPC_TOOLS.map((t) => (
              <Box key={t.key} component={Link} to={`/projects/${p._id}/tools/${t.key}`} sx={{
                display: 'flex', flexDirection: 'column', gap: '8px', p: '14px 16px', textDecoration: 'none', color: T.tx, background: T.sf,
                border: `1px solid ${T.ln2}`, borderRadius: '4px', transition: 'border-color .15s, background-color .15s',
                '&:hover': { borderColor: T.pr, background: T.rowHover },
              }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Box sx={{ width: 32, height: 32, borderRadius: '6px', display: 'grid', placeItems: 'center', background: T.prSoft, color: T.pr }}><t.Icon sx={{ fontSize: 18 }} /></Box>
                  <Box sx={{ fontSize: 14, fontWeight: 700 }}>{t.name}</Box>
                  <Box sx={{ flex: 1 }} />
                  <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: 12, fontWeight: 600, color: T.pr }}>Open <ArrowRightIcon sx={{ fontSize: 14 }} /></Box>
                </Box>
                <Box sx={{ fontSize: 12, color: T.tx2, lineHeight: '18px' }}>{t.description}</Box>
                <Box sx={{ display: 'flex', gap: '16px', fontSize: 11, color: T.dm }}>
                  <span><b>Input</b> {t.inputs}</span>
                  <span><b>Output</b> {t.outputs}</span>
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

/** OA Project Information의 마일스톤 띠 — 기간 비례 폭, 지난 것 옅은 주색 · 지금 것은 오늘까지 주색 · 앞으로는 회색. */
function MilestoneBar({ ms }: { ms: OaMilestone[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const days = (a: string, b: string) => Math.max(1, (Date.parse(b) - Date.parse(a)) / 86_400_000);
  return (
    <Box sx={{ display: 'flex', gap: '4px' }}>
      {ms.map((m) => {
        const past = m.end < today;
        const cur = m.start <= today && today <= m.end;
        const fill = cur ? (Date.parse(today) - Date.parse(m.start)) / (Date.parse(m.end) - Date.parse(m.start)) : past ? 1 : 0;
        return (
          <Box key={m.id} sx={{ flex: days(m.start, m.end), minWidth: 0 }}>
            <Box sx={{ height: 8, borderRadius: 9999, background: T.sf4, overflow: 'hidden' }}>
              <Box sx={{ width: `${fill * 100}%`, height: '100%', background: cur ? T.pr : T.prLine }} />
            </Box>
            <Box sx={{ mt: '6px', fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, color: cur ? T.pr : T.tx2 }}>{m.name}</Box>
            <Box sx={{ fontFamily: FONT_MONO, fontSize: 11, color: T.dm }}>~{m.end.slice(5).replace('-', '.')}</Box>
          </Box>
        );
      })}
    </Box>
  );
}
