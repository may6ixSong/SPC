/**
 * Step3 DBS output pin 분할 계산 — LibertyGenScript `step3_settings/pin_field_defs.py`
 * (`match_digit_wildcard` · `compute_serial_layout_for_related` · Parallel Number of Col)를 옮겼다.
 * 화면 미리보기(그림·표)용이다. 최종 판정은 backend Validate(CLI)가 같은 규칙으로 다시 한다.
 */
import type { PortPin, SerialLayout } from '@/api/liberty/types';

export function stripRange(name: string): string {
  return name.replace(/\[[^\]]*\]$/, '');
}

function splitPatternAndRange(text: string): string {
  return stripRange((text ?? '').trim()).trim();
}

/** `*`가 숫자만 매치하는 와일드카드(정확히 하나) — 숫자 오름차순 */
export function matchDigitWildcard(patternText: string, candidates: string[]): string[] {
  const pattern = splitPatternAndRange(patternText);
  if ((pattern.match(/\*/g) ?? []).length !== 1) return [];
  const [prefix, suffix] = pattern.split('*');
  const hits: [number, string][] = [];
  for (const full of candidates) {
    const base = stripRange(full);
    if (!base.startsWith(prefix) || !base.endsWith(suffix)) continue;
    const mid = base.slice(prefix.length, base.length - suffix.length);
    if (/^\d+$/.test(mid)) hits.push([parseInt(mid, 10), full]);
  }
  return hits.sort((a, b) => a[0] - b[0]).map((h) => h[1]);
}

/** fnmatch 스타일(`*`, `?`) — DBS output pin / Power down control signal 와일드카드 */
export function globMatch(pattern: string, name: string): boolean {
  const p = splitPatternAndRange(pattern);
  if (!p) return false;
  const re = new RegExp(`^${p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`);
  return re.test(name) || re.test(stripRange(name));
}

export interface Cluster {
  index: number;
  area: 'Left' | 'Center' | 'Right';
  cols: number;
  lsb: number;
  msb: number;
  label: string;
  related: string | null;
}

export interface SerialComputed {
  clusters: Cluster[];
  centerCount: number | null;
  remainder: number;
  fieldErrors: Partial<Record<'left' | 'center' | 'right', string>>;
  errors: string[];
  relatedMode: 'wildcard' | 'bus' | null;
  relatedNames: string[];
}

const toInt = (s: string) => (/^\s*-?\d+\s*$/.test(s ?? '') ? parseInt(s, 10) : null);

function computeLayout(base: string, bits: number, lsb0: number, layout: SerialLayout, matched: string[] | null): SerialComputed {
  const r: SerialComputed = { clusters: [], centerCount: null, remainder: 0, fieldErrors: {}, errors: [], relatedMode: null, relatedNames: [] };
  const left = toInt(layout.left);
  const center = toInt(layout.center);
  const right = toInt(layout.right);
  if (left === null || left < 0) r.fieldErrors.left = 'Left must be a whole number (0 or more).';
  if (right === null || right < 0) r.fieldErrors.right = 'Right must be a whole number (0 or more).';
  if (center === null || center <= 0) r.fieldErrors.center = 'Center must be a positive whole number.';
  if (Object.keys(r.fieldErrors).length) { r.errors = Object.values(r.fieldErrors) as string[]; return r; }
  const L = left as number; const C = center as number; const R = right as number;
  const rest = bits - L - R;
  if (rest < 0) {
    const msg = `Left + Right (${L + R} bit) exceed this pin's ${bits} bits.`;
    r.fieldErrors.left = msg; r.fieldErrors.right = msg; r.errors = [msg];
    return r;
  }
  const count = Math.floor(rest / C);
  r.centerCount = count;
  r.remainder = rest % C;
  const sizes: [Cluster['area'], number][] = [
    ...(L > 0 ? [['Left', L] as [Cluster['area'], number]] : []),
    ...Array.from({ length: count }, () => ['Center', C] as [Cluster['area'], number]),
    ...(R > 0 ? [['Right', R] as [Cluster['area'], number]] : []),
  ];
  let lsb = lsb0;
  sizes.forEach(([area, cols], i) => {
    r.clusters.push({ index: i + 1, area, cols, lsb, msb: lsb + cols - 1, label: `${base}[${lsb + cols - 1}:${lsb}]`, related: null });
    lsb += cols;
  });
  if (r.remainder) {
    const msg = `Center area ${rest} bit (= ${bits} - ${L} - ${R}) is not divisible by ${C} (remainder ${r.remainder}).`;
    r.fieldErrors.center = msg; r.errors.push(msg);
  }
  if (!r.clusters.length) r.errors.push('No cluster - enter Left / Center / Right sizes.');
  if (matched) {
    const ordered = layout.first === 'last' ? [...matched].reverse() : matched;
    r.clusters.forEach((c, i) => { c.related = ordered[i] ?? null; });
    if (!matched.length) r.errors.push('The Related Pin wildcard matched no PORT pins.');
    else if (r.clusters.length && matched.length !== r.clusters.length) {
      r.errors.push(`${r.clusters.length} cluster(s) but ${matched.length} Related Pin(s) matched - they must be the same count.`);
    }
  }
  return r;
}

