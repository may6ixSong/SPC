import { useEffect, useState } from 'react';
import { Box, Dialog } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { libertyApi } from '@/api/liberty/libertyApi';
import type { SavedConfigSummary } from '@/api/liberty/types';
import { ApiError, toApiError } from '@/api/client';
import { useAuth } from '@/app/AuthProvider';
import { SirenButton } from '@/components/common/SirenButton';
import { INPUT_SX } from '@/components/common/FormControls';
import { DATA_TABLE_SX, TABLE_FRAME_SX, TH_SX } from '@/components/common/table/tableSx';
import { fromPyqtPayload, toPyqtPayload } from '@/lib/liberty/pyqtFormat';
import { defaultConfig, useIsDirty, useLiberty } from '@/store/libertyStore';
import { toast } from '@/store/toastStore';
import { FONT_MONO, T } from '@/theme/tokens';

/*
 * 저장된 config(HPC DB) 다루기 — 불러오기 목록 · 저장(덮어쓰기 / 새 config) 창.
 * 사람은 userId(Knox ID)로만 보인다(HPC는 이름·부서를 저장하지도 보여 주지도 않는다).
 */

export const configKeys = { list: (p: string) => ['liberty-configs', p] as const };

export function fmtTime(iso: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function DialogFrame({ title, sub, width, children, footer, onClose }: { title: string; sub?: string; width: number; children: React.ReactNode; footer: React.ReactNode; onClose: () => void }) {
  return (
    <Dialog open onClose={onClose} maxWidth={false} PaperProps={{ sx: { width } }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: '8px', minHeight: 44, px: '16px', pt: '12px', pb: '8px', borderBottom: `1px solid ${T.ln}` }}>
        <Box sx={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', flex: '0 0 auto' }}>{title}</Box>
        {sub && <Box sx={{ fontSize: 11.5, color: T.dm }}>{sub}</Box>}
      </Box>
      <Box sx={{ p: '12px 16px' }}>{children}</Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', p: '10px 16px', borderTop: `1px solid ${T.ln}` }}>{footer}</Box>
    </Dialog>
  );
}

/* ───────────────────────────── 불러오기 ───────────────────────────── */

export function ConfigListDialog({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const me = useAuth().unixId;
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: configKeys.list(projectId), queryFn: () => libertyApi.listConfigs(projectId) });
  const { loadedConfig, replaceConfig } = useLiberty();
  const dirty = useIsDirty();
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!sel && data?.length) setSel(loadedConfig?.id && data.some((c) => c.id === loadedConfig.id) ? loadedConfig.id : data[0].id); }, [data, sel, loadedConfig]);

  const load = async () => {
    if (!sel) return;
    setBusy(true);
    try {
      const dto = await libertyApi.getConfig(projectId, sel);
      const { payload, ...summary } = dto;
      replaceConfig(fromPyqtPayload(payload, defaultConfig()), summary);
      toast(`'${dto.name}' (rev.${dto.revision})을 불러왔습니다. Step 1부터 다시 Validate 하세요.`, 'ok');
      onClose();
    } catch (e) { toast(toApiError(e).message, 'error'); } finally { setBusy(false); }
  };
  const remove = async (c: SavedConfigSummary) => {
    if (!window.confirm(`'${c.name}' config를 지울까요? 되돌릴 수 없습니다.`)) return;
    try { await libertyApi.deleteConfig(projectId, c.id); await qc.invalidateQueries({ queryKey: configKeys.list(projectId) }); if (sel === c.id) setSel(null); } catch (e) { toast(toApiError(e).message, 'error'); }
  };

  return (
    <DialogFrame
      title="저장된 Config"
      sub="이 과제에 저장된 Liberty Generator 설정 — 설계 결과물(.lib/.db)은 저장하지 않습니다."
      width={980}
      onClose={onClose}
      footer={(
        <>
          {dirty && <Box sx={{ flex: 1, fontSize: 12, color: T.warn }}>⚠ 지금 화면에 저장 안 된 변경이 있습니다. 불러오면 사라집니다.</Box>}
          <SirenButton onClick={onClose}>닫기</SirenButton>
          <SirenButton variant="primary" disabled={!sel || busy} onClick={load}>불러오기</SirenButton>
        </>
      )}
    >
      <Box sx={{ ...TABLE_FRAME_SX, maxHeight: 420, overflow: 'auto' }}>
        <Box component="table" sx={DATA_TABLE_SX}>
          <colgroup><col style={{ width: 28 }} /><col style={{ width: '30%' }} /><col style={{ width: 52 }} /><col /><col /><col /><col style={{ width: 52 }} /></colgroup>
          <thead><tr>
            <Box component="th" sx={TH_SX} />
            <Box component="th" sx={TH_SX}>이름 · 메모</Box>
            <Box component="th" sx={TH_SX}>rev</Box>
            <Box component="th" sx={TH_SX}>만든 사람</Box>
            <Box component="th" sx={TH_SX}>마지막 수정</Box>
            <Box component="th" sx={TH_SX}>마지막 Generate</Box>
            <Box component="th" sx={TH_SX} />
          </tr></thead>
          <tbody>
            {isLoading && <tr><td colSpan={7} style={{ textAlign: 'center', height: 60 }}>불러오는 중…</td></tr>}
            {error && <tr><td colSpan={7} style={{ textAlign: 'center', height: 60 }}>{toApiError(error).message}</td></tr>}
            {data && !data.length && <tr><td colSpan={7} style={{ textAlign: 'center', height: 60 }}>아직 저장된 config가 없습니다. 화면에서 설정한 뒤 "저장"으로 남기세요.</td></tr>}
            {data?.map((c) => {
              const on = sel === c.id;
              return (
                <Box component="tr" key={c.id} onClick={() => setSel(c.id)} onDoubleClick={() => { setSel(c.id); void load(); }} sx={{ cursor: 'pointer', '& td': on ? { background: `${T.prSoft} !important` } : {} }}>
                  <td><Box component="input" type="radio" readOnly checked={on} sx={{ m: 0, accentColor: T.pr }} /></td>
                  <td>
                    <Box sx={{ fontWeight: 700, display: 'flex', gap: '6px', alignItems: 'center' }}>
                      {c.name}
                      {loadedConfig?.id === c.id && <Box component="span" sx={{ fontSize: 10.5, fontWeight: 700, color: T.pr, border: `1px solid ${T.prLine}`, borderRadius: 9999, px: '6px' }}>화면에 열림</Box>}
                    </Box>
                    {c.memo && <Box sx={{ fontSize: 11.5, color: T.dm }}>{c.memo}</Box>}
                  </td>
                  <Box component="td" sx={{ fontFamily: FONT_MONO }}>{c.revision}</Box>
                  <Box component="td" sx={{ fontFamily: FONT_MONO, fontSize: 11.5 }}>{c.createdBy}</Box>
                  <td><Box sx={{ fontSize: 11.5 }}>{fmtTime(c.updatedAt)}</Box><Box sx={{ fontSize: 11, color: T.dm, fontFamily: FONT_MONO }}>{c.updatedBy}</Box></td>
                  <td>
                    {c.lastGeneratedAt
                      ? <><Box sx={{ fontSize: 11.5 }}>{fmtTime(c.lastGeneratedAt)}</Box><Box sx={{ fontSize: 11, color: T.dm }}><Box component="span" sx={{ fontFamily: FONT_MONO }}>{c.lastGeneratedBy}</Box> · 누적 {c.generateCount}회</Box></>
                      : <Box sx={{ color: T.dm }}>—</Box>}
                  </td>
                  <td>
                    {c.createdBy === me && (
                      <Box component="button" type="button" onClick={(e: React.MouseEvent) => { e.stopPropagation(); void remove(c); }} sx={{ border: 'none', background: 'none', color: T.danger, cursor: 'pointer', fontSize: 12, fontFamily: 'inherit' }}>삭제</Box>
                    )}
                  </td>
                </Box>
              );
            })}
          </tbody>
        </Box>
      </Box>
    </DialogFrame>
  );
}

