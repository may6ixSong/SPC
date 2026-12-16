import { ReactNode } from 'react';
import { Box } from '@mui/material';
import { T } from '@/theme/tokens';

export interface SubHeaderTab {
  id: string;
  label: string;
  /** 탭 오른쪽의 작은 알림 배지(안 읽은 것의 수 — 0이면 안 보인다). 라벨의 건수가 아니라 "여기에 볼 것이 있다"는 표시다. */
  badge?: number;
  /** 올리면 뜨는 설명(배지가 있으면 그 뜻). */
  title?: string;
}

interface Props {
  title: string;
  /** 제목 옆 건수 알약(`TitleBarCount`). 건수는 탭 라벨이 아니라 여기에 둔다. */
  count?: number;
  /** 제목(·건수) 뒤의 식별 정보(예: 프로젝트 코드·revision 알약). 화면이 무엇에 대한 것인지 알리는 짧은 값만 둔다. */
  meta?: ReactNode;
  tabs?: SubHeaderTab[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  /** 오른쪽 끝 액션(버튼 사이 6px). */
  actions?: ReactNode;
}

/**
 * 화면 맨 위 서브 헤더 — UI_Design GUIDE 영역 2 `PageTitleBar`.
 * 40px · #F3F6F8 · 아래 테두리·그림자 없음. 왼쪽 `제목 → 건수 → 밑줄 탭`, 오른쪽 끝 액션.
 * 모양은 이 컴포넌트 한 곳에서만 고친다(화면이 sx를 덮어쓰지 못하게 `sx`를 받지 않는다).
 */
export function SubHeader({ title, count, meta, tabs, activeTab, onTabChange, actions }: Props) {
  return (
    <Box sx={{ flex: '0 0 auto', background: T.sf3 }}>
      <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', height: 40, pl: '12px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px', height: '100%' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px', flex: '0 0 auto' }}>
            <Box
              component="h1"
              sx={{ m: 0, fontSize: 20, fontWeight: 700, lineHeight: '24px', letterSpacing: '0.8px', color: T.tx, whiteSpace: 'nowrap' }}
            >
              {title}
            </Box>
            {count !== undefined && <CountPill>{count}</CountPill>}
          </Box>
          {meta && <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', flex: '0 0 auto' }}>{meta}</Box>}
          {/* 식별 정보(meta)와 탭이 한 줄에 놓이면 비슷한 작은 글자로 읽히므로 가는 세로선으로 나눈다. */}
          {meta && tabs && <Box aria-hidden sx={{ flex: '0 0 auto', width: '1px', height: 18, background: T.ln3 }} />}

          {tabs && (
            <Box role="tablist" sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
              {tabs.map((tab) => {
                const on = tab.id === activeTab;
                return (
                  <Box
                    key={tab.id}
                    component="button"
                    type="button"
                    role="tab"
                    aria-selected={on}
                    title={tab.title}
                    onClick={() => onTabChange?.(tab.id)}
                    sx={{
                      px: '12px', py: '6px', border: 'none', borderBottom: `3px solid ${on ? T.pr : 'transparent'}`,
                      background: 'transparent', fontFamily: 'inherit', fontSize: 12, fontWeight: 700, lineHeight: '20px',
                      letterSpacing: '0.8px', cursor: 'pointer', color: on ? T.pr : T.dm,
                      '&:hover': { color: on ? T.pr : T.tx2 },
                      '&:focus-visible': { outline: `2px solid ${T.pr}`, outlineOffset: '-2px' },
                    }}
                  >
                    {tab.label}
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <Box
                        component="span"
                        aria-hidden
                        sx={{
                          display: 'inline-grid', placeItems: 'center', verticalAlign: 'middle', ml: '6px', minWidth: 16, height: 16, px: '4px', boxSizing: 'border-box',
                          borderRadius: 9999, background: T.pr, color: T.prTx, fontSize: 10, fontWeight: 700, lineHeight: 1, letterSpacing: 0, fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {tab.badge > 9 ? '9+' : tab.badge}
                      </Box>
                    )}
                  </Box>
                );
              })}
            </Box>
          )}
        </Box>

        {actions && (
          <Box sx={{ position: 'absolute', right: '12px', top: 0, bottom: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            {actions}
          </Box>
        )}
      </Box>
    </Box>
  );
}

/** 제목 옆 건수 알약 — 왼쪽 마진 4px · 좌우 8px · 위아래 2px · #EDF2F4 · 11px/600 · #565E66. */
function CountPill({ children }: { children: ReactNode }) {
  return (
    <Box
      component="span"
      sx={{
        ml: '4px', px: '8px', py: '2px', borderRadius: 9999, background: T.sf4, color: T.tx2,
        fontSize: 11, fontWeight: 600, lineHeight: '14px', fontVariantNumeric: 'tabular-nums',
      }}
    >
      {children}
    </Box>
  );
}
