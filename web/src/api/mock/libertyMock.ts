/**
 * Liberty Generator 목업 backend — backend 없이 화면을 끝까지 돌려 보기 위한 것이다.
 * 데이터는 LibertyGenScript `guide/tools/make_demo_data.py`의 가상 예제(PDK 3 · DBS 3 · Port List 30행)와 같다.
 *
 * 실제 backend가 지킬 규칙을 목업도 흉내 낸다(docs/backend-guideline.md):
 *   - 모든 API는 과제 범위(`/projects/:slug/...`)이고, 멤버가 아니면 403 PROJECT_FORBIDDEN.
 *   - config는 과제별로 DB에 저장(여기서는 localStorage), 사람은 userId만 저장.
 *   - Generate는 **저장된 config(id + revision)** 로만 돈다. 시작할 때 OA에 실행 기록을 보낸다(여기서는 흉내).
 */
import type {
  DbsCheckResult, FileContent, FsEntry, FsListResult, Job, LibertyConfig, PortPin, SavedConfigDto, SavedConfigSummary, Step1Result, SweepExportResult, ValidateResult,
} from '../liberty/types';
import { ApiError, sleep } from '../client';
import { assertMember, mockMe } from './authMock';
import { globMatch, stripRange } from '@/lib/liberty/pinLayout';
import { isPdkFilename } from '@/lib/liberty/fileMatch';
import { fromPyqtPayload, toPyqtPayload } from '@/lib/liberty/pyqtFormat';
import { defaultConfig, mergeConfig } from '@/store/libertyStore';

const ROOT = '/home/sdp.op/demo_ip';

const PDK = [
  'cs14lpv_sc_d7p47t_c90l14_ffpg_nominal_min_0p8000v_m40c.lib',
  'cs14lpv_sc_d7p47t_c90l14_ssg_sigcmax_max_0p7200v_125c.lib',
  'cs14lpv_sc_d7p47t_c90l14_tt_nominal_0p7500v_25c.lib',
];
const DBS = ['ffpg_nominal_0p8000v_m40c.mt0', 'ssg_sigcmax_0p7200v_125c.mt0', 'tt_nominal_0p7500v_25c.mt0'];

const ROWS: [PortPin['port'], string, number, string, number, string][] = [
  ['PWR', 'VDD', 1, 'I', 0.8, ''], ['PWR', 'VDDH', 1, 'I', 1.8, ''], ['PWR', 'VDD_VIRT', 1, 'I', 0.8, ''], ['GND', 'VSS', 1, 'I', 0, ''],
  ['PORT', 'CLK', 1, 'I', 0.8, ''], ['PORT', 'PG_EN', 1, 'I', 0.8, ''], ['PORT', 'PD_CTRL_0', 1, 'I', 1.8, ''], ['PORT', 'PD_CTRL_1', 1, 'I', 1.8, ''],
  ...Array.from({ length: 16 }, (_, k) => ['PORT', `RD_EN_${k}[13:0]`, 14, 'I', 0.8, ''] as [PortPin['port'], string, number, string, number, string]),
  ['PORT', 'CSEL[719:0]', 720, 'I', 0.8, ''], ['PORT', 'COL_SEL[63:0]', 64, 'I', 0.8, ''],
  ['PORT', 'OUT_ADC[16479:0]', 16480, 'O', 0.8, 'CLK'], ['PORT', 'OUT_DT[255:0]', 256, 'O', 0.8, 'COL_SEL'],
  ['PORT', 'OUT_SAR[3444:0]', 3445, 'O', 0.8, 'CLK'], ['PORT', 'OUT_FLAG', 1, 'O', 0.8, 'CLK'],
];
const lsbOf = (name: string) => { const m = /\[(\d+):(\d+)\]$/.exec(name); return m ? Math.min(+m[1], +m[2]) : 0; };
const PORTS: PortPin[] = ROWS.map(([port, name, bits, io, volts, relatedPin]) => ({ port, name, bits, io, volts, relatedPin, lsb: lsbOf(name) }));

