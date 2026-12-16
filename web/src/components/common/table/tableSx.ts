import { T } from '@/theme/tokens';

/**
 * 데이터 표 기본 모양 — UI_Design GUIDE 영역 3. 칸 높이 32px · 12px · 칸 사이 선 #E4E9ED · 행 hover #F8FAFC · 마지막 줄·마지막 칸은 선 없음.
 * `ColumnHeader`가 sticky라 `border-collapse: separate`여야 선이 따라온다. 표를 감싸는 틀(1px #DADFE4 · 모서리 2px)은 쓰는 쪽이 만든다.
 */
export const DATA_TABLE_SX = {
  width: '100%', tableLayout: 'fixed', borderCollapse: 'separate', borderSpacing: 0, fontSize: 12, color: T.tx,
  '& td': {
    height: 32, padding: '0 6px', borderBottom: `1px solid ${T.ln}`, borderRight: `1px solid ${T.ln}`,
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  '& td:last-of-type': { borderRight: 'none' },
  '& tbody tr:last-of-type td': { borderBottom: 'none' },
  '& tbody tr:hover td': { background: T.rowHover },
} as const;

/** 머리글 칸 — OA `ColumnHeader`의 모양(28px · 11px · 자간 0.8px · #F8FAFC)만 옮겼다(정렬·필터는 초안에 없음). */
export const TH_SX = {
  position: 'sticky', top: 0, zIndex: 2, height: 28, px: '6px', textAlign: 'left', verticalAlign: 'middle',
  borderBottom: `1px solid ${T.ln2}`, borderRight: `1px solid ${T.ln2}`, background: T.sf2,
  fontSize: 11, fontWeight: 400, lineHeight: '12px', letterSpacing: '0.8px', color: T.thTx, whiteSpace: 'nowrap',
  '&:last-of-type': { borderRight: 'none' },
} as const;

/** 표를 감싸는 틀 — 1px #DADFE4 · 모서리 2px */
export const TABLE_FRAME_SX = { border: `1px solid ${T.ln2}`, borderRadius: '2px', overflow: 'auto', background: T.sf } as const;
