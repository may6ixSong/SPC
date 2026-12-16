import { createTheme, Theme } from '@mui/material/styles';
import { FONT_SANS, R, T } from './tokens';
import { ThemeMode } from './themeVars';

export { T, TIER_COLOR, R, SP, FONT_MONO, FONT_SANS, TNUM, FOCUS_RING } from './tokens';

/**
 * MUI는 `palette.*` 위에서 자체 색 연산(lighten/darken/contrast)을 돌리는데, 그게
 * `var(...)` 참조를 못 씹는다 — 리터럴 색이 필요하다. 그래서 팔레트에 들어가는 값만
 * index.html의 커스텀 프로퍼티를 모드별로 복제해 둔다. 그 외의 모든 자리는 T.*(CSS 변수)를
 * 직접 쓰므로 이런 중복이 필요 없다.
 *
 * ★ 여기 값을 바꾸면 index.html의 같은 이름 변수도 함께 바꿔야 한다.
 */
const PALETTE_HEX: Record<
  ThemeMode,
  {
    pr: string; prHover: string; prSoft: string;
    ok: string; warn: string; danger: string; info: string;
    bg: string; sf: string; tx: string; dm: string; dm2: string; ln: string;
  }
> = {
  light: {
    pr: '#3392d3', prHover: '#2b7db5', prSoft: '#f0f9ff',
    ok: '#22863a', warn: '#92400e', danger: '#b42318', info: '#3392d3',
    bg: '#ffffff', sf: '#ffffff', tx: '#384047', dm: '#767d84', dm2: '#90969d', ln: '#e4e9ed',
  },
  dark: {
    pr: '#58a6e7', prHover: '#7fb8ed', prSoft: '#1a384d',
    ok: '#3fb950', warn: '#f19f6d', danger: '#f85149', info: '#58a6e7',
    bg: '#0d1117', sf: '#0d1117', tx: '#c9d1d9', dm: '#8b949e', dm2: '#8b949e', ln: '#21262d',
  },
};

/**
 * T.*가 data-theme에 따라 뒤집히는 CSS 변수를 통해 해석되므로, 아래 styleOverrides는
 * 모드마다 달라질 필요가 없다 — `palette.mode`(와 위 PALETTE_HEX)만 바뀐다.
 */
