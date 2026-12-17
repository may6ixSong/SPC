import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Dialog } from '@mui/material';
import UpIcon from '@mui/icons-material/ArrowUpwardRounded';
import type { FsEntry } from '@/api/liberty/types';
import { toApiError } from '@/api/client';
import { SirenButton } from '@/components/common/SirenButton';
import { INPUT_SX } from '@/components/common/FormControls';
import { cachedList, listDir, normDir } from '@/lib/fsCache';
import { FONT_MONO, T } from '@/theme/tokens';

const ROW = 28;
const LIST_H = 336;

/**
 * Browse… — **HPC 파일시스템**을 backend(`GET /projects/:p/fs/list`)로 탐색한다(브라우저의 로컬 파일 선택이 아니다).
 * 폴더는 더블클릭으로 들어가고, 폴더 선택이면 "이 폴더 선택", 파일 선택이면 파일을 골라 "선택".
 *
 * 성능: 파일이 수천 개인 폴더도 보이는 행(약 12줄 + 여유)만 그린다(가상 스크롤). 이름 거르기는 받아 둔 목록에서 한다.
 * 폴더를 빨리 옮겨 다니면 이전 요청은 끊고, 한 번 본 폴더는 캐시에서 바로 보여 준다(lib/fsCache).
 */
export function FileBrowserDialog({ projectId, title, kind, exts, initialPath, onClose, onPick }: {
  projectId: string; title: string; kind: 'dir' | 'file'; exts?: string[]; initialPath?: string; onClose: () => void; onPick: (path: string) => void;
}) {
  const [path, setPath] = useState(normDir(initialPath || '/home'));
  const [typed, setTyped] = useState(path);
  const [entries, setEntries] = useState<FsEntry[]>(() => cachedList(projectId, path)?.entries ?? []);
  const [truncated, setTruncated] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [scrollTop, setScrollTop] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ac = new AbortController();
    setLoading(!cachedList(projectId, path)); setError(null);
    listDir(projectId, path, ac.signal).then((r) => {
      setEntries(r.entries); setTruncated(r.truncated); setTyped(r.path); setSel(null); setFilter(''); setLoading(false);
      if (listRef.current) listRef.current.scrollTop = 0;
      if (r.path !== path) setPath(r.path);
    }).catch((e) => { if (!ac.signal.aborted) { setLoading(false); setEntries([]); setError(toApiError(e).message); } });
    return () => ac.abort();
  }, [path, projectId]);

  const okFile = (e: FsEntry) => !exts || exts.some((x) => e.name.toLowerCase().endsWith(x));
  const visible = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return f ? entries.filter((e) => e.name.toLowerCase().includes(f)) : entries;
  }, [entries, filter, kind]);
  const up = path === '/' ? '/' : path.slice(0, path.lastIndexOf('/')) || '/';

  const first = Math.max(0, Math.floor(scrollTop / ROW) - 8);
  const last = Math.min(visible.length, Math.ceil((scrollTop + LIST_H) / ROW) + 8);

  return (
    <Dialog open onClose={onClose} maxWidth={false} PaperProps={{ sx: { width: 680 } }} transitionDuration={0}>
      <Box sx={{ display: 'flex', alignItems: 'center', height: 44, px: '16px', borderBottom: `1px solid ${T.ln}`, fontSize: 14, fontWeight: 700 }}>
        {title}
        <Box component="span" sx={{ ml: '8px', fontSize: 11, fontWeight: 600, color: T.dm }}>HPC 파일시스템</Box>
      </Box>
      <Box sx={{ p: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <Box sx={{ display: 'flex', gap: '6px' }}>
          <SirenButton onClick={() => setPath(up)} aria-label="상위 폴더"><UpIcon sx={{ fontSize: 15 }} /></SirenButton>
          <Box
            component="input"
            value={typed}
            spellCheck={false}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTyped(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter') setPath(normDir(typed)); }}
            sx={{ ...INPUT_SX, fontFamily: FONT_MONO, fontSize: 11.5 }}
          />
          <Box
            component="input"
            value={filter}
            placeholder="이 폴더에서 거르기"
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFilter(e.target.value)}
            sx={{ ...INPUT_SX, width: 170, flex: '0 0 170px' }}
          />
        </Box>
        <div
          ref={listRef}
          onScroll={(e) => setScrollTop((e.target as HTMLDivElement).scrollTop)}
          style={{ height: LIST_H, overflowY: 'auto', border: '1px solid var(--s-ln2)', borderRadius: 2, position: 'relative' }}
        >
          {loading && <div style={{ padding: 16, fontSize: 12, color: 'var(--s-dm)' }}>불러오는 중…</div>}
          {!loading && error && <div style={{ padding: 16, fontSize: 12, color: 'var(--s-danger)' }}>{error}</div>}
          {!loading && !error && !visible.length && <div style={{ padding: 16, fontSize: 12, color: 'var(--s-dm)' }}>{filter ? '맞는 항목이 없습니다' : '빈 폴더'}</div>}
          {!loading && !error && visible.length > 0 && (
            <div style={{ height: visible.length * ROW, position: 'relative' }}>
              <div style={{ position: 'absolute', top: first * ROW, left: 0, right: 0 }}>
                {visible.slice(first, last).map((e) => {
                  const disabled = !e.dir && (kind === 'dir' || !okFile(e)); // 폴더 선택 창에서도 파일은 흐리게 보여 준다(무엇이 든 폴더인지 알 수 있게)
                  const on = sel === e.path;
                  return (
                    <div
                      key={e.path}
                      className="fsrow"
                      onClick={() => !disabled && setSel(e.path)}
                      onDoubleClick={() => (e.dir ? setPath(e.path) : !disabled && onPick(e.path))}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8, height: ROW, padding: '0 10px', cursor: disabled ? 'default' : 'pointer', fontSize: 12,
                        opacity: disabled ? 0.4 : 1, background: on ? 'var(--s-pr-soft)' : undefined, color: on ? 'var(--s-sel-tx)' : undefined,
                      }}
                    >
                      <span style={{ width: 14, textAlign: 'center', color: e.dir ? '#E3A008' : 'var(--s-dm)' }}>{e.dir ? '▸' : '·'}</span>
                      <span style={{ flex: 1, fontFamily: FONT_MONO, fontSize: 11.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</span>
                      {!e.dir && e.size !== undefined && <span style={{ color: 'var(--s-dm)', fontSize: 11 }}>{(e.size / 1024).toFixed(0)} KB</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <Box sx={{ fontSize: 11, color: T.dm, display: 'flex', gap: '8px' }}>
          <span>{visible.length.toLocaleString()}개{filter && ` / 전체 ${entries.length.toLocaleString()}개`}</span>
          {truncated && <span style={{ color: 'var(--s-warn)' }}>· 항목이 많아 일부만 받았습니다 — 경로를 더 구체적으로 입력하세요</span>}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', p: '10px 16px', borderTop: `1px solid ${T.ln}`, '& .fsrow:hover': { background: T.rowHover } }}>
        <SirenButton onClick={onClose}>취소</SirenButton>
        {kind === 'dir'
          ? <SirenButton variant="primary" onClick={() => onPick(sel && entries.find((x) => x.path === sel)?.dir ? sel : path)}>이 폴더 선택</SirenButton>
          : <SirenButton variant="primary" disabled={!sel || entries.find((x) => x.path === sel)?.dir} onClick={() => sel && onPick(sel)}>선택</SirenButton>}
      </Box>
    </Dialog>
  );
}
