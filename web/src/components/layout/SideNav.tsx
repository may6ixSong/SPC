import { ReactNode } from 'react';
import { Box, Tooltip } from '@mui/material';
import { Link } from 'react-router-dom';
import PanelLeftClose from '@mui/icons-material/KeyboardDoubleArrowLeftRounded';
import PanelLeftOpen from '@mui/icons-material/KeyboardDoubleArrowRightRounded';
import { useDrawerCollapsed } from '@/hooks/useDrawerCollapsed';
import { FONT_MONO, T } from '@/theme/tokens';

/*
 * 왼쪽 메뉴 공용 부품 — Workspace 왼쪽 메뉴(WorkspaceDrawer)와 ECM 왼쪽 메뉴(EcmDrawer)가 같은 모양을 쓴다.
 *
 * 2026-12-07(사용자 지시): UI_Design `patterns/left-panel.md`(R7 사이드바 배치) 규격으로 맞췄다 —
 *   폭 240(펼침) / 44(접힘) · 머리줄 40px(제목 12px/700 + 접기 버튼 28×28) · 최상위 줄 36px(12px/700) · 하위 줄 32px(12px/400) ·
 *   선택 = 바탕 #F0F9FF + 왼쪽 3px 막대 #3392D3 + 글자 #0077C8(셋 다) · hover #F8FAFC · 묶음 제목 줄 = 회색 바탕(#F3F6F8) + 위아래 1px 선 ·
 *   펼침·접힘·폭 변화에 애니메이션 없음(hover 바탕 전환 0.15s만).
 */

/**
 * 메뉴 틀 — 맨 위에 제목 줄(`title`)을 두고, 접기·펼치기 버튼은 그 줄 오른쪽 끝에 둔다. 접으면 44px 띠만 남고 버튼은 띠 맨 위에 있다.
 * (접힌 띠에 `rail`을 남기는 것은 ECM 메뉴만 쓰는 확장이다 — 2026-12-03 사용자 요청.)
 */