export function buildTheme(mode: ThemeMode): Theme {
  const hex = PALETTE_HEX[mode];
  return createTheme({
    palette: {
      mode,
      // DNA의 주색 버튼은 라이트·다크 모두 흰 글자다(다크 대비는 UI_Design 확인-13의 "제안(적용 안 함)").
      primary: { main: hex.pr, dark: hex.prHover, light: hex.prSoft, contrastText: '#fff' },
      success: { main: hex.ok },
      error: { main: hex.danger },
      warning: { main: hex.warn },
      info: { main: hex.info },
      background: { default: hex.bg, paper: hex.sf },
      text: { primary: hex.tx, secondary: hex.dm, disabled: hex.dm2 },
      divider: hex.ln,
    },
    shape: { borderRadius: R.md },
    typography: {
      fontFamily: FONT_SANS,
      fontSize: 14,
      // 화면이 정보 밀도가 높아 자간을 살짝 좁힌다 — 제목일수록 더.
      h1: { fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' },
      h2: { fontSize: 22, fontWeight: 700, letterSpacing: '-0.018em' },
      h3: { fontSize: 18, fontWeight: 650, letterSpacing: '-0.014em' },
      h4: { fontSize: 15.5, fontWeight: 650, letterSpacing: '-0.01em' },
      // 본문 기본 글자는 12px(UI_Design GUIDE 영역 7). 11px는 머리글·알약·푸터 크기다.
      body1: { fontSize: 12, lineHeight: 1.5 },
      body2: { fontSize: 12, lineHeight: 1.5 },
      caption: { fontSize: 11, lineHeight: 1.45 },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0, fontSize: 12 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          'html,body,#root': { height: '100%' },
          // 창이 앱 셸의 최소 크기(APP_MIN)보다 작을 때의 스크롤은 body가 아니라 #root가 맡는다 — body는 아래처럼 계속 잘라 둔다.
          '#root': { overflow: 'auto' },
          body: {
            background: T.bg,
            color: T.tx,
            fontSize: 12,
            WebkitFontSmoothing: 'antialiased',
            MozOsxFontSmoothing: 'grayscale',
            // 캔버스 드래그 중 텍스트가 선택되면 조작감이 망가진다. 입력 요소는 아래에서 되살린다.
            userSelect: 'none',
            overflow: 'hidden',
          },
          'input,textarea,[contenteditable="true"]': { userSelect: 'text' },
          '::-webkit-scrollbar': { width: 10, height: 10 },
          '::-webkit-scrollbar-track': { background: 'transparent' },
          '::-webkit-scrollbar-thumb': {
            background: T.ln2,
            borderRadius: R.pill,
            // 트랙 안에서 살짝 떠 보이게 — 스크롤바가 화면을 가르지 않는다.
            border: '3px solid transparent',
            backgroundClip: 'content-box',
          },
          '::-webkit-scrollbar-thumb:hover': { background: T.ln3, backgroundClip: 'content-box' },
          /* 하이라이트된 flow 선의 흐르는 점선. */
          '@keyframes sirenFlowDash': { '0%': { strokeDashoffset: 18 }, to: { strokeDashoffset: 0 } },
          /* 캔버스 편집 모드 바의 은은한 맥동 — "지금 편집 중"을 계속 상기시킨다. */
          '@keyframes sirenPulse': {
            '0%,100%': { opacity: 1 },
            '50%': { opacity: 0.55 },
          },
          /* 응답해야 할 것 — 은은하게 번지는 빛(2026-12-08 사용자 요청: "반짝반짝 효과"). */
          '@keyframes sirenAttention': {
            '0%': { boxShadow: '0 0 0 0 color-mix(in srgb, var(--s-pr) 55%, transparent)' },
            '70%': { boxShadow: '0 0 0 9px color-mix(in srgb, var(--s-pr) 0%, transparent)' },
            '100%': { boxShadow: '0 0 0 0 color-mix(in srgb, var(--s-pr) 0%, transparent)' },
          },
          '@media (prefers-reduced-motion: reduce)': {
            '[data-attention]': { animation: 'none !important' },
          },
          'input,select,textarea': { fontFamily: FONT_SANS },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true, disableRipple: true },
        styleOverrides: {
          root: { borderRadius: R.sm, minHeight: 34 },
        },
      },
      MuiIconButton: { defaultProps: { disableRipple: true } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiDialog: {
        styleOverrides: {
          paper: {
            border: `1px solid ${T.ln}`,
            borderRadius: R.xl,
            boxShadow: T.shXl,
            backgroundImage: 'none',
          },
        },
      },
      MuiBackdrop: {
        styleOverrides: {
          root: { background: T.backdrop, backdropFilter: 'blur(3px)' },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          // T.inv를 쓴다(T.tx가 아니라): 툴팁은 두 테마 모두에서 "어두운 알약 + 흰 글자"로
          // 읽혀야 한다. T.tx는 다크에서 거의 흰색으로 뒤집혀 흰 글자와 겹친다.
          tooltip: {
            background: T.inv,
            color: T.invTx,
            fontSize: 11.5,
            fontWeight: 500,
            padding: '5px 10px',
            borderRadius: R.xs,
            boxShadow: T.shMd,
            // 한국어는 낱말 단위로 줄을 바꾼다(`갑니/다.`처럼 낱말 중간에서 끊기지 않게). 아주 긴 영문·경로는 그대로 꺾는다.
            wordBreak: 'keep-all',
            overflowWrap: 'break-word',
          },
          arrow: { color: T.inv },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: R.md,
            border: `1px solid ${T.ln}`,
            boxShadow: T.shLg,
            backgroundImage: 'none',
          },
        },
      },
    },
  });
}
