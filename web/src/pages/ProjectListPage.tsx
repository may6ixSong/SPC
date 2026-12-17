import { useMemo, useState } from 'react';
import { Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { SubHeader } from '@/components/common/SubHeader';
import { DATA_TABLE_SX, TABLE_FRAME_SX, TH_SX } from '@/components/common/table/tableSx';
import { useProjects } from '@/api/projectApi';
import { FormInput } from '@/components/common/FormControls';
import { FONT_MONO, T } from '@/theme/tokens';

/**
 * 과제 목록(HPC 홈) — **내가 멤버인 과제만** 보인다(backend `GET /projects`가 그렇게 돌려준다).
 * 과제 생성·멤버 관리는 SIREN OA에서 한다.
 */
export function ProjectListPage() {
  const { data, isLoading, isError } = useProjects();
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data ?? [])
      .filter((p) => !needle || `${p.name} ${p.code}`.toLowerCase().includes(needle))
      .sort((a, b) => a.code.localeCompare(b.code) || a.name.localeCompare(b.name));
  }, [data, q]);

  return (
    <AppShell>
      <SubHeader
        title="과제"
        actions={<Box sx={{ width: 260 }}><FormInput search value={q} onChange={setQ} placeholder="과제 검색" ariaLabel="과제 검색" /></Box>}
      />
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', p: '12px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '6px', minHeight: 24, fontSize: 12, color: T.tx2 }}>
          전체 {rows.length}
          <Box component="span" sx={{ width: '1px', height: 12, background: T.ln2 }} />
          <Box component="span" sx={{ color: T.dm }}>내가 멤버인 과제만 보입니다. 과제 생성·멤버 신청은 HPC망이 아니라 OA망 PC에서 SIREN에 접속해 합니다.</Box>
        </Box>
        <Box sx={TABLE_FRAME_SX}>
          <Box component="table" sx={DATA_TABLE_SX}>
            <colgroup>
              <col style={{ width: '50%' }} /><col />
            </colgroup>
            <thead>
              <tr>
                <Box component="th" sx={TH_SX}>과제</Box>
                <Box component="th" sx={TH_SX}>Project Code</Box>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={2} style={{ textAlign: 'center', height: 80 }}>불러오는 중…</td></tr>}
              {isError && <tr><td colSpan={2} style={{ textAlign: 'center', height: 80 }}>HPC backend에 연결할 수 없습니다.</td></tr>}
              {!isLoading && !isError && !rows.length && <tr><td colSpan={2} style={{ textAlign: 'center', height: 80 }}>멤버로 등록된 과제가 없습니다.</td></tr>}
              {rows.map((p) => (
                <Box component="tr" key={p.slug} onClick={() => navigate(`/projects/${p.slug}`)} sx={{ cursor: 'pointer' }}>
                  <Box component="td" sx={{ fontWeight: 600 }}>{p.name}</Box>
                  <Box component="td" sx={{ fontFamily: FONT_MONO, color: T.tx2 }}>{p.code}</Box>
                </Box>
              ))}
            </tbody>
          </Box>
        </Box>
      </Box>
    </AppShell>
  );
}
