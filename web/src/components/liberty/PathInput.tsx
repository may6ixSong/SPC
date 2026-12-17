import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { SirenButton } from '@/components/common/SirenButton';
import { INPUT_SX } from '@/components/common/FormControls';
import type { FsEntry } from '@/api/liberty/types';
import { useLiberty } from '@/store/libertyStore';
import { listDir, normDir } from '@/lib/fsCache';
import { FONT_MONO, T } from '@/theme/tokens';
import { FileBrowserDialog } from './FileBrowserDialog';

const MAX_SUGGEST = 50;

/**
 * 경로 입력 + 자동완성 + Browse…(HPC 파일시스템).
 *
 * 성능(vwp Firefox): 타자를 칠 때마다 화면 전체 상태(store)를 바꾸면 Step 화면 전체가 다시 그려진다.
 * 그래서 입력값은 이 칸 안에서만 들고 있다가 **칸을 떠날 때·Enter·후보 선택·0.4초 멈춤**에만 바깥으로 넘긴다.
 * 후보는 마지막 '/' 앞 폴더를 한 번만 받아(lib/fsCache) 브라우저에서 거르고, 50개까지만 그린다.
 */
export const PathInput = memo(function PathInput({ value, onChange, kind, exts, missing, id, title }: {
  value: string; onChange: (v: string) => void; kind: 'dir' | 'file'; exts?: string[]; missing?: boolean; id?: string; title?: string;
}) {
  const projectId = useLiberty((s) => s.projectId) ?? '';
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [browse, setBrowse] = useState(false);
  const [entries, setEntries] = useState<FsEntry[] | null>(null);
  const [active, setActive] = useState(0);
  const commitTimer = useRef<ReturnType<typeof setTimeout>>();
  const lastCommitted = useRef(value);

  // 바깥 값이 바뀌면(불러오기·Import·Browse) 칸도 따라간다
  useEffect(() => { if (value !== lastCommitted.current) { setText(value); lastCommitted.current = value; } }, [value]);

  const commit = (v: string) => {
    clearTimeout(commitTimer.current);
    if (v !== lastCommitted.current) { lastCommitted.current = v; onChange(v); }
  };
  useEffect(() => () => clearTimeout(commitTimer.current), []);

  // 지금 입력한 경로의 폴더 부분 — 이 폴더가 바뀔 때만 목록을 묻는다
  const slash = text.lastIndexOf('/');
  const dir = slash >= 0 ? normDir(text.slice(0, slash + 1) || '/') : null;
  const prefix = slash >= 0 ? text.slice(slash + 1) : '';

  useEffect(() => {
    if (!open || !dir || !projectId) return undefined;
    const ac = new AbortController();
    const t = setTimeout(() => {
      listDir(projectId, dir, ac.signal).then((r) => setEntries(r.entries)).catch(() => { if (!ac.signal.aborted) setEntries([]); });
    }, 150);
    return () => { clearTimeout(t); ac.abort(); };
  }, [open, dir, projectId]);

  const suggestions = useMemo(() => {
    if (!entries || !dir) return [];
    const p = prefix.toLowerCase();
    const out: FsEntry[] = [];
    for (const e of entries) {
      if (kind === 'dir' && !e.dir) continue;
      if (!e.dir && exts && !exts.some((x) => e.name.toLowerCase().endsWith(x))) continue;
      if (p && !e.name.toLowerCase().startsWith(p)) continue;
      out.push(e);
      if (out.length >= MAX_SUGGEST) break;
    }
    return out;
  }, [entries, dir, prefix, kind, exts]);
  useEffect(() => setActive(0), [dir, prefix]);

  const pick = (e: FsEntry) => {
    const next = e.dir ? `${e.path}/` : e.path;
    setText(next);
    if (e.dir) { commit(e.path); setOpen(true); } else { commit(next); setOpen(false); }
  };

  const showMissing = missing && !text.trim();
  const showList = open && !!dir && suggestions.length > 0;
  return (
    <Box sx={{ display: 'flex', gap: '6px', alignItems: 'center', width: '100%' }}>
      <Box sx={{ position: 'relative', flex: 1, minWidth: 0 }}>
        <Box
          component="input"
          id={id}
          data-field={id}
          value={text}
          spellCheck={false}
          autoComplete="off"
          placeholder={showMissing ? '필수 입력' : kind === 'dir' ? '/path/to/folder' : '/path/to/file'}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            const v = e.target.value;
            setText(v); setOpen(true);
            clearTimeout(commitTimer.current);
            commitTimer.current = setTimeout(() => commit(v), 400);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => { commit(text.length > 1 ? text.replace(/\/+$/, '') : text); setTimeout(() => setOpen(false), 120); }}
          onKeyDown={(e: React.KeyboardEvent) => {
            if (showList && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault();
              setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + suggestions.length) % suggestions.length);
            } else if (showList && (e.key === 'Tab' || (e.key === 'Enter' && prefix))) {
              e.preventDefault(); pick(suggestions[active]);
            } else if (e.key === 'Enter') { commit(text); setOpen(false); } else if (e.key === 'Escape') setOpen(false);
          }}
          sx={{
            ...INPUT_SX, fontFamily: FONT_MONO, fontSize: 11.5,
            ...(showMissing ? { borderColor: `${T.danger} !important`, background: `${T.dangerSoft} !important`, '&::placeholder': { color: T.danger, fontWeight: 600 } } : {}),
          }}
        />
        {showList && (
          // 후보 목록 — 행마다 MUI sx를 쓰지 않고 가벼운 div로 그린다(Firefox에서 스타일 계산 비용을 줄인다)
          <div
            role="listbox"
            onMouseDown={(e) => e.preventDefault()}
            style={{
              position: 'absolute', zIndex: 30, top: 30, left: 0, right: 0, maxHeight: 264, overflowY: 'auto', background: 'var(--s-sf)',
              border: '1px solid var(--s-ln2)', borderRadius: 4, boxShadow: '0 4px 12px rgba(15,23,42,.12)', fontFamily: FONT_MONO, fontSize: 11.5,
            }}
          >
            {suggestions.map((e, i) => (
              <div
                key={e.path}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(e)}
                style={{ display: 'flex', gap: 8, alignItems: 'center', height: 24, padding: '0 10px', cursor: 'pointer', background: i === active ? 'var(--s-pr-soft)' : undefined }}
              >
                <span style={{ width: 14, color: e.dir ? '#E3A008' : 'var(--s-dm)' }}>{e.dir ? '▸' : '·'}</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}{e.dir ? '/' : ''}</span>
              </div>
            ))}
            {suggestions.length >= MAX_SUGGEST && <div style={{ padding: '4px 10px', color: 'var(--s-dm)', fontFamily: 'inherit' }}>… 더 있습니다. 이름을 더 입력해 좁히세요.</div>}
          </div>
        )}
      </Box>
      <SirenButton onClick={() => setBrowse(true)} sx={{ flex: '0 0 auto' }}>Browse…</SirenButton>
      {browse && (
        <FileBrowserDialog
          projectId={projectId}
          title={title ?? (kind === 'dir' ? '폴더 선택' : '파일 선택')}
          kind={kind}
          exts={exts}
          initialPath={text}
          onClose={() => setBrowse(false)}
          onPick={(p) => { setText(p); commit(p); setBrowse(false); }}
        />
      )}
    </Box>
  );
});
