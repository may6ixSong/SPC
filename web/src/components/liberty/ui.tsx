import { ReactNode, useEffect, useState } from 'react';
import { Box, CircularProgress, Tooltip } from '@mui/material';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import { INPUT_SX, LABEL_SX } from '@/components/common/FormControls';
import { SirenButton } from '@/components/common/SirenButton';
import { FONT_MONO, T } from '@/theme/tokens';
import { FileBrowserDialog } from './FileBrowserDialog';

/*
 * Liberty Generator 화면 부품 — OA 규격(28px 입력 · 12px · 1px #DADFE4 · 모서리 4px)을 따른다.
 * PyQt 앱의 규칙도 옮겼다: 설명은 문단 대신 (i) 툴팁, 비어 있는 필수칸은 빨간 테두리 + "Must fill".
 */

/** (i) 설명 아이콘 — PyQt `InfoIcon` */
export function Info({ text }: { text: ReactNode }) {
  return (
    <Tooltip title={text} placement="top" arrow>
      <Box component="span" tabIndex={0} aria-label="More info" sx={{ display: 'inline-grid', placeItems: 'center', color: T.dm2, cursor: 'help', '&:hover': { color: T.pr } }}>
        <InfoOutlined sx={{ fontSize: 14 }} />
      </Box>
    </Tooltip>
  );
}

/** 흰 카드(섹션) — 제목 줄 + (i) + 오른쪽 끝 도구 */
export function Card({ title, info, right, children, sx }: { title?: ReactNode; info?: ReactNode; right?: ReactNode; children: ReactNode; sx?: object }) {
  return (
    <Box component="section" sx={{ background: T.sf, border: `1px solid ${T.ln2}`, borderRadius: '4px', ...sx }}>
      {title && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', minHeight: 40, px: '12px', borderBottom: `1px solid ${T.ln}` }}>
          <Box component="h3" sx={{ m: 0, fontSize: 13, fontWeight: 700, color: T.tx }}>{title}</Box>
          {info && <Info text={info} />}
          <Box sx={{ flex: 1 }} />
          {right}
        </Box>
      )}
      <Box sx={{ p: '12px' }}>{children}</Box>
    </Box>
  );
}

const missingSx = { borderColor: `${T.danger} !important`, background: `${T.dangerSoft} !important`, '&::placeholder': { color: T.danger, fontWeight: 600 } };

/** 한 줄 입력. `missing`이면 빨간 표시 + 칸 안 "Must fill"(값을 채우면 바로 사라진다). */
export function TextInput({
  value, onChange, placeholder, missing, error, mono, disabled, unit, id, width,
}: {
  value: string; onChange?: (v: string) => void; placeholder?: string; missing?: boolean; error?: boolean; mono?: boolean; disabled?: boolean; unit?: string; id?: string; width?: number | string;
}) {
  const showMissing = missing && !value.trim();
  const input = (
    <Box
      component="input"
      id={id}
      data-field={id}
      value={value}
      disabled={disabled}
      readOnly={!onChange}
      placeholder={showMissing ? 'Must fill' : placeholder}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange?.(e.target.value)}
      sx={{
        ...INPUT_SX, ...(mono ? { fontFamily: FONT_MONO, fontSize: 11.5 } : {}), ...(width ? { width } : {}),
        ...(disabled || !onChange ? { background: T.sf2, color: T.tx2 } : {}),
        ...(error ? { borderColor: T.danger } : {}), ...(showMissing ? missingSx : {}),
      }}
    />
  );
  if (!unit) return input;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', width: '100%' }}>
      {input}
      <Box component="span" sx={{ fontSize: 12, fontWeight: 700, color: T.tx2, flex: '0 0 auto' }}>{unit}</Box>
    </Box>
  );
}

export interface Opt { value: string; label: string; disabled?: boolean; star?: boolean; bold?: boolean; divider?: boolean }

/** 선택 입력(네이티브 select). 추천 항목은 ★ + 초록 바탕(PyQt Step2 PDK/DBS 드롭다운과 같다). */
export function SelectInput({ value, onChange, options, missing, placeholder = '— Select —', mono, id, disabled }: {
  value: string; onChange: (v: string) => void; options: Opt[]; missing?: boolean; placeholder?: string; mono?: boolean; id?: string; disabled?: boolean;
}) {
  const showMissing = missing && !value;
  const sel = options.find((o) => o.value === value);
  return (
    <Box
      component="select"
      id={id}
      data-field={id}
      value={value}
      disabled={disabled}
      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)}
      sx={{
        ...INPUT_SX, cursor: 'pointer', pr: '4px', ...(mono ? { fontFamily: FONT_MONO, fontSize: 11.5 } : {}),
        ...(sel?.star ? { background: T.okSoft, borderColor: T.okLine } : {}),
        ...(showMissing ? { ...missingSx, color: T.danger, fontWeight: 600 } : {}),
        ...(disabled ? { opacity: 0.5, cursor: 'not-allowed' } : {}),
        '& option': { color: T.tx, background: T.sf, fontWeight: 400 },
      }}
    >
      <option value="">{showMissing ? 'Must select' : placeholder}</option>
      {options.map((o, i) => (o.divider
        ? <option key={`d${i}`} disabled>──────────────</option>
        : (
          <Box component="option" key={o.value} value={o.value} disabled={o.disabled} sx={o.star ? { background: `${T.okSoft} !important`, fontWeight: o.bold ? '700 !important' : 400 } : undefined}>
            {o.star ? `★ ${o.label}` : o.label}
          </Box>
        )))}
    </Box>
  );
}

