import { useEffect, useRef, useState } from 'react';
import { Box, Dialog } from '@mui/material';
import { libertyApi } from '@/api/liberty/libertyApi';
import type { FileContent } from '@/api/liberty/types';
import { FONT_MONO } from '@/theme/tokens';

const LINE_H = 18;

/**
 * 생성된 liberty 읽기 전용 뷰어 — PyQt `ui/file_viewer.py`처럼 어두운 바탕 + 줄번호 + vim 상태줄.
 * j/k · h/l · g/G · Ctrl+D/U 이동, "/" 검색 → Enter, n/N 다음/이전(끝에서 감아 돈다), q/Esc 닫기. 편집·저장은 없다.
 * 내용은 backend `GET /fs/read`(HPC 파일)로 읽는다.
 */
export function FileViewerDialog({ projectId, path, onClose }: { projectId: string; path: string; onClose: () => void }) {
  const [file, setFile] = useState<FileContent | null>(null);
  const [cursor, setCursor] = useState(0);
  const [search, setSearch] = useState<string | null>(null);
  const [last, setLast] = useState('');
  const [msg, setMsg] = useState('');
  const bodyRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => { libertyApi.readFile(projectId, path).then(setFile); }, [projectId, path]);
  // 보이는 줄만 그린다(수만 줄짜리 liberty도 가볍게) — 스크롤 위치·높이만 상태로 든다
  const [view, setView] = useState({ top: 0, h: 600 });
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return undefined;
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setView({ top: el.scrollTop, h: el.clientHeight })); };
    on();
    el.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); el.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, [file]);
  // div 에는 autoFocus 가 먹지 않는다 — 열리자마자 키(j/k, /)를 받도록 직접 포커스한다.
  useEffect(() => { if (file) rootRef.current?.focus(); }, [file]);
  const n = file?.lines.length ?? 0;

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const top = cursor * LINE_H;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (top + LINE_H > el.scrollTop + el.clientHeight) el.scrollTop = top + LINE_H - el.clientHeight;
  }, [cursor]);

  const find = (pat: string, dir: 1 | -1) => {
    if (!file || !pat) return;
    for (let k = 1; k <= n; k += 1) {
      const i = (cursor + dir * k + n) % n;
      if (file.lines[i].includes(pat)) {
        setCursor(i);
        setMsg((dir === 1 ? i < cursor : i > cursor) ? 'search hit BOTTOM, continuing at TOP' : `/${pat}`);
        return;
      }
    }
    setMsg(`E486: Pattern not found: ${pat}`);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (search !== null) return;
    const page = Math.floor((bodyRef.current?.clientHeight ?? 400) / LINE_H / 2);
    const k = e.key;
    if (k === 'q' || k === 'Escape') { e.preventDefault(); onClose(); return; }
    const mv = (to: number) => { e.preventDefault(); setCursor(Math.max(0, Math.min(n - 1, to))); };
    if (k === 'j' || k === 'ArrowDown') mv(cursor + 1);
    else if (k === 'k' || k === 'ArrowUp') mv(cursor - 1);
    else if (k === 'g') mv(0);
    else if (k === 'G') mv(n - 1);
    else if (e.ctrlKey && k === 'd') mv(cursor + page);
    else if (e.ctrlKey && k === 'u') mv(cursor - page);
    else if (k === '/') { e.preventDefault(); setSearch(''); }
    else if (k === 'n') { e.preventDefault(); find(last, 1); }
    else if (k === 'N') { e.preventDefault(); find(last, -1); }
  };

  return (
    <Dialog open onClose={onClose} maxWidth={false} PaperProps={{ sx: { width: '80vw', height: '82vh', background: '#0d1117', border: '1px solid #30363d', overflow: 'hidden' } }}>
      <Box ref={rootRef} tabIndex={0} onKeyDown={onKey} sx={{ outline: 'none', display: 'flex', flexDirection: 'column', height: '100%', color: '#c9d1d9', fontFamily: FONT_MONO, fontSize: 12 }}>
        <Box ref={bodyRef} sx={{ flex: 1, overflow: 'auto' }}>
          {!file && <Box sx={{ p: '12px', color: '#8b949e' }}>불러오는 중…</Box>}
          {file && (() => {
            const first = Math.max(0, Math.floor(view.top / LINE_H) - 20);
            const last2 = Math.min(n, Math.ceil((view.top + view.h) / LINE_H) + 20);
            const rows = [];
            for (let i = first; i < last2; i += 1) {
              const l = file.lines[i];
              const on = i === cursor;
              rows.push(
                <div key={i} onClick={() => setCursor(i)} style={{ display: 'flex', height: LINE_H, lineHeight: `${LINE_H}px`, background: on ? '#161b22' : undefined }}>
                  <span style={{ width: 56, flex: '0 0 56px', textAlign: 'right', paddingRight: 12, color: on ? '#e3b341' : '#484f58', userSelect: 'none' }}>{i + 1}</span>
                  <span style={{ whiteSpace: 'pre' }}>{last && l.includes(last) ? highlight(l, last) : l}</span>
                </div>,
              );
            }
            return <div style={{ height: n * LINE_H, position: 'relative' }}><div style={{ position: 'absolute', top: first * LINE_H, left: 0, right: 0 }}>{rows}</div></div>;
          })()}
        </Box>
        {search !== null ? (
          <Box
            component="form"
            onSubmit={(e: React.FormEvent) => { e.preventDefault(); setLast(search); setSearch(null); find(search, 1); rootRef.current?.focus(); }}
            sx={{ display: 'flex', alignItems: 'center', height: 22, px: '8px', background: '#161b22' }}
          >
            /
            <Box component="input" autoFocus value={search} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
              onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setSearch(null); } }}
              sx={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#c9d1d9', fontFamily: 'inherit', fontSize: 12 }}
            />
          </Box>
        ) : (
          <Box sx={{ display: 'flex', height: 22, alignItems: 'center', px: '8px', gap: '12px', background: '#21262d', color: '#8b949e', fontSize: 11 }}>
            <Box component="span" sx={{ color: '#c9d1d9' }}>"{path}" [readonly]</Box>
            <Box component="span" sx={{ flex: 1, color: msg.startsWith('E') ? '#f85149' : '#8b949e' }}>{msg}</Box>
            <span>{cursor + 1},1</span>
            <span>{n ? Math.round(((cursor + 1) / n) * 100) : 0}%</span>
            <span>q: 닫기 · /: 검색</span>
          </Box>
        )}
      </Box>
    </Dialog>
  );
}

function highlight(line: string, pat: string) {
  const parts = line.split(pat);
  return parts.map((p, i) => (
    <span key={i}>{p}{i < parts.length - 1 && <span style={{ background: '#e3b341', color: '#0d1117' }}>{pat}</span>}</span>
  ));
}
