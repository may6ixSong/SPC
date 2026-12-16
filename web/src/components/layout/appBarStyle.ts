import { T } from '@/theme/tokens';

/**
 * app bar 모양 — SDP_WEB `Header.tsx`의 값을 그대로 옮겼다(2026-11-25 사용자 결정).
 *
 * app bar는 SDP처럼 **라이트·다크 모두 같은 어두운 바**라 색을 테마 토큰이 아니라 고정값으로 둔다.
 * 반대로 app bar에서 열리는 드롭다운 판은 화면 위에 뜨는 것이라 테마 토큰을 쓴다(다크에서 같이 어두워진다).
 */
export const NAV = {
  height: 44,
  bg: '#1E212D',
  border: 'rgba(255,255,255,0.07)',
  shadow: '0px 4px 6px -1px rgba(0,0,0,0.1), 0px 2px 4px -1px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.08)',
  /** 메뉴 글자 */
  text: 'rgba(255,255,255,0.9)',
  /** 흐린 글자·아이콘(User Guide·VOC 글자, 사람 아이콘) */
  muted: 'rgba(255,255,255,0.5)',
  mutedHover: 'rgba(255,255,255,0.85)',
  icon: 'rgba(255,255,255,0.45)',
  chevron: 'rgba(255,255,255,0.4)',
  hoverBg: 'rgba(255,255,255,0.06)',
  /** 열린 메뉴·지금 보는 화면 */
  activeBg: 'rgba(108,107,255,0.14)',
  active: '#6C6BFF',
  sep: 'rgba(255,255,255,0.08)',
  badgeRed: '#E82C1F',
  simText: '#FF695F',
  simBg: 'rgba(232,44,31,0.16)',
  white: '#FFFFFF',
  /** 알림 벨(흰색 80%) · 사용자 이름(85%) · 이름 옆 ▾(35%) — DNA 영역 1 */
  bell: 'rgba(255,255,255,0.8)',
  userName: 'rgba(255,255,255,0.85)',
  userChevron: 'rgba(255,255,255,0.35)',
  /** 선택된 아이콘 버튼 · 작은 ✕ 버튼 hover 바탕(흰색 12%) */
  selectedBg: 'rgba(255,255,255,0.12)',
  /** CONFIDENTIAL 표식 바탕(흰색 3%)·글자(35%) */
  confBg: 'rgba(255,255,255,0.03)',
  confText: 'rgba(255,255,255,0.35)',
  /** 과제 선택기 안 revision 칩(어두운 바 위) */
  chipText: 'rgba(255,255,255,0.8)',
  chipBg: 'rgba(255,255,255,0.08)',
  chipBorder: 'rgba(255,255,255,0.14)',
  /** 외곽선 버튼(My Assignment) 테두리 — 보통 · hover · 지금 보는 화면 */
  outline: 'rgba(255,255,255,0.16)',
  outlineHover: 'rgba(255,255,255,0.28)',
  outlineActive: 'rgba(108,107,255,0.6)',
} as const;

/**
 * SirenMark는 `--siren-tl`(강조색)을 쓴다 — 라이트 테마의 강조색은 어두운 바 위에서 잘 안 보여서,
 * app bar 안에서는 다크 테마 값으로 고정한다(index.html의 `html[data-theme='dark']` 값).
 */
export const NAV_BRAND_VARS = { '--siren-tl': '#8f86ff', '--siren-tl2': '#1d1b3a' } as const;

/** 메뉴 버튼(Workspace · ECM ▾ · Agent) — SDP `NavButton`/`NavDropdown`. */
export function navButtonSx(active: boolean) {
  return {
    display: 'inline-flex', alignItems: 'center', gap: '4px', height: 32, px: '10px', flex: '0 0 auto',
    borderRadius: '4px', border: 'none', cursor: 'pointer', textDecoration: 'none', whiteSpace: 'nowrap',
    fontFamily: 'inherit', fontSize: 13, fontWeight: 600, lineHeight: 1,
    color: active ? NAV.active : NAV.text,
    background: active ? NAV.activeBg : 'transparent',
    transition: 'background-color .15s, color .15s',
    '&:hover': { background: active ? NAV.activeBg : NAV.hoverBg },
  } as const;
}

/**
 * 외곽선 버튼 + 아이콘(My Assignment) — 과제 메뉴(Workspace · ECM)와 구분되게 테두리를 두른다.
 * UI 대규모 개편(SDP 헤더) 전 모양을 되살렸다(2026-12-16 사용자 요청).
 */
export function navOutlineButtonSx(active: boolean) {
  return {
    display: 'inline-flex', alignItems: 'center', gap: '6px', height: 28, px: '10px', flex: '0 0 auto',
    borderRadius: '4px', cursor: 'pointer', textDecoration: 'none', whiteSpace: 'nowrap',
    fontFamily: 'inherit', fontSize: 12, fontWeight: 600, lineHeight: 1,
    border: `1px solid ${active ? NAV.outlineActive : NAV.outline}`,
    color: active ? NAV.active : NAV.text,
    background: active ? NAV.activeBg : 'transparent',
    transition: 'background-color .15s, border-color .15s, color .15s',
    '&:hover': active
      ? { background: NAV.activeBg }
      : { background: NAV.hoverBg, borderColor: NAV.outlineHover },
  } as const;
}

