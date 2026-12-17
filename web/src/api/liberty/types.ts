/**
 * Liberty Generator — frontend ↔ SIREN HPC backend 계약(DTO).
 *
 * 구성(docs/architecture.md):
 *   web(이 저장소 web/)  ──HTTP──▶  HPC backend  ──spawn──▶  liberty-gen CLI (lib 생성 · db 변환 · validation)
 *
 * 화면이 들고 있는 설정 전체(LibertyConfig)는 PyQt 앱의 config 파일 세 개(user_config.json · udc_settings.json ·
 * step3_settings.json)를 하나로 합친 모양이다. 키 이름은 PyQt 앱의 저장 key를 그대로 따른다(Export/Import Config 호환).
 * 경로는 전부 HPC 파일시스템 경로다 — 브라우저가 아니라 backend가 읽는다.
 */

/* ───────────────────────────── 설정(저장 단위) ───────────────────────────── */

export interface InputPaths {
  pdk_folder: string;
  port_list_file: string;
  dbs_folder: string;
  /** Step1 Sweep Data export 출력 폴더(선택) */
  sweep_data_folder: string;
}

export type TimingState = 'rising' | 'falling';

export interface CommonFields {
  area: string;
  width: string;
  height: string;
  static_current: string;
  cell_name: string;
  mc_timing_state: TimingState | '';
  hda_timing_state: TimingState | '';
  out_timing_state: TimingState | '';
}

export interface PowerType {
  /** voltage name (예: 0p80) */
  name: string;
  /** voltage (digital) — Port List Volts 매칭 기준 */
  voltage: string;
}

export interface VoltageCondition {
  id: string;
  name: string;
  /** type1..typeN → 값 */
  values: Record<string, string>;
}

export interface VoltageMap {
  power_types: PowerType[];
  conditions: VoltageCondition[];
}

export interface LibertySetting {
  id: string;
  corner: string;
  beol_inform: string;
  voltage: string;
  temperature: string;
  /** VoltageCondition.name */
  condition: string;
  pdk_file: string;
  dbs_file: string;
}

export interface Constants {
  class: string;
  process_prefix: string;
  output_prefix: string;
  dff_cell_name: string;
  /** 화면 라벨 "LUT Table" — key는 PyQt 호환 때문에 primitive_cell_name */
  primitive_cell_name: string;
  use_worst_case_pdk: '1' | '0';
  worst_case_pdk: string;
}

export type DataTransferType = 'parallel' | 'serial';
/** PyQt 저장값 그대로: single = "1", multi = "More than 1" */
export type SerialClusterMode = 'single' | 'multi';

export interface SerialLayout {
  related_wildcard: string;
  left: string;
  center: string;
  right: string;
  first: 'first' | 'last';
}

export interface PinSettings {
  dbs_output_pin: string;
  power_down_function: string;
  timing_sense: string;
  timing_type: string;
  dbs_transfer_type: DataTransferType;
  dbs_serial_cluster_mode: SerialClusterMode;
  /** Parallel — pin name → Number of Col */
  dbs_num_col: Record<string, string>;
  /** Serial + More than 1 — pin name → layout */
  dbs_serial_layout: Record<string, SerialLayout>;
  virtual_power: string;
  enable_signal: string;
  vp_switch_function: string;
  vp_pg_function: string;
  power_down_signal: string;
  rise_power: string;
  fall_power: string;
  when: string;
}

export interface LibertyConfig {
  paths: InputPaths;
  common: CommonFields;
  voltage_map: VoltageMap;
  liberty_settings: LibertySetting[];
  constants: Constants;
  pins: PinSettings;
  output_path: string;
  /**
   * 마지막으로 불러온 PyQt 형식 원본(파일 Import 또는 DB config). 화면이 모르는 키를 Export·저장 때 그대로 되돌려 쓰기 위한 것
   * (lib/liberty/pyqtFormat.ts). 화면은 읽지 않는다.
   */
  source?: Record<string, unknown>;
}

/* ───────────────────────────── 스캔 · 검사 결과 ───────────────────────────── */

export type CheckLevel = 'ok' | 'warn' | 'error';

export interface CheckLine {
  level: CheckLevel;
  text: string;
}

export interface Step1StageResult {
  key: 'pdk' | 'port' | 'dbs';
  label: string;
  ok: boolean;
  summary: string;
}

export interface Step1Result {
  ok: boolean;
  stages: Step1StageResult[];
  details: CheckLine[];
  /** PDK Folder 안의 `.lib*` 파일 이름(정렬). 추천 매칭은 화면이 파일명으로 한다(lib/liberty/fileMatch.ts). */
  pdkFiles: string[];
  /** DBS Simulation Folder 안의 `.mt0` 파일 이름(정렬) */
  dbsFiles: string[];
  portCount: number;
}

