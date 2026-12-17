import { useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import { libertyApi } from '@/api/liberty/libertyApi';
import type { Constants, DbsPinInfo, PinSettings, PortPin, SerialLayout, ValidateResult } from '@/api/liberty/types';
import { SirenButton } from '@/components/common/SirenButton';
import {
  ActionBar, BusyOverlay, Card, FieldLabel, FormGrid, LinkedGroup, PathInput, SelectInput, SmallNote, TextInput,
} from '@/components/liberty/ui';
import { computeParallel, globMatch } from '@/lib/liberty/pinLayout';
import { useIsDirty, useLiberty } from '@/store/libertyStore';
import { toApiError } from '@/api/client';
import { SaveConfigDialog } from './ConfigDialogs';
import { toast } from '@/store/toastStore';
import { FONT_MONO, T } from '@/theme/tokens';
import { SerialLayoutEditor } from './SerialLayoutEditor';

const EMPTY_LAYOUT: SerialLayout = { related_wildcard: '', left: '', center: '', right: '', first: 'last' };

/** Step 3 — 왼쪽 Constants, 오른쪽 Pin Settings(맨 위 DBS output pin + Check). PyQt SettingsView. */
export function Step3Settings() {
  const { config, patch, validated, setValidated, setStep, dbsCheck, setDbsCheck, ports, setPorts, setJobs, loadedConfig } = useLiberty();
  const projectId = useLiberty((x) => x.projectId) ?? '';
  const dirty = useIsDirty();
  const [saveOpen, setSaveOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<ValidateResult | null>(null);
  const missing = useMemo(() => new Set(result?.missing ?? []), [result]);
  const c = config.constants;
  const p = config.pins;

  useEffect(() => {
    if (!ports.length && config.paths.port_list_file) libertyApi.listPorts(projectId, config.paths.port_list_file).then(setPorts).catch(() => undefined);
  }, [ports.length, config.paths.port_list_file, setPorts, projectId]);

  const setC = (k: keyof Constants, v: string) => { patch((x) => ({ ...x, constants: { ...x.constants, [k]: v } })); setValidated(3, false); };
  const setP = <K extends keyof PinSettings>(k: K, v: PinSettings[K]) => { patch((x) => ({ ...x, pins: { ...x.pins, [k]: v } })); setValidated(3, false); };

  /** Worst case 후보 = Step2 liberty setting들이 고른 PDK 파일 */
  const worstOptions = [...new Set(config.liberty_settings.map((e) => e.pdk_file).filter(Boolean))].map((f) => ({ value: f, label: f }));
  const pwrPins = ports.filter((x) => x.port === 'PWR').map((x) => x.name);
  const pdMatches = p.power_down_signal.trim() ? ports.filter((x) => x.port === 'PORT' && globMatch(p.power_down_signal, x.name)) : [];
  const dbsUsed = !!p.dbs_output_pin.trim();

  const check = async () => {
    setBusy('Port List에서 DBS output pin을 찾는 중…');
    try {
      const r = await libertyApi.checkDbsPins(projectId, config.paths.port_list_file, p.dbs_output_pin);
      setDbsCheck(r);
      toast(r.message, r.ok ? 'ok' : 'error');
    } catch (e) { toast(toApiError(e).message, 'error'); } finally { setBusy(null); }
  };
  const validate = async () => {
    setBusy('Constants · Pin 설정을 검사하는 중…');
    try {
      const r = await libertyApi.validateStep3(projectId, config);
      const errors = [...r.errors];
      if (dbsUsed && !dbsCheck?.ok) errors.unshift('Validate 전에 "1) Check DBS Output Pins"를 다시 누르세요.');
      const ok = r.ok && errors.length === 0;
      setResult({ ...r, ok, errors });
      setValidated(3, ok);
    } catch (e) { toast(toApiError(e).message, 'error'); } finally { setBusy(null); }
  };
  /** Generate는 **저장된 config**(id + revision)로 돈다 — 저장 안 된 변경이 있으면 먼저 저장 창(덮어쓰기 / 새로 저장)을 띄운다. */
  const run = async (cfg: { id: string; revision: number }) => {
    setBusy('Generate를 시작하는 중…');
    try {
      const job = await libertyApi.startGenerate(projectId, { configId: cfg.id, configRevision: cfg.revision });
      setJobs({ generateJobId: job.id, convertJobId: null });
      setStep(4);
    } catch (e) { toast(toApiError(e).message, 'error'); } finally { setBusy(null); }
  };
  const generate = () => {
    if (loadedConfig && !dirty) void run(loadedConfig);
    else setSaveOpen(true);
  };

  const validateLocked = dbsUsed && !dbsCheck?.ok;
  const canGenerate = validated[3] && !!config.output_path.trim();

  return (
    <>
      <Box sx={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(420px, 2fr) minmax(560px, 3fr)', gap: '12px', p: '12px' }}>
        <Box sx={{ minHeight: 0, overflow: 'auto' }}>
          <Card title="Constants" info="모든 liberty 파일에 들어가는 값입니다. DFF Cell Name / LUT Table로 primitive liberty에서 lu_table_template의 index_1/index_2를 찾습니다.">
            <FormGrid labelWidth={200}>
              <FieldLabel>class</FieldLabel>
              <TextInput value={c.class} onChange={(v) => setC('class', v)} mono missing={missing.has('const.class')} />
              <FieldLabel info="벤더 custom attribute 접두어({process_prefix}_xxx)">process_prefix</FieldLabel>
              <TextInput value={c.process_prefix} onChange={(v) => setC('process_prefix', v)} mono missing={missing.has('const.process_prefix')} />
              <FieldLabel info="출력 파일 이름: {output_prefix}lpv_{cell_name}_{.mt0를 뺀 DBS 파일명}.lib">output_prefix</FieldLabel>
              <TextInput value={c.output_prefix} onChange={(v) => setC('output_prefix', v)} mono missing={missing.has('const.output_prefix')} />
              <FieldLabel info="primitive liberty에서 cell (DFF Cell Name)을 먼저 찾습니다.">DFF Cell Name</FieldLabel>
              <TextInput value={c.dff_cell_name} onChange={(v) => setC('dff_cell_name', v)} mono missing={missing.has('const.dff_cell_name')} />
              <FieldLabel info="DFF cell 다음에 이 template을 쓰는 첫 cell_rise/cell_fall에서 index_1/index_2를 가져옵니다.">LUT Table</FieldLabel>
              <TextInput value={c.primitive_cell_name} onChange={(v) => setC('primitive_cell_name', v)} mono missing={missing.has('const.primitive_cell_name')} />
              <Box sx={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '6px', minHeight: 28 }}>
                <Box component="input" type="checkbox" id="use_worst" checked={c.use_worst_case_pdk === '1'} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setC('use_worst_case_pdk', e.target.checked ? '1' : '0')} sx={{ m: 0, width: 14, height: 14, accentColor: T.pr }} />
                <FieldLabel htmlFor="use_worst" info="체크: 모든 liberty가 worst case PDK 하나에서 lu_table_template과 max_capacitance를 읽습니다. 해제: 각 liberty가 Step 2에서 고른 자기 PDK에서 읽습니다.">
                  Use worst case primitive liberty
                </FieldLabel>
              </Box>
              {c.use_worst_case_pdk === '1' && (
                <>
                  <FieldLabel info="후보는 Step 2 liberty 설정에서 고른 PDK 파일들입니다.">Worst case primitive liberty</FieldLabel>
                  <SelectInput value={c.worst_case_pdk} onChange={(v) => setC('worst_case_pdk', v)} options={worstOptions} mono missing={missing.has('const.worst_case_pdk')} />
                </>
              )}
            </FormGrid>
          </Card>
        </Box>

        <Box sx={{ minHeight: 0, overflow: 'auto' }}>
          <Card title="Pin Settings">
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* 1. DBS output pin + Check — Validate보다 먼저 눌러야 해서 맨 위 */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '210px minmax(0,1fr)', alignItems: 'center', gap: '8px' }}>
                <FieldLabel strong info="와일드카드 가능(예: OUT_*). Port == PORT 행만 맞춰 보고, 끝의 [MSB:LSB]는 무시합니다.">DBS output pin</FieldLabel>
                <TextInput value={p.dbs_output_pin} onChange={(v) => { setP('dbs_output_pin', v); setDbsCheck(null); }} mono placeholder="예: OUT_ADC*" />
              </Box>
              {dbsUsed && (
                <LinkedGroup reason="DBS output pin을 쓰므로 아래 값이 필요합니다.">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <SirenButton variant="primary" onClick={check} disabled={!!busy}>1) Check DBS Output Pins</SirenButton>
                    {dbsCheck?.ok ? (
                      <Chip tone="ok">✓ pin {dbsCheck.pins.length}개 확인</Chip>
                    ) : (
                      <Chip tone="warn">⚠ 먼저 눌러야 함</Chip>
                    )}
                    <SmallNote tone={dbsCheck && !dbsCheck.ok ? 'danger' : 'dm'}>
                      {dbsCheck ? dbsCheck.message : '아직 확인하지 않았습니다 — Validate가 잠겨 있습니다.'}
                    </SmallNote>
                  </Box>
                  <FormGrid labelWidth={190}>
                    <FieldLabel info="선택. 입력하면 모든 DBS output pin()에 power_down_function : &quot;…&quot; ; 이 들어갑니다.">power_down_function</FieldLabel>
                    <TextInput value={p.power_down_function} onChange={(v) => setP('power_down_function', v)} mono placeholder="(선택)" />
                    <FieldLabel info="모든 DBS output pin의 timing() 블록">timing_sense</FieldLabel>
                    <TextInput value={p.timing_sense} onChange={(v) => setP('timing_sense', v)} mono missing={missing.has('pin.timing_sense')} />
                    <FieldLabel info="모든 DBS output pin의 timing() 블록">timing_type</FieldLabel>
                    <TextInput value={p.timing_type} onChange={(v) => setP('timing_type', v)} mono missing={missing.has('pin.timing_type')} />
                  </FormGrid>
                  {dbsCheck?.ok && (
                    <DbsPinSections pins={dbsCheck.pins} portPins={dbsCheck.portPins} p={p} setP={setP} />
                  )}
                </LinkedGroup>
              )}

              <Divider />

              {/* 2. Virtual Power */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '210px minmax(0,1fr)', alignItems: 'center', gap: '8px' }}>
                <FieldLabel strong info="power gate로 쓰는 virtual power — Port List의 PWR pin">Virtual Power (power gate)</FieldLabel>
                <SelectInput value={p.virtual_power} onChange={(v) => setP('virtual_power', v)} options={pwrPins.map((x) => ({ value: x, label: x }))} mono placeholder="— 없음 —" />
              </Box>
              {p.virtual_power && (
                <LinkedGroup reason="Virtual Power(power gate)를 쓰므로 아래 값이 필요합니다.">
                  <FormGrid labelWidth={230}>
                    <FieldLabel info="와일드카드 가능">Enable Signal for power gate</FieldLabel>
                    <TextInput value={p.enable_signal} onChange={(v) => setP('enable_signal', v)} mono missing={missing.has('pin.enable_signal')} />
                    <FieldLabel info="pg_pin switch_function — 와일드카드 불가">Virtual Power Switch Function</FieldLabel>
                    <TextInput value={p.vp_switch_function} onChange={(v) => setP('vp_switch_function', v)} mono missing={missing.has('pin.vp_switch_function')} error={p.vp_switch_function.includes('*')} />
                    <FieldLabel info="pg_pin pg_function — 와일드카드 불가">Virtual Power PG Function</FieldLabel>
                    <TextInput value={p.vp_pg_function} onChange={(v) => setP('vp_pg_function', v)} mono missing={missing.has('pin.vp_pg_function')} error={p.vp_pg_function.includes('*')} />
                  </FormGrid>
                </LinkedGroup>
              )}

              <Divider />

              {/* 3. Power down control signal */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '210px minmax(0,1fr)', alignItems: 'start', gap: '8px' }}>
                <FieldLabel strong info="와일드카드 가능(예: PD_CTRL_*)">Power down control signal</FieldLabel>
                <Box>
                  <TextInput value={p.power_down_signal} onChange={(v) => setP('power_down_signal', v)} mono placeholder="예: PD_CTRL_*" />
                  {p.power_down_signal.trim() && (
                    <Box sx={{ mt: '4px' }}>
                      <SmallNote tone={pdMatches.length ? 'ok' : 'danger'}>
                        {pdMatches.length
                          ? `✓ ${p.power_down_signal.includes('*') ? '와일드카드 — ' : ''}pin ${pdMatches.length}개: ${pdMatches.slice(0, 4).map((x) => x.name).join(', ')}${pdMatches.length > 4 ? ' …' : ''}`
                          : '✗ 맞는 PORT pin이 없습니다.'}
                      </SmallNote>
                    </Box>
                  )}
                </Box>
              </Box>
              {p.power_down_signal.trim() && (
                <LinkedGroup reason="Power down control signal을 쓰므로 아래 값이 필요합니다.">
                  <FormGrid labelWidth={190}>
                    <FieldLabel info="{prefix}_acore_internal_power rise power">rise power</FieldLabel>
                    <TextInput value={p.rise_power} onChange={(v) => setP('rise_power', v)} mono missing={missing.has('pin.rise_power')} />
                    <FieldLabel info="{prefix}_acore_internal_power fall power">fall power</FieldLabel>
                    <TextInput value={p.fall_power} onChange={(v) => setP('fall_power', v)} mono missing={missing.has('pin.fall_power')} />
                    <FieldLabel info="when 조건">when</FieldLabel>
                    <TextInput value={p.when} onChange={(v) => setP('when', v)} mono missing={missing.has('pin.when')} />
                  </FormGrid>
                </LinkedGroup>
              )}
            </Box>
          </Card>
        </Box>
      </Box>

      {/* Output Path — Validate와 순서 무관하게 언제든 입력. Generate는 Validate 통과 + 폴더 존재를 요구한다. */}
      <Box sx={{ flex: '0 0 auto', display: 'grid', gridTemplateColumns: '110px minmax(0,1fr)', alignItems: 'center', gap: '8px', px: '12px', py: '8px', borderTop: `1px solid ${T.ln}`, background: T.sf }}>
        <FieldLabel info=".lib 파일을 쓸 HPC 폴더. Generate 전에 비웁니다.">Output Path</FieldLabel>
        <PathInput value={config.output_path} onChange={(v) => { patch((x) => ({ ...x, output_path: v })); setValidated(3, false); }} kind="dir" title="출력 폴더 선택" />
      </Box>
      <ActionBar
        left={<SirenButton onClick={() => setStep(2)}>이전</SirenButton>}
        status={result && (result.ok
          ? <Box sx={{ color: T.ok }}>{result.summary ?? '검사를 통과했습니다.'}{!config.output_path.trim() && <Box component="span" sx={{ color: T.warn }}> — Generate하려면 Output Path를 입력하세요.</Box>}{validated[3] && (dirty || !loadedConfig) && <Box component="span" sx={{ color: T.dm }}> · Generate 때 설정을 저장합니다.</Box>}</Box>
          : (
            <Box>
              {result.errors.slice(0, 2).map((e) => <Box key={e} sx={{ color: T.danger }}>✗ {e}</Box>)}
              {result.errors.length > 2 && <Box sx={{ color: T.danger }}>… 외 {result.errors.length - 2}건</Box>}
            </Box>
          ))}
        right={(
          <>
            <SirenButton variant="primary" onClick={validate} disabled={validateLocked || !!busy} title={validateLocked ? '1) Check DBS Output Pins를 먼저 누르세요.' : undefined}>2) Validate</SirenButton>
            <SirenButton variant="primary" onClick={generate} disabled={!canGenerate} title={!validated[3] ? 'Validate를 먼저 통과하세요.' : !config.output_path.trim() ? 'Output Path를 입력하세요.' : undefined}>Generate</SirenButton>
          </>
        )}
      />
      <BusyOverlay open={!!busy} text={busy ?? ''} />
      {saveOpen && <SaveConfigDialog projectId={projectId} forGenerate onClose={() => setSaveOpen(false)} onSaved={(c) => { setSaveOpen(false); void run(c); }} />}
    </>
  );
}