/**
 * 아이콘만 있는 작은 버튼(Project Overview) — SDP의 프로젝트 선택기 옆 ⚙ 버튼 자리.
 * SDP 톱니바퀴 버튼처럼 배경·테두리 없이 흰색 아이콘 + hover 때 옅은 배경이다(2026-11-25 사용자 요청). 다만 SDP 값
 * (흰색 45%)은 어두운 바에서 잘 안 보여서 아이콘은 메뉴 글자색(`NAV.text`)으로 올렸다.
 * **지금 보는 화면이어도 보라로 바꾸지 않는다** — 얇은 아이콘이 어두운 바 위 보라(`#6C6BFF`, 대비 약 3:1)에서는 묻힌다.
 * 대신 아이콘을 순백으로, 배경을 hover보다 한 단계 진하게 해 구분한다. (글자 버튼은 굵어서 보라여도 읽힌다.)
 */
export function navIconButtonSx(active: boolean) {
  return {
    width: 28, height: 28, flex: '0 0 28px', display: 'grid', placeItems: 'center', borderRadius: '4px',
    color: active ? NAV.white : NAV.text,
    background: active ? NAV.selectedBg : 'transparent',
    transition: 'background-color .15s, color .15s',
    '&:hover': { background: active ? NAV.selectedBg : NAV.hoverBg, color: NAV.white },
  } as const;
}

/** 흐린 글자 버튼(VOC · User Guide) — SDP의 utility 링크. */
export const navUtilitySx = {
  display: 'inline-flex', alignItems: 'center', height: 28, px: '8px', flex: '0 0 auto', borderRadius: '4px',
  border: 'none', background: 'transparent', cursor: 'pointer', textDecoration: 'none', whiteSpace: 'nowrap',
  fontFamily: 'inherit', fontSize: 11, fontWeight: 500, letterSpacing: '0.3px', color: NAV.muted,
  transition: 'background-color .15s, color .15s',
  '&:hover': { background: NAV.hoverBg, color: NAV.mutedHover },
} as const;

/** 덩어리 사이 세로 구분선 — SDP `VSep`. */
export const navSepSx = { width: '1px', height: 18, background: NAV.sep, mx: '6px', flex: '0 0 auto' } as const;

/** 드롭다운 판 — SDP `DropdownMenu`(모서리 6px, 위아래 4px). 테두리 대신 토큰 색 1px 링이라 다크에서도 보인다. */
export const menuPaperSx = {
  mt: '4px',
  borderRadius: '6px',
  border: 'none',
  background: T.sf,
  boxShadow: `0 0 0 1px ${T.ln}, 0px 4px 6px -1px rgba(0,0,0,0.1), 0px 2px 4px -1px rgba(0,0,0,0.06)`,
  backgroundImage: 'none',
} as const;

/**
 * app bar 드롭다운은 SDP처럼 뒤 화면을 어둡게·흐리게 하지 않는다. 앱 전역 `MuiBackdrop` 덮개(dim + blur, theme.ts)가
 * 보이지 않는 backdrop에도 걸리기 때문에, app bar의 판에서만 끈다. Menu·Popover의 `slotProps.root`로 넘긴다.
 * (Popover는 원래 backdrop에 `invisible: true`를 주는데 이 값이 그걸 통째로 대신하므로 여기서도 다시 준다.)
 */
export const menuRootSlotProps = {
  slotProps: { backdrop: { invisible: true, sx: { background: 'transparent', backdropFilter: 'none' } } },
};

/** MUI Menu의 목록 여백을 SDP 판과 같게(위아래 4px). */
export const menuListSx = { py: '4px' } as const;

/**
 * 드롭다운 한 줄 — SDP `DropdownItem`(30px · 13px · 글자 #384047). hover #EEF4FF, 선택된 줄은 #E8F0FE + 글자 #6C6BFF + 굵기 600.
 * SDP처럼 선택된 줄도 hover 중에는 hover 색이다(UI_Design GUIDE 영역 1).
 */
export function menuItemSx(active = false) {
  return {
    display: 'flex', alignItems: 'center', gap: '8px', width: '100%', minHeight: 30, height: 30,
    pl: '12px', pr: '8px', border: 'none', textAlign: 'left', cursor: 'pointer',
    fontFamily: 'inherit', fontSize: 13, lineHeight: '16px', letterSpacing: '0.3px',
    fontWeight: active ? 600 : 400,
    color: active ? NAV.active : T.mnTx,
    background: active ? T.mnSel : 'transparent',
    transition: 'background-color .12s',
    // MUI MenuItem의 selected 배경이 위 값을 덮지 못하게 한다.
    '&.Mui-selected': { background: T.mnSel },
    '&:hover, &.Mui-selected:hover': { background: T.mnHover },
    '&.Mui-focusVisible, &.Mui-selected.Mui-focusVisible': { background: T.mnHover },
  } as const;
}
