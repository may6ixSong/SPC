import { KeyboardEvent, ReactNode, RefObject } from 'react';
import { Box } from '@mui/material';
import SearchIcon from '@mui/icons-material/SearchRounded';
import { FONT_MONO, T } from '@/theme/tokens';

/**
 * 입력칸 기본 모양 — UI_Design GUIDE 영역 5 "입력창 기본(`INPUT_CLASS`)".
 * 높이 28px · 1px #DADFE4 · 모서리 4px · 흰 바탕 · 12px #384047 · 포커스 테두리 #3D4A7A(글로우 없음) · placeholder #90969D.
 */
export const INPUT_SX = {
  width: '100%', height: 28, boxSizing: 'border-box', px: '8px', border: `1px solid ${T.ln2}`, borderRadius: '4px',
  background: T.sf, color: T.tx, fontFamily: 'inherit', fontSize: 12, outline: 'none', userSelect: 'text',
  '&::placeholder': { color: T.dm2 },
  '&:focus': { borderColor: T.nv },
} as const;

/** 폼 라벨 — 12px/700 · 자간 0.8px · #384047. */
export const LABEL_SX = { display: 'block', fontSize: 12, fontWeight: 700, lineHeight: '16px', letterSpacing: '0.8px', color: T.tx } as const;

/** 라벨 + 입력 한 묶음. 라벨과 입력 사이는 4px이다(묶음 사이 간격은 부모가 정한다). */
export function FormField({ label, htmlFor, children, sx }: { label: string; htmlFor?: string; children: ReactNode; sx?: object }) {
  return (
    <Box sx={sx}>
      <Box component="label" htmlFor={htmlFor} sx={{ ...LABEL_SX, mb: '4px' }}>{label}</Box>
      {children}
    </Box>
  );
}

/**
 * 한 줄 입력(글자 · 날짜). 오류면 테두리가 #B42318이다.
 * `search`면 검색창이다 — 입력 **안쪽 왼쪽**에 돋보기(12px · #565E66)가 반드시 들어간다(GUIDE 영역 5 MUST 8 / R6).
 */
export function FormInput({
  value, onChange, placeholder, error, type = 'text', id, ariaLabel, autoFocus, search, inputRef, onKeyDown,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: boolean;
  type?: 'text' | 'date';
  id?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
  search?: boolean;
  /** 열린 직후 포커스를 줄 칸을 `DialogFrame`의 `initialFocusRef`에 알릴 때 쓴다. */
  inputRef?: RefObject<HTMLInputElement>;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}) {
  const input = (
    <Box
      component="input"
      ref={inputRef}
      type={type}
      id={id}
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      autoFocus={autoFocus}
      onKeyDown={onKeyDown}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
      sx={{ ...INPUT_SX, ...(search ? { pl: '28px' } : {}), ...(error ? { borderColor: T.danger, '&:focus': { borderColor: T.danger } } : {}) }}
    />
  );
  if (!search) return input;
  return (
    <Box sx={{ position: 'relative', width: '100%' }}>
      <Box
        component="span"
        aria-hidden
        sx={{ position: 'absolute', left: '8px', top: 0, bottom: 0, display: 'flex', alignItems: 'center', color: T.tx2, pointerEvents: 'none' }}
      >
        <SearchIcon sx={{ fontSize: 14 }} />
      </Box>
      {input}
    </Box>
  );
}

/** 여러 줄 입력 — 입력과 같은 테두리·글자이고 높이만 `rows`가 정한다(세로로만 늘릴 수 있다). `mono`는 코드(HTML 등)를 적는 칸용이다. */
export function FormTextArea({
  value, onChange, placeholder, rows = 3, id, ariaLabel, mono,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  id?: string;
  ariaLabel?: string;
  mono?: boolean;
}) {
  return (
    <Box
      component="textarea"
      id={id}
      rows={rows}
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)}
      sx={{
        ...INPUT_SX, height: 'auto', py: '5px', lineHeight: '16px', resize: 'vertical', display: 'block',
        ...(mono ? { fontFamily: FONT_MONO, fontSize: 11 } : {}),
      }}
    />
  );
}

/** 선택 입력(네이티브 select) — 입력과 같은 28px 규격이다. `disabled`면 흐려지고(불투명도 40%) 못 고른다; 항목마다 `disabled`도 줄 수 있다. */
export function FormSelect({
  value, onChange, options, id, ariaLabel, disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; disabled?: boolean }[];
  id?: string;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  return (
    <Box
      component="select"
      id={id}
      value={value}
      aria-label={ariaLabel}
      disabled={disabled}
      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)}
      sx={{ ...INPUT_SX, cursor: disabled ? 'not-allowed' : 'pointer', ...(disabled ? { opacity: 0.4 } : {}) }}
    >
      {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
    </Box>
  );
}

/** 입력 아래 오류 문구 — 11px #B42318. */
export function FieldError({ children }: { children: ReactNode }) {
  return <Box sx={{ fontSize: 11, lineHeight: '14px', color: T.danger, mt: '4px' }}>{children}</Box>;
}
