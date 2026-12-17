import type { DbsCheckResult, LibertyConfig, SerialLayout } from '@/api/liberty/types';
import { mergeConfig } from '@/store/libertyStore';

/**
 * PyQt Liberty Generator(`LibertyGenScript/src/config_transfer.py`)의 Export/Import Config 형식.
 *
 *   { "format": "liberty_generator_config", "version": 1,
 *     "user_config":    { pdk_folder, port_list_file, dbs_folder, sweep_data_folder },
 *     "udc_settings":   { common: {...}, liberty_settings: [...] },
 *     "step3_settings": { scalars: {...}, voltage_map: {...}, pins: {...}, output_path } }
 *
 * **이 형식이 정본이다** — 파일 Export/Import, HPC DB에 저장하는 config, liberty-gen CLI 입력이 전부 이 모양이다.
 * 화면 안에서만 다루기 쉬운 모양(LibertyConfig)으로 바꿔 쓰고, 나갈 때 다시 이 모양으로 바꾼다.
 *   - 화면이 모르는 키(예: dbs_related_pins · dbs_serial_sets · dbs_serial_num_col · 앞으로 PyQt에 추가될 키)는
 *     `LibertyConfig.source`에 원본을 들고 있다가 나갈 때 그대로 되돌려 쓴다 → PyQt ↔ web 왕복에서 값이 사라지지 않는다.
 *   - PyQt Import처럼 세 section 중 **있는 것만** 덮어쓴다. 하나도 없으면 잘못된 파일로 본다.
 */

export const PYQT_FORMAT = 'liberty_generator_config';
export const PYQT_VERSION = 1;

type Dict = Record<string, unknown>;

export interface PyqtConfigPayload {
  format: typeof PYQT_FORMAT;
  version: number;
  user_config: Dict;
  udc_settings: { common: Dict; liberty_settings: Dict[] } & Dict;
  step3_settings: { scalars: Dict; voltage_map: Dict; pins: Dict; output_path: string } & Dict;
  /** PyQt가 나중에 더한 최상위 키도 그대로 보존한다 */
  [key: string]: unknown;
}

const isObj = (v: unknown): v is Dict => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, d = '') => (v === undefined || v === null ? d : String(v));
const strMap = (v: unknown): Record<string, string> => (isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, str(x)])) : {});

/** 화면 키 ↔ PyQt `step3_settings.pins` 키 (값이 문자열인 것들) */
const PIN_KEYS: [keyof LibertyConfig['pins'], string][] = [
  ['virtual_power', 'virtual_power'],
  ['enable_signal', 'enable_signal'],
  ['vp_switch_function', 'virtual_power_switch_function'],
  ['vp_pg_function', 'virtual_power_pg_function'],
  ['power_down_signal', 'power_down_signal'],
  ['rise_power', 'power_down_rise_power'],
  ['fall_power', 'power_down_fall_power'],
  ['when', 'power_down_when'],
  ['dbs_output_pin', 'dbs_output_signal'],
  ['power_down_function', 'dbs_power_down_function'],
  ['timing_sense', 'dbs_timing_sense'],
  ['timing_type', 'dbs_timing_type'],
];

/* ─────────────────────────────── 화면 → PyQt ─────────────────────────────── */

