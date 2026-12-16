/**
 * Liberty Generator 목업 backend — 초안 화면을 backend 없이 돌려 보기 위한 것이다.
 * 데이터는 LibertyGenScript `guide/tools/make_demo_data.py`의 가상 예제(PDK 3 · DBS 3 · Port List 30행)와 같다.
 * 실제 backend는 같은 함수 시그니처(libertyApi.ts의 LibertyApi)로 HPC 파일시스템과 CLI를 호출한다.
 */
import type {
  DbsCheckResult, FileContent, FsEntry, Job, LibertyConfig, PortPin, Step1Result, SweepExportResult, ValidateResult,
} from '../liberty/types';
import { sleep } from '../client';
import { globMatch, stripRange } from '@/lib/liberty/pinLayout';
import { isPdkFilename } from '@/lib/liberty/fileMatch';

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
  '/home/sdp.op/work': [],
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

const CONFIG_KEY = (projectId: string) => `siren-hpc.liberty.config.${projectId}`;

export const DEMO_PATHS = {
  pdk_folder: `${ROOT}/PDK`, port_list_file: `${ROOT}/DEMO_port_list.xlsx`, dbs_folder: `${ROOT}/DBS`, sweep_data_folder: `${ROOT}/sweep`, output: `${ROOT}/OUTPUT`,
};

const jobs = new Map<string, Job>();