export function SideNavFrame({ label, title, width = 240, rail, children }: {
  label: string; title: ReactNode;
  /** 펼친 폭(px) — 기본은 DNA 값 240이다. */
  width?: number;
  /** 접었을 때 띠에 남길 것(ECM: 지금 Condition과 v1, v2 … 목록 — 2026-12-03 사용자 요청). 없으면 버튼만. */
  rail?: ReactNode;
  children: ReactNode;
}) {
  const [collapsed, toggleCollapsed] = useDrawerCollapsed();
  if (collapsed) {
    return (
      <Box component="nav" aria-label={label} sx={{ width: 44, flex: '0 0 44px', boxSizing: 'border-box', borderRight: `1px solid ${T.ln}`, background: T.sf, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <Box sx={{ flex: '0 0 auto', height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: `1px solid ${T.ln}` }}>
          <ToggleButton collapsed onClick={toggleCollapsed} />
        </Box>
        {rail && <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '8px 0 12px' }}>{rail}</Box>}
      </Box>
    );
  }
  return (
    <Box
      component="nav"
      aria-label={label}
      sx={{
        width, flex: `0 0 ${width}px`, boxSizing: 'border-box', borderRight: `1px solid ${T.ln}`, background: T.sf,
        display: 'flex', flexDirection: 'column', minHeight: 0,
      }}
    >
      <Box sx={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', gap: '8px', height: 40, boxSizing: 'border-box', pl: '15px', pr: '8px', borderBottom: `1px solid ${T.ln}` }}>
        <Box sx={{ flex: 1, minWidth: 0, fontSize: 12, fontWeight: 700, lineHeight: '20px', letterSpacing: '0.4px', color: T.thTx, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {title}
        </Box>
        <ToggleButton onClick={toggleCollapsed} />
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pb: '4px' }}>{children}</Box>
    </Box>
  );
}

/**
 * 메뉴 한 줄(링크). 최상위는 36px · 12px/700, `sub`(묶음 안)는 32px · 12px/400(선택되면 700).
 * 선택(`on`)은 바탕 + 왼쪽 3px 막대 + 글자색 셋을 함께 쓴다. `lead`는 이름 앞(펼침 화살표 · 상태 점 · 아이콘), `tail`은 오른쪽 끝(개수 · chip)이다.
 */
export function NavItem({
  to, on, sub, inset, lead, tail, onClick, children,
}: {
  to: string; on: boolean; sub?: boolean;
  /** sub 줄의 왼쪽 여백(px) — 기본(34)보다 더 들이거나 덜 들여야 할 때. */
  inset?: number;
  lead?: ReactNode;
  tail?: ReactNode; onClick?: () => void; children: ReactNode;
}) {
  return (
    <Box
      component={Link}
      to={to}
      onClick={onClick}
      aria-current={on ? 'page' : undefined}
      sx={{
        position: 'relative', display: 'flex', alignItems: 'center', gap: '8px', boxSizing: 'border-box', textDecoration: 'none',
        minHeight: sub ? 32 : 36, padding: sub ? `6px 12px 6px ${inset ?? 34}px` : '8px 12px 8px 15px',
        fontSize: 12, lineHeight: '20px', letterSpacing: sub ? 0 : '0.4px', fontWeight: on ? 700 : sub ? 400 : 700,
        color: on ? T.selTx : T.tx2, background: on ? T.prSoft : 'transparent', transition: 'background-color .15s',
        '&::before': on ? { content: '""', position: 'absolute', top: 0, bottom: 0, left: 0, width: '3px', background: T.pr } : {},
        '&:hover': { background: on ? T.prSoft : T.rowHover },
        '&:focus-visible': { outline: `2px solid ${T.pr}`, outlineOffset: '-2px' },
      }}
    >
      {lead}
      <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {children}
      </Box>
      {tail}
    </Box>
  );
}

/** ▾/▸ — onClick이 있으면 그 자리에서만 접고 펼친다(메뉴 이동은 하지 않는다). HVS 화면의 접이식 부분도 쓴다. */
export function Chevron({ open, onClick, label }: { open: boolean; onClick?: () => void; label?: string }) {
  return (
    <Box
      component="span"
      role={onClick ? 'button' : undefined}
      aria-label={label}
      aria-expanded={onClick ? open : undefined}
      onClick={onClick ? (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); onClick(); } : undefined}
      sx={{
        width: 14, flex: '0 0 14px', display: 'inline-grid', placeItems: 'center', color: T.dm, fontSize: 10,
        transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform .15s',
        cursor: onClick ? 'pointer' : 'inherit',
      }}
    >
      ▾
    </Box>
  );
}

/** 펼침 화살표가 없는 줄도 이름이 같은 세로줄에 서도록 그 자리만 비워 둔다. */
export function ChevronSpace() {
  return <Box component="span" sx={{ width: 14, flex: '0 0 14px' }} />;
}

function ToggleButton({ collapsed, onClick }: { collapsed?: boolean; onClick: () => void }) {
  const label = collapsed ? 'Expand menu' : 'Collapse menu';
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <Tooltip title={label} placement="top">
      <Box
        component="button"
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-expanded={!collapsed}
        sx={{
          flex: '0 0 auto', width: 28, height: 28, p: 0, borderRadius: '4px', border: 'none', background: 'transparent', color: T.tx2,
          display: 'grid', placeItems: 'center', cursor: 'pointer', transition: 'background-color .15s',
          '&:hover': { background: T.sf3, color: T.thTx },
          '&:focus-visible': { outline: `2px solid ${T.pr}`, outlineOffset: '-2px' },
        }}
      >
        <Icon sx={{ fontSize: 18 }} aria-hidden />
      </Box>
    </Tooltip>
  );
}