/* ───────────────────────────── 저장 ───────────────────────────── */

/**
 * 저장 창 — 불러온 config가 있으면 "덮어쓰기"가 기본, 언제든 "새 config로 저장"을 고를 수 있다.
 * `forGenerate`이면 Generate 직전에 뜨는 창이다(Generate는 저장된 config로만 돈다).
 */
export function SaveConfigDialog({ projectId, forGenerate, onClose, onSaved }: {
  projectId: string; forGenerate?: boolean; onClose: () => void; onSaved: (c: SavedConfigSummary) => void;
}) {
  const qc = useQueryClient();
  const { loadedConfig, config, dbsCheck, markSaved } = useLiberty();
  const [mode, setMode] = useState<'overwrite' | 'new'>(loadedConfig ? 'overwrite' : 'new');
  const [name, setName] = useState('');
  const [memo, setMemo] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true); setErr(null);
    try {
      const payload = toPyqtPayload(config, dbsCheck);
      const dto = mode === 'overwrite' && loadedConfig
        ? await libertyApi.overwriteConfig(projectId, loadedConfig.id, { payload, ifRevision: loadedConfig.revision })
        : await libertyApi.createConfig(projectId, { name, memo, payload });
      const { payload: _p, ...summary } = dto;
      markSaved(summary);
      await qc.invalidateQueries({ queryKey: configKeys.list(projectId) });
      onSaved(summary);
    } catch (e) {
      const ae = toApiError(e);
      setErr(ae.message);
      if (ae instanceof ApiError && ae.code === 'CONFIG_STALE') setMode('new');
    } finally { setBusy(false); }
  };

  const opt = (v: 'overwrite' | 'new', label: React.ReactNode, disabled?: boolean) => (
    <Box component="label" sx={{ display: 'flex', alignItems: 'flex-start', gap: '8px', p: '10px 12px', border: `1px solid ${mode === v ? T.pr : T.ln2}`, borderRadius: '4px', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1, background: mode === v ? T.prSoft : T.sf }}>
      <Box component="input" type="radio" name="save-mode" disabled={disabled} checked={mode === v} onChange={() => setMode(v)} sx={{ m: '2px 0 0', accentColor: T.pr }} />
      <Box sx={{ flex: 1, fontSize: 12.5 }}>{label}</Box>
    </Box>
  );

  return (
    <DialogFrame
      title={forGenerate ? 'Generate 전에 설정 저장' : 'Config 저장'}
      sub={forGenerate ? 'Generate는 저장된 config로 실행하고, 실행 기록(OA)에 그 config가 남습니다.' : '이 과제의 HPC DB에 저장합니다.'}
      width={560}
      onClose={onClose}
      footer={(
        <>
          {err && <Box sx={{ flex: 1, fontSize: 12, color: T.danger }}>{err}</Box>}
          <SirenButton onClick={onClose}>취소</SirenButton>
          <SirenButton variant="primary" disabled={busy || (mode === 'new' && !name.trim())} onClick={submit}>{forGenerate ? '저장하고 Generate' : '저장'}</SirenButton>
        </>
      )}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {opt('overwrite', loadedConfig
          ? <><b>덮어쓰기</b> — <Box component="span" sx={{ fontWeight: 600 }}>{loadedConfig.name}</Box> <Box component="span" sx={{ color: T.dm, fontFamily: FONT_MONO }}>rev.{loadedConfig.revision} → rev.{loadedConfig.revision + 1}</Box></>
          : <><b>덮어쓰기</b> <Box component="span" sx={{ color: T.dm }}>— 불러온 config가 없습니다</Box></>, !loadedConfig)}
        {opt('new', (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <b>새 config로 저장</b>
            {mode === 'new' && (
              <>
                <Box component="input" autoFocus value={name} placeholder="이름 (예: DEMO_ADC_TOP · EVT0 Serial)" onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)} sx={INPUT_SX} />
                <Box component="input" value={memo} placeholder="메모 (선택)" onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMemo(e.target.value)} sx={INPUT_SX} />
              </>
            )}
          </Box>
        ))}
      </Box>
    </DialogFrame>
  );
}
