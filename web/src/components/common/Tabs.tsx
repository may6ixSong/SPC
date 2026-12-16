import { ReactNode } from 'react';
import { Box } from '@mui/material';
import { T } from '@/theme/tokens';

export interface TabDef<K extends string> {
  key: K;
  label: string;
  /** 라벨 오른쪽의 작은 수치 — UI_Design은 탭 라벨에 건수를 붙이지 않는다(영역 2). 지금 쓰는 곳은 없다. */
  badge?: ReactNode;
}

/**
 * 탭 줄 — UI_Design 서브 헤더 탭과 같은 모양: 12px/700 · 자간 0.8px · 선택은 #3392D3 + 밑줄 3px · 기본 #767D84(hover #565E66).
 * 열고 닫는 전환 없이 즉시 바뀐다(2026-12-07 — 예전엔 밑줄이 미끄러져 옮겨 갔다).
 */
export function Tabs<K extends string>({
  tabs, value, onChange, sx, right,
}: {
  tabs: TabDef<K>[];
  value: K;
  onChange: (k: K) => void;
  sx?: object;
  /** 탭 줄 오른쪽 끝에 둘 것(건수 · ⓘ 안내 아이콘 등) — 탭 줄과 같은 줄에 앉아 세로 공간을 더 쓰지 않는다. 밑줄은 줄 전체로 이어진다. */
  right?: ReactNode;
}) {
  const list = (
    <Box role="tablist" sx={{ display: 'flex', gap: '2px', borderBottom: right ? 'none' : `1px solid ${T.ln}`, ...(right ? {} : sx) }}>
      {tabs.map(({ key, label }) => {
        const on = key === value;
        return (
          <Box
            key={key}
            component="button"
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(key)}
            sx={{
              display: 'flex', alignItems: 'center', gap: '6px', px: '12px', py: '6px', mb: '-1px',
              fontSize: 12, fontWeight: 700, lineHeight: '20px', letterSpacing: '0.8px', fontFamily: 'inherit',
              color: on ? T.pr : T.dm, background: 'none', border: 'none', borderBottom: `3px solid ${on ? T.pr : 'transparent'}`,
              cursor: 'pointer', transition: 'color .15s',
              '&:hover': { color: on ? T.pr : T.tx2 },
              '&:focus-visible': { outline: `2px solid ${T.pr}`, outlineOffset: '-2px' },
            }}
          >
            {label}
          </Box>
        );
      })}
    </Box>
  );
  if (!right) return list;
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '8px', borderBottom: `1px solid ${T.ln}`, ...sx }}>
      {list}
      <Box sx={{ flex: 1 }} />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px', pb: '2px', flex: '0 0 auto' }}>{right}</Box>
    </Box>
  );
}

/** 탭 본문 — 전환 없이 바로 바뀐다. */
export function TabPanel({ children }: { tabKey: string; children: ReactNode }) {
  return <>{children}</>;
}
