import { useMemo, useState } from 'react';
import { Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreRounded';
import { AppShell } from '@/components/layout/AppShell';
import { SubHeader } from '@/components/common/SubHeader';
import { DATA_TABLE_SX, TABLE_FRAME_SX, TH_SX } from '@/components/common/table/tableSx';
import { milestoneProgress, OaProject, useOaProjects } from '@/api/oaApi';
import { FormInput } from '@/components/common/FormControls';
import { FONT_MONO, T } from '@/theme/tokens';

/**
 * 과제 목록(HPC 홈) — OA SIREN 홈과 같은 화면. 목록은 OA api에서 읽는다(과제는 OA에서 만든다).
 * 과제를 누르면 같은 과제로 들어간다(`/projects/:id` — id도 OA 과제 id 그대로).
 */
export function ProjectListPage() {
  const { data, isLoading, isError } = useOaProjects();
  const [tab, setTab] = useState<'mine' | 'all'>('mine');
  const [q, setQ] = useState('');
  const [folded, setFolded] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data ?? [])
      .filter((p) => tab === 'all' || p.mine !== false)
      .filter((p) => !needle || `${p.name} ${p.code} ${p.revision}`.toLowerCase().includes(needle));
  }, [data, tab, q]);
  const groups = useMemo(() => {
    const m = new Map<string, OaProject[]>();
    rows.forEach((p) => m.set(p.projectCode, [...(m.get(p.projectCode) ?? []), p]));
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [rows]);

  return (
    <AppShell>
      <SubHeader
        title="Projects"
        tabs={[{ id: 'mine', label: 'My Projects' }, { id: 'all', label: 'All Projects' }]}
        activeTab={tab}
        onTabChange={(id) => setTab(id as 'mine' | 'all')}
        actions={<Box sx={{ width: 260 }}><FormInput search value={q} onChange={setQ} placeholder="Search projects" ariaLabel="Search projects" /></Box>}
      />
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', p: '12px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '6px', minHeight: 24, fontSize: 12, color: T.tx2 }}>
          Total {rows.length}
          <Box component="span" sx={{ width: '1px', height: 12, background: T.ln2 }} />
          <Box component="span" sx={{ color: T.dm }}>Projects are created and managed in SIREN OA — this list is read from there.</Box>
        </Box>
        <Box sx={TABLE_FRAME_SX}>
          <Box component="table" sx={DATA_TABLE_SX}>
            <colgroup>
              <col style={{ width: '36%' }} /><col style={{ width: '17%' }} /><col style={{ width: '10%' }} /><col style={{ width: '11%' }} /><col />
            </colgroup>
            <thead>
              <tr>
                <Box component="th" sx={TH_SX}>Project</Box>
                <Box component="th" sx={TH_SX}>Project Code</Box>
                <Box component="th" sx={TH_SX}>Ver. Opt</Box>
                <Box component="th" sx={TH_SX}>Revision</Box>
                <Box component="th" sx={TH_SX}>Milestone</Box>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={5} style={{ textAlign: 'center', height: 80, color: 'inherit' }}>Loading…</td></tr>}
              {isError && <tr><td colSpan={5} style={{ textAlign: 'center', height: 80 }}>Could not reach SIREN OA.</td></tr>}
              {!isLoading && !isError && !rows.length && <tr><td colSpan={5} style={{ textAlign: 'center', height: 80 }}>No project.</td></tr>}
              {groups.map(([code, list]) => (
                <GroupRows key={code} code={code} list={list} folded={!!folded[code]} onToggle={() => setFolded((f) => ({ ...f, [code]: !f[code] }))} onOpen={(id) => navigate(`/projects/${id}`)} />
              ))}
            </tbody>
          </Box>
        </Box>
      </Box>
    </AppShell>
  );
}

function GroupRows({ code, list, folded, onToggle, onOpen }: { code: string; list: OaProject[]; folded: boolean; onToggle: () => void; onOpen: (id: string) => void }) {
  return (
    <>
      <Box component="tr" onClick={onToggle} sx={{ cursor: 'pointer', '& td': { background: `${T.sf2} !important` } }}>
        <td colSpan={5}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', pl: '4px', fontWeight: 700, fontFamily: FONT_MONO }}>
            <ExpandMoreIcon sx={{ fontSize: 16, color: T.dm, transform: folded ? 'rotate(-90deg)' : 'none' }} />
            {code}
            <Box component="span" sx={{ fontWeight: 400, color: T.tx2, fontFamily: 'inherit' }}>({list.length})</Box>
          </Box>
        </td>
      </Box>
      {!folded && list.sort((a, b) => b.revision.localeCompare(a.revision)).map((p) => {
        const pr = milestoneProgress(p.milestones);
        return (
          <Box component="tr" key={p._id} onClick={() => onOpen(p._id)} sx={{ cursor: 'pointer' }}>
            <Box component="td" sx={{ pl: '32px !important', fontWeight: 600 }}>{p.name}</Box>
            <Box component="td" sx={{ fontFamily: FONT_MONO, color: T.tx2 }}>{p.projectCode}</Box>
            <Box component="td" sx={{ fontFamily: FONT_MONO, color: T.tx2 }}>{p.verOpt}</Box>
            <td><Box component="span" sx={{ px: '8px', py: '1px', borderRadius: 9999, background: T.sf4, fontFamily: FONT_MONO, fontWeight: 600, fontSize: 11 }}>{p.revision}</Box></td>
            <td>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Box component="span" sx={{ width: 64 }}>{pr.current}</Box>
                <Box sx={{ flex: 1, maxWidth: 220, height: 4, borderRadius: 9999, background: T.sf4, overflow: 'hidden' }}>
                  <Box sx={{ width: `${pr.pct * 100}%`, height: '100%', background: T.pr }} />
                </Box>
                <Box component="span" sx={{ color: T.dm, fontSize: 11 }}>{pr.done}/{pr.total}</Box>
              </Box>
            </td>
          </Box>
        );
      })}
    </>
  );
}
