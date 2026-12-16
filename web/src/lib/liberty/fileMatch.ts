/**
 * Step2 PDK/DBS 자동 추천 — LibertyGenScript `step2_udc/udc_field_defs.py`의 파일명 규칙을 그대로 옮겼다.
 * 화면이 입력하는 즉시 추천을 다시 그려야 해서 backend 왕복 없이 브라우저에서 계산한다(파일 목록만 backend가 준다).
 * 규칙을 고치면 CLI의 같은 함수도 함께 고친다.
 */

export const CORNER_OPTIONS = ['ffg', 'ffpg', 'fsg', 'sfg', 'ssg', 'sspg', 'tt'];
export const CORNER_CUSTOM = '__custom__';
export const CORNER_CUSTOM_LABEL = 'Custom input';
export const CORNER_CUSTOM_PATTERN = /^[A-Za-z0-9-]+$/;
export const BEOL_NA = 'N/A';
export const BEOL_OPTIONS = ['nominal', 'sigcmin', 'sigrcmin', 'sigrcmax', 'sigcmax', BEOL_NA];
export const TIMING_STATE_OPTIONS = ['rising', 'falling'];

export const MATCH_EXACT = 0;
export const MATCH_BEOL_DIFFERS = 1;

const CHUNK = /^(.*?)_?(?:(min|max)_?)?0p(\d+)v_?([mn]?\d+)c?(_.*)?$/i;

interface Chunk { prefix: string; suffix: string; minmax: string; voltage: string; temperature: number }

/** '0p7500' 과 '0p75'를 같은 값으로 — 문자열 정규화(뒤쪽 0 제거)로 Decimal 비교를 대신한다. */
function normDigits(d: string): string {
  return d.replace(/0+$/, '') || '0';
}

/** 사용자가 입력한 voltage → '0.' 뒤 자리(정규화). 1 이상이거나 숫자가 아니면 null(파일명 토큰은 0p…). */
export function voltageDigits(text: string): string | null {
  const v = text.trim();
  if (!/^\d*\.?\d+$/.test(v)) return null;
  const n = Number(v);
  if (!(n >= 0 && n < 1)) return null;
  const frac = v.includes('.') ? v.split('.')[1] : '';
  return normDigits(frac);
}

export function parseTemperatureInput(text: string): number | null {
  const v = text.trim();
  if (!/^-?\d+(\.0+)?$/.test(v)) return null;
  return parseInt(v, 10);
}

function parseChunk(stem: string): Chunk | null {
  const m = CHUNK.exec(stem);
  if (!m) return null;
  const t = m[4];
  return {
    prefix: m[1],
    suffix: (m[5] ?? '').slice(1),
    minmax: (m[2] ?? '').toLowerCase(),
    voltage: normDigits(m[3]),
    temperature: /^[mn]/i.test(t) ? -parseInt(t.slice(1), 10) : parseInt(t, 10),
  };
}

export function isPdkFilename(name: string): boolean {
  const dot = name.lastIndexOf('.');
  return dot >= 0 && name.slice(dot).toLowerCase().startsWith('.lib');
}

function pdkStem(name: string): string | null {
  const dot = name.lastIndexOf('.');
  if (dot < 0 || !name.slice(dot).toLowerCase().startsWith('.lib')) return null;
  return name.slice(0, dot);
}

function findCorner(text: string, corner: string): number {
  const s = text.toLowerCase();
  const target = corner.toLowerCase();
  let start = s.lastIndexOf(target);
  while (start >= 0) {
    const end = start + target.length;
    if ((start === 0 || s[start - 1] === '_') && (end === s.length || s[end] === '_')) return end;
    if (start === 0) break;
    start = s.lastIndexOf(target, start - 1);
  }
  return -1;
}

export interface EntryCond { corner: string; beol_inform: string; voltage: string; temperature: string }

