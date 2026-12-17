import { create } from 'zustand';
import type {
  Constants, DbsCheckResult, LibertyConfig, LibertySetting, PinSettings, PortPin, SavedConfigSummary, Step1Result, VoltageCondition,
} from '@/api/liberty/types';

/**
 * Liberty Generator 화면 상태 — Step 1~4가 함께 쓴다.
 * Step 이동 규칙(PyQt 앱과 같음): 어느 Step이든 Back으로 돌아오면 그 Step은 다시 Validate해야 하고,
 * Next/Generate는 그 Step의 Validate를 통과해야 열린다.
 */
export const newId = () => Math.random().toString(36).slice(2, 10);

const DEFAULT_PT = [{ name: '0p80', voltage: '0.8' }, { name: '2p20', voltage: '2.2' }, { name: '1p80', voltage: '1.8' }];
const cond = (name: string): VoltageCondition => ({ id: newId(), name, values: { type1: '0.8', type2: '2.2', type3: '1.8' } });

export const newEntry = (): LibertySetting => ({
  id: newId(), corner: '', beol_inform: '', voltage: '', temperature: '', condition: '', pdk_file: '', dbs_file: '',
});

const DEFAULT_CONSTANTS: Constants = {
  class: 'analog', process_prefix: 'sec', output_prefix: '', dff_cell_name: '', primitive_cell_name: '', use_worst_case_pdk: '1', worst_case_pdk: '',
};
const DEFAULT_PINS: PinSettings = {
  dbs_output_pin: '', power_down_function: '', timing_sense: 'non_unate', timing_type: 'combinational',
  dbs_transfer_type: 'serial', dbs_serial_cluster_mode: 'single', dbs_num_col: {}, dbs_serial_layout: {},
  virtual_power: '', enable_signal: '', vp_switch_function: '', vp_pg_function: '',
  power_down_signal: '', rise_power: '30000000.0000', fall_power: '0.0', when: '1',
};

export function defaultConfig(): LibertyConfig {
  return {
    paths: { pdk_folder: '', port_list_file: '', dbs_folder: '', sweep_data_folder: '' },
    common: { area: '', width: '', height: '', static_current: '', cell_name: '', mc_timing_state: '', hda_timing_state: '', out_timing_state: '' },
    voltage_map: { power_types: DEFAULT_PT, conditions: ['BST', 'WST', 'TIV'].map(cond) },
    liberty_settings: [newEntry()],
    constants: DEFAULT_CONSTANTS,
    pins: DEFAULT_PINS,
    output_path: '',
  };
}

/** 저장본(또는 Import한 파일)을 현재 모양에 맞춘다 — 빠진 칸은 기본값. */
export function mergeConfig(raw: Partial<LibertyConfig> | null | undefined): LibertyConfig {
  const d = defaultConfig();
  if (!raw) return d;
  return {
    paths: { ...d.paths, ...raw.paths },
    common: { ...d.common, ...raw.common },
    voltage_map: raw.voltage_map?.power_types?.length ? raw.voltage_map : d.voltage_map,
    liberty_settings: raw.liberty_settings?.length ? raw.liberty_settings : d.liberty_settings,
    constants: { ...d.constants, ...raw.constants },
    pins: { ...d.pins, ...raw.pins },
    output_path: raw.output_path ?? '',
    source: raw.source,
  };
}

export type StepNo = 1 | 2 | 3 | 4;

/** 저장 여부 비교용 — 화면 전용 필드(source)는 빼고 비교한다. */
export function snapshotOf(cfg: LibertyConfig) {
  const { source: _s, ...rest } = cfg;
  return JSON.stringify(rest);
}