export type PortKind = 'PORT' | 'PWR' | 'GND';

export interface PortPin {
  port: PortKind;
  name: string;
  bits: number;
  io: string;
  volts: number;
  relatedPin: string;
  /** bus의 LSB(이름 `[MSB:LSB]`에서). bus가 아니면 0 */
  lsb: number;
}

export interface SweepExportResult {
  files: { pdk: string; output: string; ok: boolean; error?: string }[];
}

export interface ValidateResult {
  ok: boolean;
  errors: string[];
  /** 비어 있어서 에러가 난 칸(화면이 빨간 "Must fill" 표시) — 키는 화면이 정한 field id */
  missing: string[];
  summary?: string;
}

/** 1) Check DBS Output Pins 결과 — 인식된 DBS output pin마다 */
export interface DbsPinInfo {
  name: string;
  bits: number;
  relatedPin: string;
  relatedBits: number | null;
  lsb: number;
}

export interface DbsCheckResult {
  ok: boolean;
  /** 인식된 DBS output pin(Port == PORT, 와일드카드 매치, Port List 순서) */
  pins: DbsPinInfo[];
  /** Port == PORT 전체 — Serial Cluster의 Related Pin 와일드카드/bus 미리보기를 화면에서 바로 계산하기 위함 */
  portPins: PortPin[];
  /** Port == PWR — Virtual Power 드롭다운 */
  pwrPins: string[];
  message: string;
}

/* ───────────────────────────── 실행(job) ───────────────────────────── */

export type JobStatus = 'queued' | 'running' | 'succeeded' | 'failed';

export interface GeneratedFile {
  name: string;
  path: string;
  size: number;
  ok: boolean;
  error?: string;
}

/**
 * OA로 보낸 실행 기록(action log)의 전송 상태. 기록은 **OA에 저장**되고 OA에서 본다(HPC는 저장하지 않는다).
 * backend가 Generate를 받는 순간 OA에 기록을 만들고, .lib 생성이 끝나면 · .db 변환이 끝나면 같은 기록을 갱신한다.
 */
export interface ActionLogState {
  status: 'pending' | 'sent' | 'failed';
  /** OA가 돌려준 기록 id */
  oaRunId?: string;
  error?: string;
  sentAt?: string;
}

export interface Job {
  id: string;
  kind: 'generate' | 'convert-db';
  /** 어떤 저장된 config(몇 번째 revision)로 돌렸는지 — Generate는 저장된 config로만 돈다 */
  configId: string;
  configName: string;
  configRevision: number;
  /** 실행한 사람(userId만) */
  requestedBy: string;
  actionLog: ActionLogState;
  status: JobStatus;
  /** 0..1 */
  progress: number;
  total: number;
  done: number;
  message: string;
  files: GeneratedFile[];
  log: string[];
  startedAt: string;
  finishedAt?: string;
}

/* ───────────────────────────── 저장된 config (HPC DB) ───────────────────────────── */

/**
 * HPC DB에 과제별로 저장하는 Liberty Generator 설정. 설계 결과물(.lib/.db)은 저장하지 않는다.
 * 사람은 userId만 저장한다(이름·부서 금지) — 화면은 과제 멤버 목록으로 이름을 풀어 보여 준다.
 */
export interface SavedConfigSummary {
  id: string;
  name: string;
  memo: string;
  /** 덮어쓸 때마다 1씩 오른다. 덮어쓰기 요청은 읽은 revision을 같이 보낸다(남이 먼저 고쳤으면 409 CONFIG_STALE). */
  revision: number;
  createdBy: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
  /** 이 config로 마지막 Generate한 시각·사람(없으면 null) */
  lastGeneratedAt: string | null;
  lastGeneratedBy: string | null;
  generateCount: number;
}

export interface SavedConfigDto extends SavedConfigSummary {
  /** PyQt Export와 같은 형식(lib/liberty/pyqtFormat.ts) */
  payload: Record<string, unknown>;
}

/** 서버 파일 탐색(Browse…) — HPC 파일시스템 */
export interface FsEntry {
  name: string;
  path: string;
  dir: boolean;
  size?: number;
}

export interface FsListResult {
  path: string;
  entries: FsEntry[];
  /** 항목이 너무 많아 backend가 잘랐으면 true(limit) */
  truncated: boolean;
}

export interface FileContent {
  path: string;
  lines: string[];
  truncated: boolean;
}