/** 가짜 HPC 파일시스템 */
const FS: Record<string, FsEntry[]> = {
  '/': [{ name: 'home', path: '/home', dir: true }],
  '/home': [{ name: 'sdp.op', path: '/home/sdp.op', dir: true }],
  '/home/sdp.op': [{ name: 'demo_ip', path: ROOT, dir: true }, { name: 'work', path: '/home/sdp.op/work', dir: true }],
  // 파일이 아주 많은 폴더 — Browse 창이 커다란 폴더에서도 버벅이지 않는지 보기 위한 것(가상 스크롤·필터)
  '/home/sdp.op/work': Array.from({ length: 4000 }, (_, i) => ({ name: `sim_${String(i).padStart(4, '0')}.mt0`, path: `/home/sdp.op/work/sim_${String(i).padStart(4, '0')}.mt0`, dir: false, size: 7_000 + i })),
  [ROOT]: [
    { name: 'DBS', path: `${ROOT}/DBS`, dir: true },
    { name: 'OUTPUT', path: `${ROOT}/OUTPUT`, dir: true },
    { name: 'PDK', path: `${ROOT}/PDK`, dir: true },
    { name: 'sweep', path: `${ROOT}/sweep`, dir: true },
    { name: 'DEMO_port_list.xlsx', path: `${ROOT}/DEMO_port_list.xlsx`, dir: false, size: 18_244 },
  ],
  [`${ROOT}/PDK`]: PDK.map((n) => ({ name: n, path: `${ROOT}/PDK/${n}`, dir: false, size: 2_431_118 })),
  [`${ROOT}/DBS`]: DBS.map((n) => ({ name: n, path: `${ROOT}/DBS/${n}`, dir: false, size: 7_312 })),
  [`${ROOT}/OUTPUT`]: [],
  [`${ROOT}/sweep`]: [],
};
const isDir = (p: string) => p.replace(/\/+$/, '') in FS || p === '/';
const isFile = (p: string) => Object.values(FS).some((l) => l.some((e) => !e.dir && e.path === p));
const norm = (p: string) => (p.trim().replace(/\/+$/, '') || '/');

/** 가이드 예제와 같은 설정 — 목업 DB의 첫 config로 넣어 둔다. */
export const DEMO_CONFIG: LibertyConfig = mergeConfig({
  paths: { pdk_folder: `${ROOT}/PDK`, port_list_file: `${ROOT}/DEMO_port_list.xlsx`, dbs_folder: `${ROOT}/DBS`, sweep_data_folder: `${ROOT}/sweep` },
  common: { area: '1520.5', width: '48.2', height: '31.55', static_current: '0.0012', cell_name: 'DEMO_ADC_TOP', mc_timing_state: 'rising', hda_timing_state: 'rising', out_timing_state: 'falling' },
  liberty_settings: [
    { id: 'a1', corner: 'ffpg', beol_inform: 'nominal', voltage: '0.8', temperature: '-40', condition: 'BST', pdk_file: PDK[0], dbs_file: DBS[0] },
    { id: 'a2', corner: 'ssg', beol_inform: 'sigcmax', voltage: '0.72', temperature: '125', condition: 'WST', pdk_file: PDK[1], dbs_file: DBS[1] },
    { id: 'a3', corner: 'tt', beol_inform: 'nominal', voltage: '0.75', temperature: '25', condition: '', pdk_file: '', dbs_file: '' },
  ],
  constants: { class: 'analog', process_prefix: 'sec', output_prefix: 'demo', dff_cell_name: 'SVN_FDPQ_2', primitive_cell_name: 'delay_template_5x5', use_worst_case_pdk: '1', worst_case_pdk: PDK[1] },
  pins: {
    ...defaultConfig().pins,
    dbs_output_pin: 'OUT_ADC*', dbs_transfer_type: 'serial', dbs_serial_cluster_mode: 'multi',
    dbs_serial_layout: { 'OUT_ADC[16479:0]': { related_wildcard: 'RD_EN_*', left: '672', center: '1056', right: '1024', first: 'first' } },
    virtual_power: 'VDD_VIRT', enable_signal: 'PG_EN', vp_switch_function: 'PG_EN', vp_pg_function: 'VDD', power_down_signal: 'PD_CTRL_*',
  },
  output_path: `${ROOT}/OUTPUT`,
});