function Divider() {
  return <Box sx={{ height: '1px', background: T.ln }} />;
}

function Chip({ tone, children }: { tone: 'ok' | 'warn'; children: React.ReactNode }) {
  const s = tone === 'ok' ? { color: T.ok, background: T.okSoft, borderColor: T.okLine } : { color: T.warn, background: T.warnSoft, borderColor: T.warnLine };
  return <Box component="span" sx={{ fontSize: 11.5, fontWeight: 600, lineHeight: '24px', px: '8px', border: '1px solid', borderRadius: '4px', ...s }}>{children}</Box>;
}

function Radio<V extends string>({ name, value, options, onChange }: { name: string; value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  return (
    <Box sx={{ display: 'flex', gap: '16px' }}>
      {options.map((o) => (
        <Box key={o.value} component="label" sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 12, cursor: 'pointer', fontWeight: value === o.value ? 700 : 400 }}>
          <Box component="input" type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} sx={{ m: 0, accentColor: T.pr }} />
          {o.label}
        </Box>
      ))}
    </Box>
  );
}

/** Check 뒤에만 보이는 부분 — Data Transfer Type · Serial Cluster · 인식된 pin마다 Related Pin / Number of Col / Serial 레이아웃 */
function DbsPinSections({ pins, portPins, p, setP }: {
  pins: DbsPinInfo[]; portPins: PortPin[]; p: PinSettings; setP: <K extends keyof PinSettings>(k: K, v: PinSettings[K]) => void;
}) {
  const parallel = p.dbs_transfer_type === 'parallel';
  const more = !parallel && p.dbs_serial_cluster_mode === 'multi';
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px', mt: '2px' }}>
      <FormGrid labelWidth={190}>
        <FieldLabel info="인식된 pin 전체 공통. Parallel(DTBUS): Number of Col로 나눔. Serial(ADBUS): pin() 하나, 또는 Left/Center/Right cluster.">Data Transfer Type</FieldLabel>
        <Radio name="dtt" value={p.dbs_transfer_type} onChange={(v) => setP('dbs_transfer_type', v)} options={[{ value: 'parallel', label: 'Parallel (DTBUS)' }, { value: 'serial', label: 'Serial (ADBUS)' }]} />
        {!parallel && (
          <>
            <FieldLabel info="1: pin() 하나(분할 없음). More than 1: DBS output pin을 LSB부터 Left/Center/Right 크기로 나눕니다.">Serial Cluster</FieldLabel>
            <Radio name="scm" value={p.dbs_serial_cluster_mode} onChange={(v) => setP('dbs_serial_cluster_mode', v)} options={[{ value: 'single', label: '1' }, { value: 'multi', label: 'More than 1' }]} />
          </>
        )}
      </FormGrid>
      {pins.map((pin, i) => (
        <Box key={pin.name} sx={{ borderTop: i ? `1px solid ${T.ln}` : 'none', pt: i ? '10px' : 0 }}>
          <Box sx={{ fontFamily: FONT_MONO, fontSize: 12.5, fontWeight: 700, mb: '6px' }}>
            {pin.name}
            {(parallel || more) && <Box component="span" sx={{ ml: '8px', fontFamily: 'inherit', fontWeight: 400, color: T.dm }}>{pin.bits} bits</Box>}
          </Box>
          {more ? (
            <SerialLayoutEditor
              pin={pin}
              portPins={portPins}
              layout={p.dbs_serial_layout[pin.name] ?? EMPTY_LAYOUT}
              onChange={(l) => setP('dbs_serial_layout', { ...p.dbs_serial_layout, [pin.name]: l })}
            />
          ) : (
            <FormGrid labelWidth={190}>
              <FieldLabel info="Port List의 'Related Pin' 열 값으로 고정됩니다.">Related Pin</FieldLabel>
              <Box sx={{ fontFamily: FONT_MONO, fontSize: 12 }}>
                {pin.relatedPin || '—'}
                {parallel && pin.relatedBits !== null && <Box component="span" sx={{ ml: '8px', color: T.dm }}>{pin.relatedBits} bits</Box>}
              </Box>
              {parallel && (
                <>
                  <FieldLabel info="Related Pin의 bit를 몇 col로 나눌지. cluster 수 = Related Pin bits / Number of Col">Number of Col (#)</FieldLabel>
                  <Box>
                    <TextInput
                      value={p.dbs_num_col[pin.name] ?? (pin.relatedBits ? String(pin.relatedBits) : '')}
                      onChange={(v) => setP('dbs_num_col', { ...p.dbs_num_col, [pin.name]: v })}
                      disabled={pin.bits <= 1}
                      width={160}
                    />
                    {(() => {
                      const r = computeParallel(pin, p.dbs_num_col[pin.name] ?? String(pin.relatedBits ?? ''));
                      return <Box sx={{ mt: '4px' }}><SmallNote tone={r.error ? 'danger' : 'ok'}>{r.text}</SmallNote></Box>;
                    })()}
                  </Box>
                </>
              )}
            </FormGrid>
          )}
        </Box>
      ))}
    </Box>
  );
}
