import { create } from 'zustand';
import type {
  Constants, DbsCheckResult, LibertyConfig, LibertySetting, PinSettings, PortPin, Step1Result, VoltageCondition,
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
  dbs_transfer_type: 'serial', dbs_serial_cluster_mode: 'one', dbs_num_col: {}, dbs_serial_layout: {},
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
  };
}

export type StepNo = 1 | 2 | 3 | 4;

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
  /** 지금 생성 중/끝난 job id(Step4) */
  generateJobId: string | null;
  convertJobId: string | null;

  load: (projectId: string, cfg: LibertyConfig) => void;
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

  load: (projectId, config) => set({
    projectId, config, loaded: true, step: 1, validated: { 1: false, 2: false, 3: false }, step1: null, dbsCheck: null, generateJobId: null, convertJobId: null,
  }),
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