/* ───────────────────────────── 목업 DB(config) ───────────────────────────── */

const DB_KEY = 'siren-hpc.mock.liberty-configs';
type Row = SavedConfigDto & { project: string };

function seed(): Row[] {
  const d = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  const payload = toPyqtPayload(DEMO_CONFIG);
  const parallel = toPyqtPayload(mergeConfig({ ...DEMO_CONFIG, pins: { ...DEMO_CONFIG.pins, dbs_transfer_type: 'parallel', dbs_num_col: { 'OUT_ADC[16479:0]': '1' } } }));
  const base = { lastGeneratedAt: null, lastGeneratedBy: null, generateCount: 0 };
  return [
    { ...base, project: 's5kjmbsp03-evt0', id: 'cfg_demo_serial', name: 'DEMO_ADC_TOP · Serial 16 cluster', memo: 'Left 672 / Center 1056 / Right 1024', revision: 3,
      createdBy: 'jh.park', createdAt: d(21), updatedBy: 'jh.park', updatedAt: d(2), lastGeneratedAt: d(2), lastGeneratedBy: 'jh.park', generateCount: 4, payload },
    { ...base, project: 's5kjmbsp03-evt0', id: 'cfg_demo_parallel', name: 'DEMO_ADC_TOP · Parallel', memo: 'DTBUS 비교용', revision: 1,
      createdBy: 'mk.choi', createdAt: d(9), updatedBy: 'mk.choi', updatedAt: d(9), payload: parallel },
    { ...base, project: 's5kjmbsp03-evt1', id: 'cfg_evt1', name: 'EVT1 초기 설정', memo: '', revision: 1,
      createdBy: mockMe(), createdAt: d(1), updatedBy: mockMe(), updatedAt: d(1), payload },
  ];
}
function readDb(): Row[] {
  try { const raw = localStorage.getItem(DB_KEY); if (raw) return JSON.parse(raw); } catch { /* 새로 만든다 */ }
  const rows = seed(); localStorage.setItem(DB_KEY, JSON.stringify(rows)); return rows;
}
const writeDb = (rows: Row[]) => localStorage.setItem(DB_KEY, JSON.stringify(rows));
const summary = ({ payload: _p, project: _x, ...s }: Row): SavedConfigSummary => s;
const notFound = () => new ApiError(404, { code: 'CONFIG_NOT_FOUND', message: '저장된 config를 찾을 수 없습니다. 다른 사람이 지웠을 수 있습니다.' });

const jobs = new Map<string, Job & { project: string }>();
const toCfg = (payload: Record<string, unknown>) => fromPyqtPayload(payload, defaultConfig());