function valuesMatch(c: Chunk, e: EntryCond): boolean {
  const v = voltageDigits(e.voltage);
  const t = parseTemperatureInput(e.temperature);
  return v !== null && t !== null && c.voltage === v && c.temperature === t;
}

export function matchPdk(name: string, e: EntryCond): number | null {
  const stem = pdkStem(name);
  const c = stem ? parseChunk(stem) : null;
  if (!c || !e.corner.trim() || !valuesMatch(c, e)) return null;
  const end = findCorner(c.prefix, e.corner.trim());
  if (end < 0) return null;
  if (e.beol_inform === BEOL_NA) return MATCH_EXACT;
  const beolInFile = c.prefix.slice(end).replace(/^_+|_+$/g, '').toLowerCase();
  return e.beol_inform && beolInFile === e.beol_inform.toLowerCase() ? MATCH_EXACT : MATCH_BEOL_DIFFERS;
}

export function matchDbs(name: string, e: EntryCond): number | null {
  if (!name.toLowerCase().endsWith('.mt0')) return null;
  const c = parseChunk(name.slice(0, -4));
  if (!c || !e.corner.trim() || !valuesMatch(c, e)) return null;
  const text = `${c.prefix}_${c.suffix}`;
  const end = findCorner(text, e.corner.trim());
  if (end < 0) return null;
  if (e.beol_inform === BEOL_NA) return MATCH_EXACT;
  const rest = text.slice(end).toLowerCase().split('_');
  return e.beol_inform && rest.includes(e.beol_inform.toLowerCase()) ? MATCH_EXACT : MATCH_BEOL_DIFFERS;
}

export interface Ranked { name: string; rank: number }

function rank(files: string[], e: EntryCond, fn: (n: string, e: EntryCond) => number | null): Ranked[] {
  const out: Ranked[] = [];
  for (const name of files) {
    const r = fn(name, e);
    if (r !== null) out.push({ name, rank: r });
  }
  return out.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
}

export const recommendPdk = (files: string[], e: EntryCond) => rank(files, e, matchPdk);
export const recommendDbs = (files: string[], e: EntryCond) => rank(files, e, matchDbs);

/** PDK를 고르면 엮어 줄 DBS — 후보가 하나(또는 EXACT가 하나)일 때만. */
export function autoSelectDbs(files: string[], e: EntryCond): string {
  const m = recommendDbs(files, e);
  if (m.length === 1) return m[0].name;
  const exact = m.filter((x) => x.rank === MATCH_EXACT);
  return exact.length === 1 ? exact[0].name : '';
}

export function formatVoltageToken(v: string, digits = 4): string {
  const n = Number(v);
  if (v.trim() === '' || Number.isNaN(n)) return '';
  return `0p${String(Math.round(n * 10 ** digits)).padStart(digits, '0')}v`;
}

export function compactVoltageToken(v: string): string {
  const t = formatVoltageToken(v);
  if (!t) return '';
  return `0p${t.slice(2, -1).replace(/0+$/, '') || '0'}v`;
}

export function formatTemperatureToken(t: string): string {
  const n = parseTemperatureInput(t);
  if (n === null) return '';
  return n < 0 ? `m${-n}c` : `${n}c`;
}

/** 접힌 카드 요약 — `{corner}_{beol}_{0p####v}_{temp}` (beol N/A면 뺀다) */
export function collapsedSummary(e: EntryCond): string {
  const parts = [e.corner, e.beol_inform === BEOL_NA ? '' : e.beol_inform, formatVoltageToken(e.voltage), formatTemperatureToken(e.temperature)];
  return parts.filter(Boolean).join('_');
}

/** 카드 아래 안내 문구 — 어떤 패턴을 찾고 있는지 */
export function lookingForText(e: EntryCond): string | null {
  const v = compactVoltageToken(e.voltage);
  const t = formatTemperatureToken(e.temperature);
  if (!e.corner || !v || !t) return null;
  return `Looking for *_${e.corner}_*_${v}_${t}* ('_', voltage digit count and trailing 'c' optional; m/n both mean minus)`;
}
