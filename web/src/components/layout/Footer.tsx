import { Box } from '@mui/material';
import { T } from '@/theme/tokens';

/**
 * 앱 셸 맨 아래 푸터 — SDP_WEB `Footer.tsx`와 같은 모양(UI_Design GUIDE 영역 5 "하단 크롬").
 * 위 1px 선 + #EDF2F4 면에 오른쪽 정렬 11px 한 줄(자간 0.8px). 높이는 고정값이 아니라 내용 높이(1 + 1 + 12 + 2 = 16px)다.
 * 색은 라이트·다크 모두 index.html의 `--s-ft-*`다.
 *
 * SDP의 Privacy Policy 링크는 두지 않는다 — SIREN에는 개인정보 처리방침 화면이 없다.
 */
export function Footer() {
  return (
    <Box component="footer" sx={{ flex: '0 0 auto', width: '100%', background: T.ftBg }}>
      <Box sx={{ height: '1px', width: '100%', background: T.ftLn }} />
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', px: '20px', pt: '1px', pb: '2px' }}>
        <Box component="span" sx={{ fontSize: 11, lineHeight: '12px', letterSpacing: '0.8px', color: T.ftTx }}>
          © 2026 Samsung
        </Box>
      </Box>
    </Box>
  );
}
