import { useEffect } from 'react';
import { Box } from '@mui/material';
import { useToastStore } from '@/store/toastStore';
import { R, T } from '@/theme/tokens';

/** 화면 아래 가운데 알림(OA Toast와 같은 어두운 알약). 3초 뒤 사라진다. */
export function Toast() {
  const { msg, tone, seq, hide } = useToastStore();
  useEffect(() => {
    if (!msg) return undefined;
    const t = setTimeout(hide, 3000);
    return () => clearTimeout(t);
  }, [msg, seq, hide]);
  if (!msg) return null;
  const dot = tone === 'ok' ? T.ok : tone === 'error' ? T.danger : T.pr;
  return (
    <Box role="status" sx={{
      position: 'fixed', left: '50%', bottom: 32, transform: 'translateX(-50%)', zIndex: 2000, display: 'flex', alignItems: 'center', gap: '8px',
      px: '14px', py: '8px', borderRadius: `${R.sm}px`, background: T.inv, color: T.invTx, fontSize: 12, fontWeight: 500, boxShadow: T.shLg,
    }}>
      <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', background: dot }} />
      {msg}
    </Box>
  );
}