export const libertyMock = {
  /* ── 파일시스템 ── */
  async browse(projectId: string, path: string, signal?: AbortSignal): Promise<FsListResult> {
    await assertMember(projectId);
    await sleep(150);
    if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
    const p = norm(path || '/home/sdp.op');
    const target = isDir(p) ? p : norm(p.slice(0, p.lastIndexOf('/')) || '/');
    if (!isDir(target)) throw new ApiError(404, { code: 'PATH_NOT_FOUND', message: `폴더가 없습니다: ${path}` });
    return { path: target, truncated: false, entries: [...(FS[target] ?? [])].sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name)) };
  },

  async readFile(projectId: string, path: string): Promise<FileContent> {
    await assertMember(projectId);
    await sleep(250);
    const name = path.split('/').pop() ?? path;
    const lib = name.replace(/\.lib$/, '');
    const lines = [
      '/*', ` * ${name}`, ' * Generated by SIREN HPC Liberty Generator (mock preview)', ` * Date : ${new Date().toISOString().slice(0, 10)}`, ' */',
      `library (${lib}) {`, '  delay_model : table_lookup ;', '  time_unit : "1ns" ;', '  voltage_unit : "1V" ;', '  current_unit : "1mA" ;',
      '  capacitive_load_unit (1,pf) ;', '  define (sec_class, cell, string) ;', '  define (sec_width, cell, float) ;', '  define (sec_height, cell, float) ;',
      '  voltage_map (VDD, 0.8) ;', '  voltage_map (VDDH, 1.8) ;', '  voltage_map (VSS, 0) ;',
      '  lu_table_template (delay_template_5x5) {', '    variable_1 : input_net_transition ;', '    variable_2 : total_output_net_capacitance ;',
      '    index_1 ("0.0012, 0.0100, 0.0500, 0.1000, 0.3000") ;', '    index_2 ("0.00042, 0.0020, 0.0080, 0.0200, 0.0500") ;', '  }',
      '  cell (DEMO_ADC_TOP) {', '    area : 1520.5 ;', '    sec_class : "analog" ;', '    sec_width : 48.2 ;', '    sec_height : 31.55 ;',
      '    pg_pin (VDD) { voltage_name : 0p80 ; pg_type : primary_power ; }', '    pg_pin (VDD_VIRT) {', '      voltage_name : 0p80 ;', '      pg_type : internal_power ;',
      '      switch_function : "PG_EN" ;', '      pg_function : "VDD" ;', '    }',
      // 큰 파일도 뷰어가 버벅이지 않는지 보려고 줄을 많이 만든다(뷰어는 보이는 줄만 그린다)
      ...Array.from({ length: 20_000 }, (_, k) => `    pin (OUT_ADC[${k * 16 + 15}:${k * 16}]) { direction : output ; related_power_pin : VDD ; }`),
      '  }', '}',
    ];
    return { path, lines, truncated: false };
  },

  /* ── 검사 ── */
  async validateStep1(projectId: string, paths: LibertyConfig['paths']): Promise<Step1Result> {
    await assertMember(projectId);
    await sleep(900);
    const details: Step1Result['details'] = [];
    const stages: Step1Result['stages'] = [];
    const pdkDir = norm(paths.pdk_folder);
    let pdkFiles: string[] = [];
    if (!paths.pdk_folder.trim()) { details.push({ level: 'error', text: 'PDK Folder가 비어 있습니다.' }); stages.push({ key: 'pdk', label: 'PDK Folder', ok: false, summary: '미입력' }); }
    else if (!isDir(pdkDir)) { details.push({ level: 'error', text: `폴더가 없습니다: ${paths.pdk_folder}` }); stages.push({ key: 'pdk', label: 'PDK Folder', ok: false, summary: '폴더 없음' }); }
    else {
      pdkFiles = (FS[pdkDir] ?? []).filter((e) => !e.dir && isPdkFilename(e.name)).map((e) => e.name);
      const ok = pdkFiles.length > 0;
      details.push({ level: ok ? 'ok' : 'error', text: ok ? `.lib 파일 ${pdkFiles.length}개 찾음` : 'PDK Folder에 .lib* 파일이 없습니다.' });
      stages.push({ key: 'pdk', label: 'PDK Folder', ok, summary: `.lib 파일 ${pdkFiles.length}개` });
    }
    const portOk = isFile(paths.port_list_file.trim()) && /\.xlsx?$/i.test(paths.port_list_file);
    if (portOk) {
      details.push({ level: 'ok', text: "시트 찾음: 'Port List' (헤더 1행)" }, { level: 'ok', text: `port ${PORTS.length}개 찾음` });
      stages.push({ key: 'port', label: 'Port List', ok: true, summary: `port ${PORTS.length}개` });
    } else {
      details.push({ level: 'error', text: paths.port_list_file.trim() ? `파일이 없거나 .xls/.xlsx가 아닙니다: ${paths.port_list_file}` : 'Port List (Excel)가 비어 있습니다.' });
      stages.push({ key: 'port', label: 'Port List', ok: false, summary: '올바르지 않음' });
    }
    const dbsDir = norm(paths.dbs_folder);
    let dbsFiles: string[] = [];
    if (isDir(dbsDir) && paths.dbs_folder.trim()) {
      dbsFiles = (FS[dbsDir] ?? []).filter((e) => e.name.endsWith('.mt0')).map((e) => e.name);
      const ok = dbsFiles.length > 0;
      details.push({ level: ok ? 'ok' : 'error', text: ok ? `.mt0 파일 ${dbsFiles.length}개 찾음` : 'DBS Simulation Folder에 .mt0 파일이 없습니다.' });
      stages.push({ key: 'dbs', label: 'DBS Simulation', ok, summary: `.mt0 파일 ${dbsFiles.length}개` });
    } else {
      details.push({ level: 'error', text: paths.dbs_folder.trim() ? `폴더가 없습니다: ${paths.dbs_folder}` : 'DBS Simulation Folder가 비어 있습니다.' });
      stages.push({ key: 'dbs', label: 'DBS Simulation', ok: false, summary: '폴더 없음' });
    }
    return { ok: stages.every((x) => x.ok), stages, details, pdkFiles, dbsFiles, portCount: portOk ? PORTS.length : 0 };
  },

  async exportSweep(projectId: string, req: { pdk_folder: string; dff_cell_name: string; lut_table: string; output_folder: string }): Promise<SweepExportResult> {
    await assertMember(projectId);
    await sleep(1200);
    const files = (FS[norm(req.pdk_folder)] ?? []).filter((e) => isPdkFilename(e.name)).map((e) => ({
      pdk: e.name, output: `${norm(req.output_folder)}/UDC_${e.name.replace(/\.lib.*$/, '')}.txt`, ok: true,
    }));
    return { files };
  },

  async listPorts(projectId: string, _portListFile: string): Promise<PortPin[]> {
    await assertMember(projectId);
    await sleep(200);
    return PORTS;
  },

  async checkDbsPins(projectId: string, _portListFile: string, pattern: string): Promise<DbsCheckResult> {
    await assertMember(projectId);
    await sleep(700);
    const portPins = PORTS.filter((p) => p.port === 'PORT');
    const hit = portPins.filter((p) => globMatch(pattern, p.name));
    const pins = hit.map((p) => {
      const rel = PORTS.find((q) => stripRange(q.name) === p.relatedPin);
      return { name: p.name, bits: p.bits, relatedPin: p.relatedPin, relatedBits: rel ? rel.bits : null, lsb: p.lsb };
    });
    return {
      ok: pins.length > 0, pins, portPins, pwrPins: PORTS.filter((p) => p.port === 'PWR').map((p) => p.name),
      message: pins.length ? `DBS output pin ${pins.length}개를 인식했습니다.` : `'${pattern}'에 맞는 PORT pin이 없습니다.`,
    };
  },

  async validateStep2(projectId: string, cfg: LibertyConfig): Promise<ValidateResult> {
    await assertMember(projectId);
    await sleep(600);
    const errors: string[] = []; const missing: string[] = [];
    for (const [k, v] of Object.entries(cfg.common)) if (!String(v).trim()) { missing.push(`common.${k}`); }
    if (missing.length) errors.push(`Common Fields: 빈 칸이 ${missing.length}개 있습니다.`);
    if (!cfg.liberty_settings.length) errors.push('liberty 설정을 하나 이상 추가하세요.');
    cfg.liberty_settings.forEach((e, i) => {
      for (const k of ['corner', 'beol_inform', 'voltage', 'temperature', 'condition', 'pdk_file', 'dbs_file'] as const) {
        if (!String(e[k]).trim()) missing.push(`entry.${e.id}.${k}`);
      }
      if (e.voltage && Number.isNaN(Number(e.voltage))) errors.push(`Liberty #${i + 1}: Voltage는 숫자여야 합니다.`);
    });
    const emptyEntries = new Set(missing.filter((m) => m.startsWith('entry.')).map((m) => m.split('.')[1]));
    cfg.liberty_settings.forEach((e, i) => { if (emptyEntries.has(e.id)) errors.push(`Liberty #${i + 1}: 모든 칸을 채우세요.`); });
    const pairs = cfg.liberty_settings.map((e) => `${e.pdk_file}|${e.dbs_file}`);
    if (new Set(pairs).size !== pairs.length) errors.push('같은 PDK/DBS 조합이 두 번 이상 쓰였습니다.');
    cfg.voltage_map.power_types.forEach((p, i) => {
      if (!p.name.trim()) missing.push(`vm.name.${i}`);
      if (!p.voltage.trim()) missing.push(`vm.voltage.${i}`);
    });
    cfg.voltage_map.conditions.forEach((c) => {
      if (!c.name.trim()) missing.push(`vm.cond.${c.id}.name`);
      cfg.voltage_map.power_types.forEach((_, i) => { if (!String(c.values[`type${i + 1}`] ?? '').trim()) missing.push(`vm.cond.${c.id}.type${i + 1}`); });
    });
    if (missing.some((m) => m.startsWith('vm.'))) errors.push('Voltage Map: power type과 condition 값을 모두 채우세요.');
    return {
      ok: errors.length === 0, errors, missing,
      summary: `liberty ${cfg.liberty_settings.length}개 · voltage condition ${cfg.voltage_map.conditions.length}개`,
    };
  },

  async validateStep3(projectId: string, cfg: LibertyConfig): Promise<ValidateResult> {
    await assertMember(projectId);
    await sleep(700);
    const errors: string[] = []; const missing: string[] = [];
    const c = cfg.constants;
    (['class', 'process_prefix', 'output_prefix', 'dff_cell_name', 'primitive_cell_name'] as const).forEach((k) => { if (!c[k].trim()) missing.push(`const.${k}`); });
    if (c.use_worst_case_pdk === '1' && !c.worst_case_pdk) missing.push('const.worst_case_pdk');
    const p = cfg.pins;
    if (p.dbs_output_pin.trim()) (['timing_sense', 'timing_type'] as const).forEach((k) => { if (!p[k].trim()) missing.push(`pin.${k}`); });
    if (p.virtual_power) (['enable_signal', 'vp_switch_function', 'vp_pg_function'] as const).forEach((k) => { if (!p[k].trim()) missing.push(`pin.${k}`); });
    if (p.power_down_signal.trim()) (['rise_power', 'fall_power', 'when'] as const).forEach((k) => { if (!p[k].trim()) missing.push(`pin.${k}`); });
    if (missing.length) errors.push(`필수 칸 ${missing.length}개가 비어 있습니다.`);
    if (/\*/.test(p.vp_switch_function) || /\*/.test(p.vp_pg_function)) errors.push('Virtual Power Switch/PG Function에는 와일드카드를 쓸 수 없습니다.');
    if (cfg.output_path.trim() && !isDir(norm(cfg.output_path))) errors.push(`Output Path 폴더가 없습니다: ${cfg.output_path}`);
    return { ok: errors.length === 0, errors, missing, summary: errors.length ? undefined : 'Constants · Pin 설정 검사를 통과했습니다.' };
  },

  /* ── 저장된 config ── */
  async listConfigs(projectId: string): Promise<SavedConfigSummary[]> {
    await assertMember(projectId);
    await sleep(150);
    return readDb().filter((r) => r.project === projectId).map(summary).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  async getConfig(projectId: string, id: string): Promise<SavedConfigDto> {
    await assertMember(projectId);
    await sleep(120);
    const r = readDb().find((x) => x.project === projectId && x.id === id);
    if (!r) throw notFound();
    const { project: _x, ...dto } = r;
    return dto;
  },
  async createConfig(projectId: string, body: { name: string; memo: string; payload: Record<string, unknown> }): Promise<SavedConfigDto> {
    await assertMember(projectId);
    await sleep(200);
    const rows = readDb();
    const name = body.name.trim();
    if (!name) throw new ApiError(400, { code: 'VALIDATION_FAILED', message: '이름을 입력하세요.' });
    if (rows.some((r) => r.project === projectId && r.name === name)) throw new ApiError(409, { code: 'CONFIG_NAME_TAKEN', message: `이 과제에 '${name}' 이름의 config가 이미 있습니다.` });
    const now = new Date().toISOString(); const me = mockMe();
    const row: Row = {
      project: projectId, id: `cfg_${Date.now().toString(36)}`, name, memo: body.memo, revision: 1, createdBy: me, createdAt: now, updatedBy: me, updatedAt: now,
      lastGeneratedAt: null, lastGeneratedBy: null, generateCount: 0, payload: body.payload,
    };
    writeDb([...rows, row]);
    const { project: _x, ...dto } = row;
    return dto;
  },
  async overwriteConfig(projectId: string, id: string, body: { payload: Record<string, unknown>; ifRevision: number }): Promise<SavedConfigDto> {
    await assertMember(projectId);
    await sleep(200);
    const rows = readDb();
    const r = rows.find((x) => x.project === projectId && x.id === id);
    if (!r) throw notFound();
    if (r.revision !== body.ifRevision) {
      throw new ApiError(409, { code: 'CONFIG_STALE', message: `그 사이 다른 사람이 이 config를 고쳤습니다(현재 rev.${r.revision}). 다시 불러오거나 새 config로 저장하세요.` });
    }
    Object.assign(r, { payload: body.payload, revision: r.revision + 1, updatedBy: mockMe(), updatedAt: new Date().toISOString() });
    writeDb(rows);
    const { project: _x, ...dto } = r;
    return dto;
  },
  async updateConfigMeta(projectId: string, id: string, body: { name: string; memo: string }): Promise<SavedConfigSummary> {
    await assertMember(projectId);
    await sleep(150);
    const rows = readDb();
    const r = rows.find((x) => x.project === projectId && x.id === id);
    if (!r) throw notFound();
    if (rows.some((x) => x.project === projectId && x.id !== id && x.name === body.name.trim())) throw new ApiError(409, { code: 'CONFIG_NAME_TAKEN', message: '같은 이름의 config가 이미 있습니다.' });
    Object.assign(r, { name: body.name.trim(), memo: body.memo });
    writeDb(rows);
    return summary(r);
  },
  async deleteConfig(projectId: string, id: string): Promise<void> {
    await assertMember(projectId);
    await sleep(150);
    writeDb(readDb().filter((x) => !(x.project === projectId && x.id === id)));
  },

  /* ── 실행 ── */
  async startGenerate(projectId: string, body: { configId: string; configRevision: number }): Promise<Job> {
    await assertMember(projectId);
    const rows = readDb();
    const r = rows.find((x) => x.project === projectId && x.id === body.configId);
    if (!r) throw notFound();
    if (r.revision !== body.configRevision) throw new ApiError(409, { code: 'CONFIG_STALE', message: '저장된 config가 그 사이 바뀌었습니다. 다시 저장한 뒤 Generate 하세요.' });
    Object.assign(r, { lastGeneratedAt: new Date().toISOString(), lastGeneratedBy: mockMe(), generateCount: r.generateCount + 1 });
    writeDb(rows);
    const cfg = toCfg(r.payload);
    const id = `job_${Date.now().toString(36)}`;
    const names = cfg.liberty_settings.map((e) => `${cfg.constants.output_prefix}lpv_${cfg.common.cell_name}_${e.dbs_file.replace(/\.mt0$/, '')}.lib`);
    const job: Job & { project: string } = {
      project: projectId, id, kind: 'generate', configId: r.id, configName: r.name, configRevision: r.revision, requestedBy: mockMe(),
      actionLog: { status: 'pending' },
      status: 'running', progress: 0, total: names.length, done: 0, message: '시작하는 중…', files: [],
      log: [`$ liberty-gen generate --config <job>/config.json --out ${cfg.output_path}`], startedAt: new Date().toISOString(),
    };
    jobs.set(id, job);
    // OA 실행 기록 — backend가 Generate를 받자마자 OA에 남긴다(POST {OA}/hub/events/tool-run)
    setTimeout(() => { job.actionLog = { status: 'sent', oaRunId: `oarun_${id.slice(4)}`, sentAt: new Date().toISOString() }; job.log.push('[oa] 실행 기록을 SIREN OA에 남겼습니다.'); }, 600);
    let i = 0;
    const tick = () => {
      if (i >= names.length) {
        job.status = 'succeeded'; job.progress = 1; job.message = `${names.length}개 파일을 모두 만들었습니다.`; job.finishedAt = new Date().toISOString();
        job.log.push(`[done] liberty ${names.length}개 → ${cfg.output_path}`, '[oa] 실행 기록 갱신: .lib 생성 완료');
        return;
      }
      const n = names[i];
      job.log.push(`[${i + 1}/${names.length}] block1..5 → ${n}`);
      job.files.push({ name: n, path: `${norm(cfg.output_path)}/${n}`, size: 812_000 + i * 9_100, ok: true });
      i += 1; job.done = i; job.progress = i / names.length; job.message = `생성 중 ${i}/${names.length}…`;
      setTimeout(tick, 700);
    };
    setTimeout(tick, 500);
    const { project: _x, ...out } = job;
    return structuredClone(out);
  },

  async startConvertDb(projectId: string, body: { generateJobId: string; libPaths: string[] }): Promise<Job> {
    await assertMember(projectId);
    const gen = jobs.get(body.generateJobId);
    const libPaths = body.libPaths;
    const id = `job_${Date.now().toString(36)}_db`;
    const job: Job & { project: string } = {
      project: projectId, id, kind: 'convert-db', configId: gen?.configId ?? '', configName: gen?.configName ?? '', configRevision: gen?.configRevision ?? 0,
      requestedBy: mockMe(), actionLog: gen?.actionLog ?? { status: 'pending' },
      status: 'running', progress: 0, total: libPaths.length, done: 0, message: 'lc_shell 시작하는 중…', files: [],
      log: ['$ liberty-gen convert-db --lib <files> (lc_shell read_lib / write_lib)'], startedAt: new Date().toISOString(),
    };
    jobs.set(id, job);
    let i = 0;
    const tick = () => {
      if (i >= libPaths.length) {
        job.status = 'succeeded'; job.progress = 1; job.message = `.db ${libPaths.length}개를 모두 변환했습니다.`; job.finishedAt = new Date().toISOString();
        job.log.push('[oa] 실행 기록 갱신: .db 변환 완료');
        return;
      }
      const p = libPaths[i].replace(/\.lib$/, '.db');
      job.files.push({ name: p.split('/').pop() ?? p, path: p, size: 402_112 + i * 3_000, ok: true });
      job.log.push(`[${i + 1}/${libPaths.length}] ${p.split('/').pop()} … ok`);
      i += 1; job.done = i; job.progress = i / libPaths.length; job.message = `변환 중 ${i}/${libPaths.length}…`;
      setTimeout(tick, 900);
    };
    setTimeout(tick, 400);
    const { project: _x, ...out } = job;
    return structuredClone(out);
  },

  async getJob(projectId: string, id: string): Promise<Job> {
    await assertMember(projectId);
    await sleep(80);
    const j = jobs.get(id);
    if (!j || j.project !== projectId) throw new ApiError(404, { code: 'JOB_NOT_FOUND', message: `job을 찾을 수 없습니다: ${id}` });
    const { project: _x, ...out } = j;
    return structuredClone(out);
  },
};