/**
 * 묶음 제목 줄 — 회색 바탕(#F3F6F8) · 36px · 12px/700 · 위아래 1px 선(UI_Design left-panel §5). 일반 줄과 한눈에 구분된다.
 * `action`은 제목 줄 오른쪽에 붙는 작은 버튼(Workflows의 `+` 등), `count`는 오른쪽의 개수 알약이다.
 * `first` — 메뉴 맨 위 묶음이라 머리줄 바로 아래에 붙는다(머리줄 아래 선이 있어 위 선·여백을 뺀다).
 */
export function Section({ children, action, count, first }: { children: ReactNode; action?: ReactNode; count?: number; first?: boolean }) {
  return (
    <Box
      sx={{
        display: 'flex', alignItems: 'center', gap: '8px', minHeight: 36, boxSizing: 'border-box', px: '12px', py: '4px',
        background: T.sf3, borderTop: first ? 'none' : `1px solid ${T.ln}`, borderBottom: `1px solid ${T.ln}`, mt: first ? 0 : '8px',
        fontSize: 12, fontWeight: 700, lineHeight: '20px', color: T.thTx,
      }}
    >
      <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{children}</Box>
      {count !== undefined && <CountPill>{count}</CountPill>}
      {action}
    </Box>
  );
}

/** 개수 알약 — 최소 폭 18px · 좌우 6px · 11px · #EDF2F4 바탕(DNA `--surface-count`). */
export function CountPill({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ minWidth: 18, boxSizing: 'border-box', px: '6px', borderRadius: 9999, background: T.sf4, color: T.tx2, fontSize: 11, fontWeight: 400, lineHeight: '18px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
      {children}
    </Box>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <Box sx={{ fontSize: 12, lineHeight: '18px', color: T.dm, padding: '6px 15px' }}>{children}</Box>;
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ fontFamily: FONT_MONO, fontSize: 9, padding: '1px 5px', borderRadius: '5px', background: T.sf3, color: T.dm }}>
      {children}
    </Box>
  );
}

/** 주의가 필요한 개수(처리할 요청 등) — 강조색 알약. 그냥 세는 개수는 `CountPill`을 쓴다. */
export function CountBadge({ n }: { n: number }) {
  return (
    <Box component="span" sx={{ minWidth: 18, boxSizing: 'border-box', px: '6px', borderRadius: 9999, background: T.pr, color: T.prTx, fontSize: 11, fontWeight: 600, textAlign: 'center', lineHeight: '18px' }}>
      {n}
    </Box>
  );
}

/** 상태 점 — 10×10(DNA). 줄 앞(그 항목의 상태 색). */
export function StatusDot({ color }: { color: string }) {
  return <Box component="span" sx={{ width: 10, height: 10, borderRadius: '50%', background: color, flex: '0 0 10px' }} />;
}

/** 접은 띠의 한 줄(ECM Condition) — 짧은 이름 위에 상태 점. 지금 연 것은 선택 모양(바탕 + 막대 + 글자색). 전체 이름은 tooltip. */
export function RailItem({ to, on, dot, label, title }: { to: string; on: boolean; dot: string; label: ReactNode; title: string }) {
  return (
    <Tooltip title={title} placement="right">
      <Box
        component={Link}
        to={to}
        aria-current={on ? 'page' : undefined}
        aria-label={title}
        sx={{
          position: 'relative', width: 40, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', padding: '5px 0 4px', borderRadius: '4px', textDecoration: 'none',
          fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, color: on ? T.selTx : T.tx2, background: on ? T.prSoft : 'transparent', transition: 'background-color .15s',
          '&::before': on ? { content: '""', position: 'absolute', top: 0, bottom: 0, left: 0, width: '3px', borderRadius: '4px 0 0 4px', background: T.pr } : {},
          '&:hover': { background: on ? T.prSoft : T.rowHover },
          '&:focus-visible': { outline: `2px solid ${T.pr}`, outlineOffset: '-2px' },
        }}
      >
        {label}
        <StatusDot color={dot} />
      </Box>
    </Tooltip>
  );
}
