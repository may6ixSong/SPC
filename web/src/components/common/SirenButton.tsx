import { ButtonHTMLAttributes, forwardRef, ReactNode } from 'react';
import { Box } from '@mui/material';
import { T } from '@/theme/tokens';

type Variant = 'default' | 'on' | 'primary' | 'ghost';

/**
 * framer-motion이 같은 이름의 prop을 다른 시그니처로 쓰기 때문에(React는 DOM 이벤트,
 * motion은 애니메이션 콜백) 그 넷은 제외한다 — 이 버튼에서는 어차피 쓰지 않는다.
 */
type NativeButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onAnimationStart' | 'onAnimationEnd' | 'onAnimationIteration' | 'onDragStart' | 'onDrag' | 'onDragEnd'
>;

interface Props extends NativeButtonProps {
  variant?: Variant;
  children?: ReactNode;
  sx?: object;
}

/**
 * 앱 전체가 쓰는 버튼.
 *
 * ★ 눌림 피드백을 여기서 한 번에 준다(설계서 06장 §1.4) — 짧고 탄력 있는 spring으로
 *   살짝 줄어든다. 버튼마다 따로 붙이면 세기가 제각각이 된다.
 */
export const SirenButton = forwardRef<HTMLButtonElement, Props>(function SirenButton(
  { variant = 'default', children, sx, ...rest },
  ref,
) {
  // 2026-12-07(UI_Design): 28px · 12px · 모서리 4px · 그림자 없음 · 눌림 크기 변화 없음(hover 바탕 전환만). 변형은 이전과 같은 이름이다:
  // default = 툴바 버튼(흰 바탕 + 1px #DADFE4), on = 선택된 모양, primary = 주색, ghost = 테두리 없는 보조.
  const base = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    height: 28,
    boxSizing: 'border-box',
    padding: '0 10px',
    fontSize: 12,
    fontWeight: 400,
    lineHeight: 1,
    borderRadius: '4px',
    transition: 'background-color .15s',
    fontFamily: 'inherit',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    '&:disabled': { opacity: 0.4, cursor: 'not-allowed' },
    '&:focus-visible': { outline: `2px solid ${T.pr}`, outlineOffset: '2px' },
  } as const;

  const styles: Record<Variant, object> = {
    default: {
      background: T.sf,
      border: `1px solid ${T.ln2}`,
      color: T.tx,
      '&:hover:not(:disabled)': { background: T.sf3 },
    },
    on: {
      background: T.prSoft,
      border: `1px solid ${T.prLine}`,
      color: T.selTx,
      '&:hover:not(:disabled)': { background: T.prSoft },
    },
    primary: {
      background: T.pr,
      color: T.prTx,
      border: '1px solid transparent',
      fontWeight: 600,
      '&:hover:not(:disabled)': { background: T.prHover },
    },
    ghost: {
      background: 'transparent',
      border: '1px solid transparent',
      color: T.tx2,
      '&:hover:not(:disabled)': { background: T.sf3 },
    },
  };

  return (
    <Box component="button" ref={ref} type="button" sx={{ ...base, ...styles[variant], ...sx }} {...rest}>
      {children}
    </Box>
  );
});

/** 작은 알약 — tone: default(회색) · s/v(주색 옅은 바탕). 11px · 완전 둥근 모서리. */
export function Chip({
  tone = 'default',
  children,
  onClick,
  sx,
}: {
  tone?: 'default' | 's' | 'v';
  children: ReactNode;
  onClick?: () => void;
  sx?: object;
}) {
  const tones = {
    default: { background: T.sf4, color: T.tx2 },
    s: { background: T.prSoft, color: T.selTx },
    v: { background: T.prSoft, color: T.selTx },
  }[tone];
  return (
    <Box
      component={onClick ? 'button' : 'span'}
      onClick={onClick}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        fontSize: 11,
        fontWeight: 600,
        lineHeight: '16px',
        padding: '0 8px',
        borderRadius: 9999,
        border: 'none',
        fontFamily: 'inherit',
        cursor: onClick ? 'pointer' : 'default',
        ...tones,
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

/** 작은 표시 알약(Edit · OA · 서비스 종류 등) — 11px/600 · 완전 둥근 모서리. 색은 호출하는 쪽이 토큰으로 넘긴다. */
export function Badge({
  color, bg, borderColor, children, sx,
}: {
  color: string; bg: string; borderColor: string; children: ReactNode; sx?: object;
}) {
  return (
    <Box
      component="span"
      sx={{
        fontSize: 11,
        fontWeight: 600,
        lineHeight: '16px',
        padding: '0 7px',
        borderRadius: 9999,
        border: '1px solid',
        color,
        background: bg,
        borderColor,
        whiteSpace: 'nowrap',
        display: 'inline-block',
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
