import { useEffect, useState } from 'react';
import { Box, Dialog } from '@mui/material';
import FolderIcon from '@mui/icons-material/Folder';
import FileIcon from '@mui/icons-material/InsertDriveFileOutlined';
import UpIcon from '@mui/icons-material/ArrowUpwardRounded';
import { libertyApi } from '@/api/liberty/libertyApi';
import type { FsEntry } from '@/api/liberty/types';
import { SirenButton } from '@/components/common/SirenButton';
import { INPUT_SX } from '@/components/common/FormControls';
import { FONT_MONO, T } from '@/theme/tokens';

/**
 * Browse… — **HPC 파일시스템**을 backend(`GET /fs/list`)로 탐색한다(브라우저의 로컬 파일 선택이 아니다).
 * 폴더는 더블클릭으로 들어가고, 폴더 선택이면 "Select this folder", 파일 선택이면 파일을 골라 Select.
 */
export function FileBrowserDialog({ title, kind, exts, initialPath, onClose, onPick }: {
  title: string; kind: 'dir' | 'file'; exts?: string[]; initialPath?: string; onClose: () => void; onPick: (path: string) => void;
}) {
  const [path, setPath] = useState(initialPath || '/home/sdp.op');
  const [typed, setTyped] = useState(path);
  const [entries, setEntries] = useState<FsEntry[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    libertyApi.browse(path).then((r) => {
      if (!alive) return;
      setEntries(r.entries); setTyped(r.path); setSel(null); setLoading(false);
      if (r.path !== path) setPath(r.path);
    }).catch(() => setLoading(false));
    return () => { alive = false; };
  }, [path]);

  const visible = entries.filter((e) => e.dir || kind === 'file');
  const okFile = (e: FsEntry) => !exts || exts.some((x) => e.name.toLowerCase().endsWith(x));
  const up = path === '/' ? '/' : path.slice(0, path.lastIndexOf('/')) || '/';

  return (
    <Dialog open onClose={onClose} maxWidth={false} PaperProps={{ sx: { width: 640 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', height: 44, px: '16px', borderBottom: `1px solid ${T.ln}`, fontSize: 14, fontWeight: 700 }}>
        {title}
        <Box component="span" sx={{ ml: '8px', fontSize: 11, fontWeight: 600, color: T.dm }}>HPC file system</Box>
      </Box>
      <Box sx={{ p: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <Box sx={{ display: 'flex', gap: '6px' }}>
          <SirenButton onClick={() => setPath(up)} aria-label="Up one level"><UpIcon sx={{ fontSize: 15 }} /></SirenButton>
          <Box
            component="input"
            value={typed}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTyped(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter') setPath(typed); }}
            sx={{ ...INPUT_SX, fontFamily: FONT_MONO, fontSize: 11.5 }}
          />
        </Box>
        <Box sx={{ height: 320, overflow: 'auto', border: `1px solid ${T.ln2}`, borderRadius: '2px' }}>
          {loading && <Box sx={{ p: '16px', fontSize: 12, color: T.dm }}>Loading…</Box>}
          {!loading && !visible.length && <Box sx={{ p: '16px', fontSize: 12, color: T.dm }}>Empty folder</Box>}
          {!loading && visible.map((e) => {
            const disabled = !e.dir && !okFile(e);
            const on = sel === e.path;
            return (
              <Box
                key={e.path}
                onClick={() => !disabled && setSel(e.path)}
                onDoubleClick={() => (e.dir ? setPath(e.path) : !disabled && onPick(e.path))}
                sx={{
                  display: 'flex', alignItems: 'center', gap: '8px', height: 30, px: '10px', cursor: disabled ? 'default' : 'pointer', fontSize: 12,
                  opacity: disabled ? 0.4 : 1, background: on ? T.prSoft : 'transparent', color: on ? T.selTx : T.tx,
                  '&:hover': { background: on ? T.prSoft : T.rowHover },
                }}
              >
                {e.dir ? <FolderIcon sx={{ fontSize: 16, color: '#E3A008' }} /> : <FileIcon sx={{ fontSize: 16, color: T.dm }} />}
                <Box component="span" sx={{ flex: 1, fontFamily: FONT_MONO, fontSize: 11.5 }}>{e.name}</Box>
                {!e.dir && e.size !== undefined && <Box component="span" sx={{ color: T.dm, fontSize: 11 }}>{(e.size / 1024).toFixed(0)} KB</Box>}
              </Box>
            );
          })}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', p: '10px 16px', borderTop: `1px solid ${T.ln}` }}>
        <SirenButton onClick={onClose}>Cancel</SirenButton>
        {kind === 'dir'
          ? <SirenButton variant="primary" onClick={() => onPick(sel && entries.find((x) => x.path === sel)?.dir ? sel : path)}>Select this folder</SirenButton>
          : <SirenButton variant="primary" disabled={!sel || entries.find((x) => x.path === sel)?.dir} onClick={() => sel && onPick(sel)}>Select</SirenButton>}
      </Box>
    </Dialog>
  );
}