/** 브라우저 임시 저장(새로고침해도 입력이 남도록) — 서버 저장과 별개, 사용자·과제별. */
const draftKey = (user: string, project: string) => `siren-hpc.liberty.draft.${user}.${project}`;
export function readDraft(user: string, project: string): { config: LibertyConfig; loadedConfig: SavedConfigSummary | null; savedSnapshot: string | null } | null {
  try { const raw = localStorage.getItem(draftKey(user, project)); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
export function writeDraft(user: string, project: string, d: { config: LibertyConfig; loadedConfig: SavedConfigSummary | null; savedSnapshot: string | null }) {
  try { localStorage.setItem(draftKey(user, project), JSON.stringify(d)); } catch { /* 용량 초과 등은 무시 */ }
}

interface State {
  projectId: string | null;
  loaded: boolean;
  config: LibertyConfig;
  step: StepNo;
  /** Step마다 Validate 통과 여부 — Back으로 돌아오면 지운다. */
  validated: Record<1 | 2 | 3, boolean>;
  step1: Step1Result | null;
  ports: PortPin[];
  dbsCheck: DbsCheckResult | null;
  /** 지금 화면에 불러온 저장 config(HPC DB). 새로 시작했거나 파일에서 Import했으면 null */
  loadedConfig: SavedConfigSummary | null;
  /** 마지막으로 저장/불러온 시점의 설정(JSON) — 지금 설정과 다르면 "저장 안 된 변경" */
  savedSnapshot: string | null;
  /** 지금 생성 중/끝난 job id(Step4) */
  generateJobId: string | null;
  convertJobId: string | null;

  load: (projectId: string, cfg: LibertyConfig, loaded?: SavedConfigSummary | null) => void;
  /** 불러오기/Import로 설정을 통째로 바꾼다 — 검증은 처음부터 다시(Step1로) */
  replaceConfig: (cfg: LibertyConfig, loaded: SavedConfigSummary | null) => void;
  /** 저장(덮어쓰기·새로 저장) 성공 */
  markSaved: (loaded: SavedConfigSummary) => void;
  setStep: (s: StepNo) => void;
  patch: (fn: (c: LibertyConfig) => LibertyConfig) => void;
  setValidated: (s: 1 | 2 | 3, ok: boolean) => void;
  setStep1: (r: Step1Result | null) => void;
  setPorts: (p: PortPin[]) => void;
  setDbsCheck: (r: DbsCheckResult | null) => void;
  setJobs: (j: { generateJobId?: string | null; convertJobId?: string | null }) => void;
}

export const useLiberty = create<State>((set) => ({
  projectId: null,
  loaded: false,
  config: defaultConfig(),
  step: 1,
  validated: { 1: false, 2: false, 3: false },
  step1: null,
  ports: [],
  dbsCheck: null,
  generateJobId: null,
  convertJobId: null,
  loadedConfig: null,
  savedSnapshot: null,

  load: (projectId, config, loaded = null) => set({
    projectId, config, loaded: true, step: 1, validated: { 1: false, 2: false, 3: false }, step1: null, dbsCheck: null, generateJobId: null, convertJobId: null,
    loadedConfig: loaded, savedSnapshot: loaded ? snapshotOf(config) : null,
  }),
  replaceConfig: (config, loaded) => set({
    config, step: 1, validated: { 1: false, 2: false, 3: false }, step1: null, dbsCheck: null, generateJobId: null, convertJobId: null,
    loadedConfig: loaded, savedSnapshot: loaded ? snapshotOf(config) : null,
  }),
  markSaved: (loaded) => set((s) => ({ loadedConfig: loaded, savedSnapshot: snapshotOf(s.config) })),
  setStep: (step) => set((s) => {
    // 앞 Step으로 돌아가면 그 Step은 다시 Validate(PyQt showEvent 규칙)
    if (step < s.step && step <= 3) return { step, validated: { ...s.validated, [step]: false }, ...(step === 3 ? { dbsCheck: null } : {}) };
    return { step };
  }),
  patch: (fn) => set((s) => ({ config: fn(s.config) })),
  setValidated: (k, ok) => set((s) => ({ validated: { ...s.validated, [k]: ok } })),
  setStep1: (step1) => set({ step1 }),
  setPorts: (ports) => set({ ports }),
  setDbsCheck: (dbsCheck) => set({ dbsCheck }),
  setJobs: (j) => set((s) => ({ generateJobId: j.generateJobId !== undefined ? j.generateJobId : s.generateJobId, convertJobId: j.convertJobId !== undefined ? j.convertJobId : s.convertJobId })),
}));

/** 지금 화면 설정이 마지막 저장/불러오기와 다른가(불러온 config가 없으면 항상 true). */
export function useIsDirty() {
  return useLiberty((s) => s.savedSnapshot === null || s.savedSnapshot !== snapshotOf(s.config));
}