/** 라벨 칸 — 12px/700 + (i) */
export function FieldLabel({ children, info, htmlFor, strong }: { children: ReactNode; info?: ReactNode; htmlFor?: string; strong?: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px', minHeight: 28 }}>
      <Box component="label" htmlFor={htmlFor} sx={{ ...LABEL_SX, letterSpacing: strong ? '0.2px' : LABEL_SX.letterSpacing, fontSize: strong ? 13.5 : 12, fontWeight: strong ? 800 : 700, whiteSpace: 'nowrap' }}>
        {children}
      </Box>
      {info && <Info text={info} />}
    </Box>
  );
}

/** 라벨 | 입력 두 칸 격자(폼). label 칸 폭은 부모가 `labelWidth`로 정한다. */
export function FormGrid({ labelWidth = 170, children, gap = '8px 12px' }: { labelWidth?: number; children: ReactNode; gap?: string }) {
  return <Box sx={{ display: 'grid', gridTemplateColumns: `${labelWidth}px minmax(0,1fr)`, alignItems: 'center', gap }}>{children}</Box>;
}

/** 경로 입력 + Browse…(HPC 파일시스템 탐색 창) */
export function PathInput({ value, onChange, kind, exts, missing, id, title }: {
  value: string; onChange: (v: string) => void; kind: 'dir' | 'file'; exts?: string[]; missing?: boolean; id?: string; title?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Box sx={{ display: 'flex', gap: '6px', alignItems: 'center', width: '100%' }}>
      <TextInput id={id} value={value} onChange={onChange} mono missing={missing} placeholder={kind === 'dir' ? '/path/to/folder' : '/path/to/file'} />
      <SirenButton onClick={() => setOpen(true)} sx={{ flex: '0 0 auto' }}>Browse…</SirenButton>
      {open && (
        <FileBrowserDialog
          title={title ?? (kind === 'dir' ? 'Select folder' : 'Select file')}
          kind={kind}
          exts={exts}
          initialPath={value}
          onClose={() => setOpen(false)}
          onPick={(p) => { onChange(p); setOpen(false); }}
        />
      )}
    </Box>
  );
}

/** 화면 맨 아래 버튼 줄 — 왼쪽(Back · Export) / 가운데 상태 문구 / 오른쪽(Validate · Next). */
export function ActionBar({ left, right, status }: { left?: ReactNode; right?: ReactNode; status?: ReactNode }) {
  return (
    <Box sx={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', gap: '8px', minHeight: 48, px: '12px', borderTop: `1px solid ${T.ln}`, background: T.sf }}>
      {left}
      <Box sx={{ flex: 1, minWidth: 0, fontSize: 12, lineHeight: '16px', overflow: 'hidden' }}>{status}</Box>
      {right}
    </Box>
  );
}

/** 검사 결과 한 줄들 — ok 초록 / warn 주황 / error 빨강 */
export function ResultLines({ lines }: { lines: { level: 'ok' | 'warn' | 'error'; text: string }[] }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
      {lines.map((l, i) => (
        <Box key={i} sx={{ fontSize: 12, lineHeight: '18px', color: l.level === 'ok' ? T.ok : l.level === 'warn' ? T.warn : T.danger }}>
          {l.level === 'ok' ? '✓ ' : l.level === 'warn' ? '⚠ ' : '✗ '}{l.text}
        </Box>
      ))}
    </Box>
  );
}

/** Validate·Check·생성 중 화면 덮개 — 어두운 반투명 + 가운데 작은 카드(PyQt LoadingOverlay와 같은 느낌) */
export function BusyOverlay({ open, text }: { open: boolean; text: string }) {
  const [show, setShow] = useState(false);
  // 아주 짧은 요청에서 깜빡이지 않게 150ms 뒤에 보인다.
  useEffect(() => {
    if (!open) { setShow(false); return undefined; }
    const t = setTimeout(() => setShow(true), 150);
    return () => clearTimeout(t);
  }, [open]);
  if (!open || !show) return null;
  return (
    <Box sx={{ position: 'absolute', inset: 0, zIndex: 20, display: 'grid', placeItems: 'center', background: 'rgba(15,23,42,0.35)' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', px: '18px', py: '12px', background: T.sf, borderRadius: '6px', boxShadow: T.shLg, fontSize: 12, fontWeight: 600, color: T.tx }}>
        <CircularProgress size={16} thickness={5} />
        {text}
      </Box>
    </Box>
  );
}

/** 연계 입력 묶음 — 상위 pin 아래 세로선 + 들여쓰기 + 흐린 보라 안내("These are required because …") */
export function LinkedGroup({ reason, children }: { reason: string; children: ReactNode }) {
  return (
    <Box sx={{ ml: '6px', pl: '14px', borderLeft: `2px solid ${T.prLine}`, display: 'flex', flexDirection: 'column', gap: '8px', py: '2px' }}>
      <Box sx={{ fontSize: 11.5, fontWeight: 600, color: T.pr, opacity: 0.6 }}>↳ {reason}</Box>
      {children}
    </Box>
  );
}

export function SmallNote({ children, tone = 'dm' }: { children: ReactNode; tone?: 'dm' | 'ok' | 'danger' | 'warn' }) {
  const color = { dm: T.dm, ok: T.ok, danger: T.danger, warn: T.warn }[tone];
  return <Box sx={{ fontSize: 11.5, lineHeight: '16px', color }}>{children}</Box>;
}