export function toPyqtPayload(cfg: LibertyConfig, dbsCheck?: DbsCheckResult | null): PyqtConfigPayload {
  const src = cfg.source ?? {};
  const s3src = isObj(src.step3_settings) ? src.step3_settings : {};
  const pinsSrc = isObj(s3src.pins) ? s3src.pins : {};

  const pins: Dict = { ...pinsSrc };
  PIN_KEYS.forEach(([web, py]) => { pins[py] = cfg.pins[web]; });
  pins.dbs_data_transfer_type = cfg.pins.dbs_transfer_type;
  pins.dbs_serial_cluster_mode = cfg.pins.dbs_serial_cluster_mode;
  pins.dbs_output_bit_split = { ...cfg.pins.dbs_num_col };
  pins.dbs_serial_layout = Object.fromEntries(Object.entries(cfg.pins.dbs_serial_layout).map(([pin, l]) => [pin, { left: l.left, center: l.center, right: l.right, first: l.first }]));
  pins.dbs_serial_related_pattern = Object.fromEntries(Object.entries(cfg.pins.dbs_serial_layout).map(([pin, l]) => [pin, l.related_wildcard]));
  // Related Pin은 "Check DBS Output Pins" 때 Port List 값으로 고정된다(PyQt와 같다).
  pins.dbs_related_pins = dbsCheck ? Object.fromEntries(dbsCheck.pins.map((p) => [p.name, p.relatedPin])) : (isObj(pinsSrc.dbs_related_pins) ? pinsSrc.dbs_related_pins : {});
  for (const k of ['dbs_serial_sets'] as const) if (!isObj(pins[k])) pins[k] = {};
  if (pins.dbs_serial_num_col === undefined) pins.dbs_serial_num_col = '';

  const pt = cfg.voltage_map.power_types;
  const vmSrc = isObj(s3src.voltage_map) ? s3src.voltage_map : {};
  const voltage_map: Dict = {
    ...vmSrc,
    power_type_count: pt.length,
    conditions: cfg.voltage_map.conditions.map((c) => ({ id: c.id, name: c.name, values: { ...c.values } })),
    names: Object.fromEntries(pt.map((p, i) => [`power_type${i + 1}_name`, p.name])),
    digital_voltages: Object.fromEntries(pt.map((p, i) => [`power_type${i + 1}_digital_voltage`, p.voltage])),
  };
  delete voltage_map.values; // 아주 예전 BST/WST/TIV 고정 형식 — 위 conditions로 이미 옮겼다

  const udcSrc = isObj(src.udc_settings) ? src.udc_settings : {};
  return {
    format: PYQT_FORMAT,
    version: PYQT_VERSION,
    user_config: { ...(isObj(src.user_config) ? src.user_config : {}), ...cfg.paths },
    udc_settings: {
      ...udcSrc,
      common: { ...(isObj(udcSrc.common) ? udcSrc.common : {}), ...cfg.common },
      liberty_settings: cfg.liberty_settings.map((e) => ({ ...e })),
    },
    step3_settings: {
      ...s3src,
      scalars: { ...(isObj(s3src.scalars) ? s3src.scalars : {}), ...cfg.constants },
      voltage_map,
      pins,
      output_path: cfg.output_path,
    },
  };
}

/* ─────────────────────────────── PyQt → 화면 ─────────────────────────────── */

export class ConfigFormatError extends Error {}

/**
 * PyQt Export 파일(또는 DB에 저장된 config)을 화면 모양으로 바꾼다.
 * `base`는 지금 화면 값 — 파일에 없는 section은 base 그대로 둔다(PyQt import_config와 같은 규칙).
 */
export function fromPyqtPayload(payload: unknown, base: LibertyConfig): LibertyConfig {
  if (!isObj(payload)) throw new ConfigFormatError('잘못된 config 파일입니다 — 최상위가 JSON 객체가 아닙니다.');
  const uc = payload.user_config;
  const udc = payload.udc_settings;
  const s3 = payload.step3_settings;
  if (!isObj(uc) && !isObj(udc) && !isObj(s3)) {
    throw new ConfigFormatError('잘못된 config 파일입니다 — user_config · udc_settings · step3_settings 중 아무 것도 없습니다.');
  }
  const next: LibertyConfig = structuredClone(base);
  const source: Dict = { ...(base.source ?? {}) };

  if (isObj(uc)) {
    source.user_config = uc;
    next.paths = { ...next.paths, ...strMap(uc) } as LibertyConfig['paths'];
  }

  if (isObj(udc)) {
    source.udc_settings = udc;
    if (isObj(udc.common)) next.common = { ...next.common, ...strMap(udc.common) } as LibertyConfig['common'];
    if (Array.isArray(udc.liberty_settings)) {
      next.liberty_settings = udc.liberty_settings.filter(isObj).map((e) => ({
        id: str(e.id) || Math.random().toString(36).slice(2, 10),
        corner: str(e.corner), beol_inform: str(e.beol_inform), voltage: str(e.voltage), temperature: str(e.temperature),
        condition: str(e.condition), pdk_file: str(e.pdk_file), dbs_file: str(e.dbs_file),
      }));
    }
  }

  if (isObj(s3)) {
    source.step3_settings = s3;
    if (isObj(s3.scalars)) next.constants = { ...next.constants, ...strMap(s3.scalars) } as LibertyConfig['constants'];
    if (isObj(s3.voltage_map)) next.voltage_map = voltageMapFromPyqt(s3.voltage_map, next.voltage_map);
    if (isObj(s3.pins)) next.pins = pinsFromPyqt(s3.pins, next.pins);
    if (s3.output_path !== undefined) next.output_path = str(s3.output_path);
  }

  next.source = source;
  return mergeConfig(next);
}

