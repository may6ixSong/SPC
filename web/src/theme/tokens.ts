/**
 * 디자인 토큰. 모든 값이 CSS 커스텀 프로퍼티 참조라, `data-theme` 속성 하나만 바꾸면
 * 앱 전체가 다시 테마링된다 — 컴포넌트는 지금 어느 모드인지 알 필요가 없다.
 *
 * 실제 light/dark 값은 `web/index.html`에 있다. 거기 있어야 하는 이유는 렌더 차단
 * 인라인 스크립트가 첫 페인트 전에 모드를 적용해야 하기 때문이고, 두 곳에 나눠 두면
 * 반드시 어긋나므로 이 파일은 참조만 들고 있는다.
 */
export const T = {
  /* ── 표면 ── 뒤에서 앞으로. 경계선 대신 이 단차로 깊이를 만든다 */
  bg: 'var(--s-bg)',
  sf: 'var(--s-sf)',
  sf2: 'var(--s-sf2)',
  sf3: 'var(--s-sf3)',
  sf4: 'var(--s-sf4)',

  /* ── 경계선 ── 대부분의 자리에는 ln(머리카락 굵기)만 쓴다 */
  ln: 'var(--s-ln)',
  ln2: 'var(--s-ln2)',
  ln3: 'var(--s-ln3)',

  /* ── 글자 ── */
  tx: 'var(--s-tx)',
  tx2: 'var(--s-tx2)',
  dm: 'var(--s-dm)',
  dm2: 'var(--s-dm2)',

  /** 테마와 무관하게 항상 어두운 표면 — 툴팁·토스트처럼 떠 있는 칩용. */
  inv: 'var(--s-inv)',
  invTx: 'var(--s-inv-tx)',

  /* ── 강조(인디고). 색으로 의미를 나르는 자리는 tier/상태 토큰에만 허용한다 ── */
  pr: 'var(--s-pr)',
  prHover: 'var(--s-pr-hover)',
  prSoft: 'var(--s-pr-soft)',
  prLine: 'var(--s-pr-line)',
  prTx: 'var(--s-pr-tx)',

  /** 캔버스 선택/flow 하이라이트 전용 — 인디고(pr)와 색환에서 멀리 둔 청록. */
  select: 'var(--s-select)',
  selectRing: 'var(--s-select-ring)',

  /** node.intent === 'received' 전용 — "밖에서 받는 것" 표시. */
  recv: 'var(--s-recv)',
  recvSoft: 'var(--s-recv-soft)',

  /* ── 상태 ── */
  ok: 'var(--s-ok)',
  okSoft: 'var(--s-ok-soft)',
  okLine: 'var(--s-ok-line)',
  warn: 'var(--s-warn)',
  warnSoft: 'var(--s-warn-soft)',
  warnLine: 'var(--s-warn-line)',
  danger: 'var(--s-danger)',
  dangerSoft: 'var(--s-danger-soft)',
  dangerLine: 'var(--s-danger-line)',
  info: 'var(--s-info)',
  /** 진행·대기 알약(StatusPill `prog`) — 단색 채움 + 어두운 글자. */
  prog: 'var(--s-prog)',
  progTx: 'var(--s-prog-tx)',
  /** 상태 알약 확장 톤 — `StatusPill`의 cyan · purple · pink · orange · navy · block(2026-12-08). */
  stCyan: 'var(--s-st-cyan)',
  stCyanTx: 'var(--s-st-cyan-tx)',
  stPurple: 'var(--s-st-purple)',
  stPurpleTx: 'var(--s-st-purple-tx)',
  stPink: 'var(--s-st-pink)',
  stPinkTx: 'var(--s-st-pink-tx)',
  stOrange: 'var(--s-st-orange)',
  stOrangeTx: 'var(--s-st-orange-tx)',
  stNavy: 'var(--s-st-navy)',
  stNavyTx: 'var(--s-st-navy-tx)',
  stBlock: 'var(--s-st-block)',
  stBlockTx: 'var(--s-st-block-tx)',
  infoSoft: 'var(--s-info-soft)',
  infoLine: 'var(--s-info-line)',

  /** release 표에서 "이전 대비 바뀐 행" 단일 하이라이트(신규/변경을 색으로 나누지 않는다). */
  changed: 'var(--s-changed)',
  changedLine: 'var(--s-changed-line)',

  /* ── 캔버스 ── */
  canvasBg: 'var(--s-canvas-bg)',
  canvasGrid: 'var(--s-canvas-grid)',
  canvasEditBg: 'var(--s-canvas-edit-bg)',
  canvasEditGrid: 'var(--s-canvas-edit-grid)',
  canvasEditLine: 'var(--s-canvas-edit-line)',
  /** Windows 스티키 노트 색상 6종(사용자 요청) — lib/memoColors.ts가 이 토큰들을 memo의
   * color 값에 따라 골라 쓴다. */
  memoYellow: 'var(--s-memo-yellow)',
  memoYellowLine: 'var(--s-memo-yellow-line)',
  memoBlue: 'var(--s-memo-blue)',
  memoBlueLine: 'var(--s-memo-blue-line)',
  memoGreen: 'var(--s-memo-green)',
  memoGreenLine: 'var(--s-memo-green-line)',
  memoPink: 'var(--s-memo-pink)',
  memoPinkLine: 'var(--s-memo-pink-line)',
  memoGray: 'var(--s-memo-gray)',
  memoGrayLine: 'var(--s-memo-gray-line)',
  memoPurple: 'var(--s-memo-purple)',
  memoPurpleLine: 'var(--s-memo-purple-line)',

  /* ── 그림자 ── */
  shXs: 'var(--s-sh-xs)',
  shSm: 'var(--s-sh-sm)',
  shMd: 'var(--s-sh-md)',
  shLg: 'var(--s-sh-lg)',
  shXl: 'var(--s-sh-xl)',
  backdrop: 'var(--s-backdrop)',
  ring: 'var(--s-ring)',

  /* ── 앱 셸 푸터 · app bar 드롭다운 행 (UI_Design SDP_WEB DNA) ── */
  ftBg: 'var(--s-ft-bg)',
  ftLn: 'var(--s-ft-ln)',
  ftTx: 'var(--s-ft-tx)',
  mnHover: 'var(--s-mn-hover)',
  mnSel: 'var(--s-mn-sel)',
  mnTx: 'var(--s-mn-tx)',

  /* ── 표 · 세그먼트 (UI_Design SDP_WEB DNA 영역 3·5) ── */
  rowHover: 'var(--s-row-hover)',
  thTx: 'var(--s-th-tx)',
  fltBg: 'var(--s-flt-bg)',
  fltBgHover: 'var(--s-flt-bg-hover)',
  fltTx: 'var(--s-flt-tx)',
  fltXHover: 'var(--s-flt-x-hover)',
  nv: 'var(--s-nv)',
  nvTx: 'var(--s-nv-tx)',

  /** 선택된 목록 줄 글자 · 상태 알약 ok 톤 글자 · 토글 스위치 꺼짐 테두리 · 테마와 무관한 흰색 (DNA 영역 3·4·5). */
  selTx: 'var(--s-sel-tx)',
  okTx: 'var(--s-ok-tx)',
  swOff: 'var(--s-sw-off)',
  white: 'var(--s-white)',
} as const;