/** Serial Cluster "More than 1" — Related Pin 입력(와일드카드 / bus 이름) 해석까지 한 번에 */
export function computeSerial(pin: { name: string; bits: number; lsb: number }, layout: SerialLayout, portPins: PortPin[]): SerialComputed {
  const base = stripRange(pin.name);
  const pattern = splitPatternAndRange(layout.related_wildcard);
  if (!pattern) return computeLayout(base, pin.bits, pin.lsb, layout, null);
  if (pattern.includes('*')) {
    const names = matchDigitWildcard(pattern, portPins.map((p) => p.name));
    return { ...computeLayout(base, pin.bits, pin.lsb, layout, names), relatedMode: 'wildcard', relatedNames: names };
  }
  // bus 슬라이스
  const sizing = { ...computeLayout(base, pin.bits, pin.lsb, layout, null), relatedMode: 'bus' as const };
  const bus = portPins.find((p) => stripRange(p.name) === pattern);
  let err: string | null = null;
  if (!bus) err = `'${pattern}' is not a PORT pin in the Port List (use a bus name such as 'CSEL', or a wildcard with '*').`;
  else if (bus.bits <= 1) err = `'${bus.name}' has only 1 bit - it cannot be sliced per cluster.`;
  const n = sizing.clusters.length;
  if (!err && n && !sizing.errors.length && bus) {
    if (bus.bits % n) err = `Related Pin bus '${pattern}' has ${bus.bits} bits, which is not divisible by ${n} clusters (remainder ${bus.bits % n}).`;
    else {
      const per = bus.bits / n;
      const names = Array.from({ length: n }, (_, i) => {
        const l = bus.lsb + i * per;
        return per > 1 ? `${pattern}[${l + per - 1}:${l}]` : `${pattern}[${l}]`;
      });
      return { ...computeLayout(base, pin.bits, pin.lsb, layout, names), relatedMode: 'bus', relatedNames: names };
    }
  }
  if (err) sizing.errors.push(err);
  return sizing;
}

/** Parallel — Related Pin Bits / Number of Col = cluster 개수, DBS pin Bits / cluster 개수 = cluster당 Bit Depth */
export function computeParallel(pin: { bits: number; relatedBits: number | null }, numColText: string): { text: string; error: boolean } {
  if (pin.bits <= 1) return { text: '1-bit pin - not split.', error: false };
  if (pin.relatedBits === null) return { text: 'Related Pin bits unknown.', error: true };
  const col = toInt(numColText);
  if (col === null || col <= 0) return { text: 'Enter a positive whole number.', error: true };
  if (pin.relatedBits % col) return { text: `Related Pin ${pin.relatedBits} bits is not divisible by ${col}.`, error: true };
  const clusters = pin.relatedBits / col;
  if (pin.bits % clusters) return { text: `${clusters} cluster(s), but this pin's ${pin.bits} bits is not divisible by ${clusters}.`, error: true };
  return { text: `${clusters} cluster(s) × ${pin.bits / clusters} bit each`, error: false };
}