export const libertyMock = {
  async getConfig(projectId: string): Promise<Partial<LibertyConfig> | null> {
    await sleep(120);
    try { const raw = localStorage.getItem(CONFIG_KEY(projectId)); return raw ? JSON.parse(raw) : null; } catch { return null; }
  },
  async saveConfig(projectId: string, config: LibertyConfig): Promise<void> {
    localStorage.setItem(CONFIG_KEY(projectId), JSON.stringify(config));
  },

  async browse(path: string): Promise<{ path: string; entries: FsEntry[] }> {
    await sleep(150);
    const p = norm(path || '/home/sdp.op');
    const target = isDir(p) ? p : norm(p.slice(0, p.lastIndexOf('/')) || '/');
    return { path: target, entries: [...(FS[target] ?? [])].sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name)) };
  },

  async validateStep1(paths: LibertyConfig['paths']): Promise<Step1Result> {
    await sleep(900);
    const details: Step1Result['details'] = [];
    const stages: Step1Result['stages'] = [];
    const pdkDir = norm(paths.pdk_folder);
    let pdkFiles: string[] = [];
    if (!paths.pdk_folder.trim()) { details.push({ level: 'error', text: 'PDK Folder is empty.' }); stages.push({ key: 'pdk', label: 'PDK Folder', ok: false, summary: 'Not set' }); }
    else if (!isDir(pdkDir)) { details.push({ level: 'error', text: `Folder not found: ${paths.pdk_folder}` }); stages.push({ key: 'pdk', label: 'PDK Folder', ok: false, summary: 'Not found' }); }
    else {
      pdkFiles = (FS[pdkDir] ?? []).filter((e) => !e.dir && isPdkFilename(e.name)).map((e) => e.name);
      const ok = pdkFiles.length > 0;
      details.push({ level: ok ? 'ok' : 'error', text: ok ? `${pdkFiles.length} .lib file(s) found` : 'No .lib* file in the PDK Folder.' });
      stages.push({ key: 'pdk', label: 'PDK Folder', ok, summary: `${pdkFiles.length} .lib file(s) found` });
    }
    const portOk = isFile(paths.port_list_file.trim()) && /\.xlsx?$/i.test(paths.port_list_file);
    if (portOk) {
      details.push({ level: 'ok', text: "Sheet found: 'Port List' (header row 1)" }, { level: 'ok', text: `${PORTS.length} port(s) found` });
      stages.push({ key: 'port', label: 'Port List', ok: true, summary: `${PORTS.length} port(s) found` });
    } else {
      details.push({ level: 'error', text: paths.port_list_file.trim() ? `File not found or not .xls/.xlsx: ${paths.port_list_file}` : 'Port List (Excel) is empty.' });
      stages.push({ key: 'port', label: 'Port List', ok: false, summary: 'Not valid' });
    }
    const dbsDir = norm(paths.dbs_folder);
    let dbsFiles: string[] = [];
    if (isDir(dbsDir) && paths.dbs_folder.trim()) {
      dbsFiles = (FS[dbsDir] ?? []).filter((e) => e.name.endsWith('.mt0')).map((e) => e.name);
      const ok = dbsFiles.length > 0;
      details.push({ level: ok ? 'ok' : 'error', text: ok ? `${dbsFiles.length} .mt0 file(s) found` : 'No .mt0 file in the DBS Simulation Folder.' });
      stages.push({ key: 'dbs', label: 'DBS Simulation', ok, summary: `${dbsFiles.length} .mt0 file(s) found` });
    } else {
      details.push({ level: 'error', text: paths.dbs_folder.trim() ? `Folder not found: ${paths.dbs_folder}` : 'DBS Simulation Folder is empty.' });
      stages.push({ key: 'dbs', label: 'DBS Simulation', ok: false, summary: 'Not found' });
    }
    return { ok: stages.every((s) => s.ok), stages, details, pdkFiles, dbsFiles, portCount: portOk ? PORTS.length : 0 };
  },

  async exportSweep(req: { pdk_folder: string; dff_cell_name: string; lut_table: string; output_folder: string }): Promise<SweepExportResult> {
    await sleep(1200);
    const files = (FS[norm(req.pdk_folder)] ?? []).filter((e) => isPdkFilename(e.name)).map((e) => ({
      pdk: e.name, output: `${norm(req.output_folder)}/UDC_${e.name.replace(/\.lib.*$/, '')}.txt`, ok: true,
    }));
    return { files };
  },

  async listPorts(_portListFile: string): Promise<PortPin[]> {
    await sleep(200);
    return PORTS;
  },

  async checkDbsPins(_portListFile: string, pattern: string): Promise<DbsCheckResult> {
    await sleep(700);
    const portPins = PORTS.filter((p) => p.port === 'PORT');
    const hit = portPins.filter((p) => globMatch(pattern, p.name));
    const pins = hit.map((p) => {
      const rel = PORTS.find((q) => stripRange(q.name) === p.relatedPin);
      return { name: p.name, bits: p.bits, relatedPin: p.relatedPin, relatedBits: rel ? rel.bits : null, lsb: p.lsb };
    });
    return {
      ok: pins.length > 0, pins, portPins, pwrPins: PORTS.filter((p) => p.port === 'PWR').map((p) => p.name),
      message: pins.length ? `${pins.length} DBS output pin(s) recognized.` : `No PORT pin matches '${pattern}'.`,
    };
  },

  async validateStep2(cfg: LibertyConfig): Promise<ValidateResult> {
    await sleep(600);
    const errors: string[] = []; const missing: string[] = [];
    for (const [k, v] of Object.entries(cfg.common)) if (!String(v).trim()) { missing.push(`common.${k}`); }
    if (missing.length) errors.push(`Common Fields: ${missing.length} field(s) are empty.`);
    if (!cfg.liberty_settings.length) errors.push('Add at least one liberty setting.');
    cfg.liberty_settings.forEach((e, i) => {
      for (const k of ['corner', 'beol_inform', 'voltage', 'temperature', 'condition', 'pdk_file', 'dbs_file'] as const) {
        if (!String(e[k]).trim()) missing.push(`entry.${e.id}.${k}`);
      }
      if (e.voltage && Number.isNaN(Number(e.voltage))) errors.push(`Liberty #${i + 1}: Voltage must be a number.`);
    });
    const emptyEntries = new Set(missing.filter((m) => m.startsWith('entry.')).map((m) => m.split('.')[1]));
    cfg.liberty_settings.forEach((e, i) => { if (emptyEntries.has(e.id)) errors.push(`Liberty #${i + 1}: fill every field.`); });
    const pairs = cfg.liberty_settings.map((e) => `${e.pdk_file}|${e.dbs_file}`);
    if (new Set(pairs).size !== pairs.length) errors.push('The same PDK/DBS pair is used more than once.');
    cfg.voltage_map.power_types.forEach((p, i) => {
      if (!p.name.trim()) missing.push(`vm.name.${i}`);
      if (!p.voltage.trim()) missing.push(`vm.voltage.${i}`);
    });
    cfg.voltage_map.conditions.forEach((c) => {
      if (!c.name.trim()) missing.push(`vm.cond.${c.id}.name`);
      cfg.voltage_map.power_types.forEach((_, i) => { if (!String(c.values[`type${i + 1}`] ?? '').trim()) missing.push(`vm.cond.${c.id}.type${i + 1}`); });
    });
    if (missing.some((m) => m.startsWith('vm.'))) errors.push('Voltage Map: fill every power type and condition value.');
    const ok = errors.length === 0;
    return {
      ok, errors, missing,
      summary: `${cfg.liberty_settings.length} liberty file(s) configured, ${cfg.voltage_map.conditions.length} voltage condition(s)`,
    };
  },

  async validateStep3(cfg: LibertyConfig): Promise<ValidateResult> {
    await sleep(700);
    const errors: string[] = []; const missing: string[] = [];
    const c = cfg.constants;
    (['class', 'process_prefix', 'output_prefix', 'dff_cell_name', 'primitive_cell_name'] as const).forEach((k) => { if (!c[k].trim()) missing.push(`const.${k}`); });
    if (c.use_worst_case_pdk === '1' && !c.worst_case_pdk) missing.push('const.worst_case_pdk');
    const p = cfg.pins;
    if (p.dbs_output_pin.trim()) (['timing_sense', 'timing_type'] as const).forEach((k) => { if (!p[k].trim()) missing.push(`pin.${k}`); });
    if (p.virtual_power) (['enable_signal', 'vp_switch_function', 'vp_pg_function'] as const).forEach((k) => { if (!p[k].trim()) missing.push(`pin.${k}`); });
    if (p.power_down_signal.trim()) (['rise_power', 'fall_power', 'when'] as const).forEach((k) => { if (!p[k].trim()) missing.push(`pin.${k}`); });
    if (missing.length) errors.push(`${missing.length} required field(s) are empty.`);
    if (/\*/.test(p.vp_switch_function) || /\*/.test(p.vp_pg_function)) errors.push('Virtual Power Switch/PG Function cannot contain a wildcard.');
    if (cfg.output_path.trim() && !isDir(norm(cfg.output_path))) errors.push(`Output Path not found: ${cfg.output_path}`);
    return { ok: errors.length === 0, errors, missing, summary: errors.length ? undefined : 'Constants and pin settings passed validation.' };
  },

  async startGenerate(_projectId: string, cfg: LibertyConfig): Promise<Job> {
    const id = `job_${Date.now().toString(36)}`;
    const names = cfg.liberty_settings.map((e) => `${cfg.constants.output_prefix}lpv_${cfg.common.cell_name}_${e.dbs_file.replace(/\.mt0$/, '')}.lib`);
    const job: Job = {
      id, kind: 'generate', status: 'running', progress: 0, total: names.length, done: 0, message: 'Starting…', files: [],
      log: [`$ liberty-gen generate --config <job>/config.json --out ${cfg.output_path}`], startedAt: new Date().toISOString(),
    };
    jobs.set(id, job);
    let i = 0;
    const tick = () => {
      if (i >= names.length) {
        job.status = 'succeeded'; job.progress = 1; job.message = `All ${names.length} files generated.`; job.finishedAt = new Date().toISOString();
        job.log.push(`[done] ${names.length} liberty file(s) written to ${cfg.output_path}`);
        return;
      }
      const n = names[i];
      job.log.push(`[${i + 1}/${names.length}] block1..5 → ${n}`);
      job.files.push({ name: n, path: `${norm(cfg.output_path)}/${n}`, size: 812_000 + i * 9_100, ok: true });
      i += 1; job.done = i; job.progress = i / names.length; job.message = `Generating ${i}/${names.length}…`;
      setTimeout(tick, 700);
    };
    setTimeout(tick, 500);
    return { ...job };
  },

  async startConvertDb(_projectId: string, libPaths: string[]): Promise<Job> {
    const id = `job_${Date.now().toString(36)}_db`;
    const job: Job = {
      id, kind: 'convert-db', status: 'running', progress: 0, total: libPaths.length, done: 0, message: 'Starting lc_shell…', files: [],
      log: ['$ liberty-gen convert-db --lib <files> (lc_shell read_lib / write_lib)'], startedAt: new Date().toISOString(),
    };
    jobs.set(id, job);
    let i = 0;
    const tick = () => {
      if (i >= libPaths.length) { job.status = 'succeeded'; job.progress = 1; job.message = `All ${libPaths.length} .db files converted.`; job.finishedAt = new Date().toISOString(); return; }
      const p = libPaths[i].replace(/\.lib$/, '.db');
      job.files.push({ name: p.split('/').pop() ?? p, path: p, size: 402_112 + i * 3_000, ok: true });
      job.log.push(`[${i + 1}/${libPaths.length}] ${p.split('/').pop()} … ok`);
      i += 1; job.done = i; job.progress = i / libPaths.length; job.message = `Converting ${i}/${libPaths.length}…`;
      setTimeout(tick, 900);
    };
    setTimeout(tick, 400);
    return { ...job };
  },

  async getJob(id: string): Promise<Job> {
    await sleep(80);
    const j = jobs.get(id);
    if (!j) throw new Error(`job not found: ${id}`);
    return { ...j, files: [...j.files], log: [...j.log] };
  },

  async readFile(path: string): Promise<FileContent> {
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
      ...Array.from({ length: 60 }, (_, k) => `    pin (OUT_ADC[${k * 16 + 15}:${k * 16}]) { direction : output ; related_power_pin : VDD ; }`),
      '  }', '}',
    ];
    return { path, lines, truncated: false };
  },
};