/**
 * Tier 색 — A→C 신뢰도 내림차순이 색에서 읽혀야 한다.
 * 배지·캔버스 노드·release 표가 전부 이 한 곳을 참조한다.
 */
export const TIER_COLOR: Record<'A' | 'B' | 'C', { fg: string; bg: string }> = {
  A: { fg: 'var(--s-tier-a)', bg: 'var(--s-tier-a-soft)' },
  B: { fg: 'var(--s-tier-b)', bg: 'var(--s-tier-b-soft)' },
  C: { fg: 'var(--s-tier-c)', bg: 'var(--s-tier-c-soft)' },
};

/** 라운드 — 12(md)가 기본이다. 카드·다이얼로그는 한 단계 크게 간다. */
export const R = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

/** 간격 — 4의 배수. sx에 숫자를 직접 쓰지 않고 이걸 참조한다. */
export const SP = {
  '0.5': 2,
  1: 4,
  1.5: 6,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

/**
 * 앱 셸의 최소 크기(px). 브라우저 창이 이보다 작아지면 화면을 줄이지 않고 스크롤한다(반응형 없음).
 * 값은 UI_Design의 SDP_WEB DNA(`UI-DNA.md` §5.1 "셸 수치": 최소 폭 1700 · 최소 높이 768)를 따른다.
 * 쓰는 곳은 `AppShell` 한 곳이고, 스크롤은 theme.ts의 `#root`가 맡는다.
 */
export const APP_MIN = { width: 1700, height: 768 } as const;

/** 본문 글꼴 — UI_Design GUIDE 영역 7: 시스템 체인 그대로(글꼴 파일을 싣지 않는다). */
export const FONT_SANS =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans KR', sans-serif";
/** 코드·ID 글꼴 — DNA 영역 7(Tailwind 기본 mono 체인). */
export const FONT_MONO =
  "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace";
export const FONT_DISPLAY = "'Syne',sans-serif";
/** app bar 로고 글자 — SDP_WEB 헤더와 같은 체인. 파일은 싣지 않는다(SDP도 설치된 글꼴을 쓴다). 없으면 sans-serif로 보인다. */
export const FONT_LOGO = "'Samsung Sharp Sans', sans-serif";

/**
 * 숫자가 자리를 지켜야 읽기 편한 곳(버전·날짜·카운트)에 붙인다.
 * 값이 갱신될 때 옆 글자가 밀리지 않는다.
 */
export const TNUM = { fontVariantNumeric: 'tabular-nums' } as const;

/** 포커스 링 — 키보드 사용자를 위해 모든 인터랙티브 요소가 같은 모양을 쓴다. */
export const FOCUS_RING = {
  outline: 'none',
  boxShadow: `0 0 0 3px ${T.ring}`,
} as const;