function voltageMapFromPyqt(vm: Dict, cur: LibertyConfig['voltage_map']): LibertyConfig['voltage_map'] {
  const count = Math.max(1, Number.parseInt(str(vm.power_type_count, String(cur.power_types.length)), 10) || cur.power_types.length);
  const names = isObj(vm.names) ? vm.names : {};
  const dv = isObj(vm.digital_voltages) ? vm.digital_voltages : {};
  const seed = ['0.8', '2.2', '1.8'];
  const power_types = Array.from({ length: count }, (_, i) => ({
    name: str(names[`power_type${i + 1}_name`]),
    // digital_voltages가 없는 예전 config는 PyQt처럼 Type1~3을 0.8/2.2/1.8로 seed한다
    voltage: str(dv[`power_type${i + 1}_digital_voltage`], isObj(vm.digital_voltages) ? '' : (seed[i] ?? '')),
  }));
  let conditions = Array.isArray(vm.conditions)
    ? vm.conditions.filter(isObj).map((c) => ({ id: str(c.id) || Math.random().toString(36).slice(2, 10), name: str(c.name), values: strMap(c.values) }))
    : [];
  // 아주 예전 형식: values: { bst_type1: ..., tiv_type3: ... }
  if (!conditions.length && isObj(vm.values)) {
    const legacy = vm.values;
    conditions = ['BST', 'WST', 'TIV'].map((g) => ({
      id: Math.random().toString(36).slice(2, 10),
      name: g,
      values: Object.fromEntries([1, 2, 3].map((i) => [`type${i}`, str(legacy[`${g.toLowerCase()}_type${i}`])]).filter(([, v]) => v)),
    }));
  }
  return { power_types, conditions: conditions.length ? conditions : cur.conditions };
}

function pinsFromPyqt(p: Dict, cur: LibertyConfig['pins']): LibertyConfig['pins'] {
  const next = { ...cur };
  PIN_KEYS.forEach(([web, py]) => { if (p[py] !== undefined) (next[web] as string) = str(p[py]); });
  if (p.dbs_data_transfer_type === 'parallel' || p.dbs_data_transfer_type === 'serial') next.dbs_transfer_type = p.dbs_data_transfer_type;
  if (p.dbs_serial_cluster_mode === 'single' || p.dbs_serial_cluster_mode === 'multi') next.dbs_serial_cluster_mode = p.dbs_serial_cluster_mode;
  if (isObj(p.dbs_output_bit_split)) next.dbs_num_col = strMap(p.dbs_output_bit_split);
  const layout = isObj(p.dbs_serial_layout) ? p.dbs_serial_layout : {};
  const pattern = isObj(p.dbs_serial_related_pattern) ? p.dbs_serial_related_pattern : {};
  const pinNames = new Set([...Object.keys(layout), ...Object.keys(pattern)]);
  if (pinNames.size) {
    next.dbs_serial_layout = Object.fromEntries([...pinNames].map((pin): [string, SerialLayout] => {
      const l = isObj(layout[pin]) ? (layout[pin] as Dict) : {};
      return [pin, { related_wildcard: str(pattern[pin]), left: str(l.left), center: str(l.center), right: str(l.right), first: l.first === 'first' ? 'first' : 'last' }];
    }));
  }
  return next;
}

/* ─────────────────────────────── 파일 ─────────────────────────────── */

/** PyQt와 같은 파일 이름 기본값(`liberty_generator_config.json`) */
export const DEFAULT_EXPORT_NAME = 'liberty_generator_config.json';

export function downloadJson(payload: unknown, fileName = DEFAULT_EXPORT_NAME) {
  // PyQt처럼 indent=2, ensure_ascii=False
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
