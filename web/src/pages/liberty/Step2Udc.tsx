import { useMemo, useState } from 'react';
import { Box, Dialog } from '@mui/material';
import ExpandIcon from '@mui/icons-material/ExpandMoreRounded';
import CloseIcon from '@mui/icons-material/CloseRounded';
import AddIcon from '@mui/icons-material/AddRounded';
import { libertyApi } from '@/api/liberty/libertyApi';
import type { CommonFields, LibertySetting, ValidateResult, VoltageCondition } from '@/api/liberty/types';
import { SirenButton } from '@/components/common/SirenButton';
import { ActionBar, BusyOverlay, Card, FieldLabel, Opt, SelectInput, SmallNote, TextInput } from '@/components/liberty/ui';
import {
  autoSelectDbs, BEOL_OPTIONS, collapsedSummary, CORNER_CUSTOM, CORNER_CUSTOM_LABEL, CORNER_CUSTOM_PATTERN, CORNER_OPTIONS, lookingForText,
  MATCH_EXACT, recommendDbs, recommendPdk, TIMING_STATE_OPTIONS,
} from '@/lib/liberty/fileMatch';
import { newEntry, newId, useLiberty } from '@/store/libertyStore';
import { FONT_MONO, T } from '@/theme/tokens';

const COMMON: { key: keyof CommonFields; label: string; kind: 'number' | 'text' | 'timing' }[] = [
  { key: 'area', label: 'Area', kind: 'number' },
  { key: 'width', label: 'Width', kind: 'number' },
  { key: 'height', label: 'Height', kind: 'number' },
  { key: 'static_current', label: 'Static Current', kind: 'number' },
  { key: 'cell_name', label: 'Cell Name', kind: 'text' },
  { key: 'mc_timing_state', label: 'MC Timing State', kind: 'timing' },
  { key: 'hda_timing_state', label: 'HDA Timing State', kind: 'timing' },
  { key: 'out_timing_state', label: 'OUT Timing State', kind: 'timing' },
];

/** Step 2 — 왼쪽 Common Fields + Voltage Map, 오른쪽 Liberty Settings(setting 1개 = liberty 1개). PyQt UDCView. */
export function Step2Udc() {
  const { config, patch, validated, setValidated, setStep, step1, projectId } = useLiberty();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ValidateResult | null>(null);
  const missing = useMemo(() => new Set(result?.missing ?? []), [result]);

  const edit = (fn: Parameters<typeof patch>[0]) => { patch(fn); setValidated(2, false); };

  const validate = async () => {
    setBusy(true);
    try {
      const r = await libertyApi.validateStep2(config);
      setResult(r);
      setValidated(2, r.ok);
      if (r.ok && projectId) await libertyApi.saveConfig(projectId, config);
    } finally { setBusy(false); }
  };

  return (
    <>
      <Box sx={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(420px, 3fr) minmax(560px, 5fr)', gap: '12px', p: '12px' }}>
        {/* 왼쪽 열 — 따로 스크롤 */}
        <Box sx={{ minHeight: 0, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', pr: '2px' }}>
          <Card title="Common Fields" info="Entered once and shared by every liberty file.">
            <Box sx={{ display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr) auto minmax(0,1fr)', alignItems: 'center', gap: '8px 10px' }}>
              {COMMON.map((f) => (
                <Box key={f.key} sx={{ display: 'contents' }}>
                  <FieldLabel htmlFor={`common.${f.key}`}>{f.label}</FieldLabel>
                  {f.kind === 'timing' ? (
                    <SelectInput
                      id={`common.${f.key}`}
                      value={config.common[f.key]}
                      onChange={(v) => edit((c) => ({ ...c, common: { ...c.common, [f.key]: v } }))}
                      options={TIMING_STATE_OPTIONS.map((o) => ({ value: o, label: o }))}
                      missing={missing.has(`common.${f.key}`)}
                    />
                  ) : (
                    <TextInput
                      id={`common.${f.key}`}
                      value={config.common[f.key]}
                      onChange={(v) => edit((c) => ({ ...c, common: { ...c.common, [f.key]: v } }))}
                      mono={f.kind === 'text'}
                      missing={missing.has(`common.${f.key}`)}
                    />
                  )}
                </Box>
              ))}
            </Box>
          </Card>
          <VoltageMapCard missing={missing} edit={edit} />
        </Box>

        {/* 오른쪽 열 — Liberty Settings */}
        <Box sx={{ minHeight: 0, display: 'flex', flexDirection: 'column', background: T.sf, border: `1px solid ${T.ln2}`, borderRadius: '4px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', minHeight: 44, px: '12px', borderBottom: `1px solid ${T.ln}` }}>
            <Box component="h3" sx={{ m: 0, fontSize: 13, fontWeight: 700 }}>Liberty Settings</Box>
            <Box component="span" sx={{ fontSize: 11.5, color: T.dm }}>— one setting = one liberty file</Box>
            <Box sx={{ flex: 1 }} />
            <Box component="span" sx={{ fontSize: 12, color: T.tx2, mr: '6px' }}>{config.liberty_settings.length} liberty file(s) to generate</Box>
            <SirenButton variant="primary" onClick={() => edit((c) => ({ ...c, liberty_settings: [...c.liberty_settings, newEntry()] }))}>
              <AddIcon sx={{ fontSize: 15 }} /> Add Liberty Setting
            </SirenButton>
          </Box>
          <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', p: '12px', display: 'flex', flexDirection: 'column', gap: '10px', background: T.sf2 }}>
            {config.liberty_settings.map((e, i) => (
              <EntryCard
                key={e.id}
                index={i}
                entry={e}
                pdkFiles={step1?.pdkFiles ?? []}
                dbsFiles={step1?.dbsFiles ?? []}
                conditions={config.voltage_map.conditions.map((c) => c.name).filter(Boolean)}
                missing={missing}
                onChange={(next) => edit((c) => ({ ...c, liberty_settings: c.liberty_settings.map((x) => (x.id === e.id ? next : x)) }))}
                onRemove={() => edit((c) => ({ ...c, liberty_settings: c.liberty_settings.filter((x) => x.id !== e.id) }))}
              />
            ))}
            {!config.liberty_settings.length && <SmallNote>No liberty setting. Add one per liberty file you want to generate.</SmallNote>}
          </Box>
        </Box>
      </Box>
      <ActionBar
        left={<SirenButton onClick={() => setStep(1)}>Back</SirenButton>}
        status={result && (
          <Box>
            {result.summary && <Box sx={{ color: result.ok ? T.ok : T.tx2 }}>{result.summary}</Box>}
            {result.ok
              ? <Box sx={{ color: T.ok }}>The voltage map and all liberty settings passed validation.</Box>
              : result.errors.slice(0, 2).map((er) => <Box key={er} sx={{ color: T.danger }}>✗ {er}</Box>)}
            {!result.ok && result.errors.length > 2 && <Box sx={{ color: T.danger }}>… and {result.errors.length - 2} more</Box>}
          </Box>
        )}
        right={(
          <>
            <SirenButton variant="primary" onClick={validate} disabled={busy}>Validate</SirenButton>
            <SirenButton variant="primary" disabled={!validated[2]} title={!validated[2] ? 'Run Validate first.' : undefined} onClick={() => setStep(3)}>Next</SirenButton>
          </>
        )}
      />
      <BusyOverlay open={busy} text="Validating UDC settings…" />
    </>
  );
}

/* ───────────────────────────── Voltage Map ───────────────────────────── */

function VoltageMapCard({ missing, edit }: { missing: Set<string>; edit: (fn: (c: ReturnType<typeof useLiberty.getState>['config']) => ReturnType<typeof useLiberty.getState>['config']) => void }) {
  const vm = useLiberty((s) => s.config.voltage_map);
  const [folded, setFolded] = useState<Record<string, boolean>>({});
  const n = vm.power_types.length;

  const setCount = (raw: string) => {
    const next = Math.max(1, Math.min(999, parseInt(raw, 10) || 1));
    edit((c) => {
      const pts = [...c.voltage_map.power_types];
      while (pts.length < next) pts.push({ name: '', voltage: '' });
      pts.length = next;
      return { ...c, voltage_map: { ...c.voltage_map, power_types: pts } };
    });
  };
  const setPt = (i: number, k: 'name' | 'voltage', v: string) => edit((c) => ({
    ...c, voltage_map: { ...c.voltage_map, power_types: c.voltage_map.power_types.map((p, j) => (j === i ? { ...p, [k]: v } : p)) },
  }));
  const setCond = (id: string, fn: (x: VoltageCondition) => VoltageCondition) => edit((c) => ({
    ...c, voltage_map: { ...c.voltage_map, conditions: c.voltage_map.conditions.map((x) => (x.id === id ? fn(x) : x)) },
  }));

  return (
    <Card
      title="Voltage Map"
      info="Power Type name / voltage (digital) are one per Power Type. Port List Volts that match a Power Type's digital voltage become its name (pg_pin voltage_name) and the selected condition's value (input_signal_level)."
      right={(
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <FieldLabel>Power Type Count</FieldLabel>
          <Box component="input" type="number" min={1} value={n} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCount(e.target.value)}
            sx={{ width: 56, height: 28, boxSizing: 'border-box', px: '6px', border: `1px solid ${T.ln2}`, borderRadius: '4px', background: T.sf, color: T.tx, fontSize: 12 }}
          />
        </Box>
      )}
    >
      <Box sx={{ border: `1px solid ${T.ln}`, borderRadius: '4px', p: '10px', mb: '12px' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '96px minmax(0,1fr) minmax(0,1fr)', gap: '6px 8px', alignItems: 'center' }}>
          <Box />
          <FieldLabel info="voltage_name written in pg_pin (e.g. 0p80)">Power Type Name</FieldLabel>
          <FieldLabel info="Port List Volts matched against this value (±0.001)">Voltage (digital)</FieldLabel>
          {vm.power_types.map((p, i) => (
            <Box key={i} sx={{ display: 'contents' }}>
              <Box sx={{ fontSize: 12, color: T.tx2 }}>Power Type{i + 1}</Box>
              <TextInput value={p.name} onChange={(v) => setPt(i, 'name', v)} mono missing={missing.has(`vm.name.${i}`)} />
              <TextInput value={p.voltage} onChange={(v) => setPt(i, 'voltage', v)} unit="V" missing={missing.has(`vm.voltage.${i}`)} />
            </Box>
          ))}
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', mb: '8px' }}>
        <Box sx={{ fontSize: 12.5, fontWeight: 700 }}>Voltage Conditions</Box>
        <Box component="span" sx={{ fontSize: 11.5, color: T.dm }}>{vm.conditions.length} voltage condition(s)</Box>
        <Box sx={{ flex: 1 }} />
        <SirenButton onClick={() => setFolded(Object.fromEntries(vm.conditions.map((c) => [c.id, true])))}>Collapse all</SirenButton>
        <SirenButton onClick={() => edit((c) => ({ ...c, voltage_map: { ...c.voltage_map, conditions: [...c.voltage_map.conditions, { id: newId(), name: '', values: {} }] } }))}>
          <AddIcon sx={{ fontSize: 15 }} /> Add Voltage Condition
        </SirenButton>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {vm.conditions.map((c, ci) => {
          const f = !!folded[c.id] && !vm.power_types.some((_, i) => missing.has(`vm.cond.${c.id}.type${i + 1}`));
          return (
            <Box key={c.id} sx={{ border: `1px solid ${T.ln}`, borderRadius: '4px', background: T.sf2, p: '8px 10px' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FoldButton open={!f} onClick={() => setFolded((x) => ({ ...x, [c.id]: !x[c.id] }))} />
                <Box component="span" sx={{ fontSize: 11.5, color: T.dm, width: 22 }}>#{ci + 1}</Box>
                <Box sx={{ flex: 1 }}>
                  <TextInput value={c.name} onChange={(v) => setCond(c.id, (x) => ({ ...x, name: v }))} mono missing={missing.has(`vm.cond.${c.id}.name`)} placeholder="Condition name (e.g. BST)" />
                </Box>
                {f && <Box component="span" sx={{ fontFamily: FONT_MONO, fontSize: 11, color: T.dm }}>{vm.power_types.map((_, i) => c.values[`type${i + 1}`] || '—').join(' / ')}</Box>}
                <SirenButton onClick={() => edit((cfg) => ({ ...cfg, voltage_map: { ...cfg.voltage_map, conditions: cfg.voltage_map.conditions.filter((x) => x.id !== c.id) } }))}>Remove</SirenButton>
              </Box>
              {!f && (
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, auto minmax(0,1fr))', gap: '6px 8px', alignItems: 'center', mt: '8px', pl: '52px' }}>
                  {vm.power_types.map((_, i) => (
                    <Box key={i} sx={{ display: 'contents' }}>
                      <Box sx={{ fontSize: 11.5, color: T.tx2 }}>Type{i + 1}</Box>
                      <TextInput
                        value={c.values[`type${i + 1}`] ?? ''}
                        onChange={(v) => setCond(c.id, (x) => ({ ...x, values: { ...x.values, [`type${i + 1}`]: v } }))}
                        missing={missing.has(`vm.cond.${c.id}.type${i + 1}`)}
                      />
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          );
        })}
      </Box>
    </Card>
  );
}

/* ───────────────────────────── Liberty setting 카드 ───────────────────────────── */

function EntryCard({ index, entry, pdkFiles, dbsFiles, conditions, missing, onChange, onRemove }: {
  index: number; entry: LibertySetting; pdkFiles: string[]; dbsFiles: string[]; conditions: string[]; missing: Set<string>;
  onChange: (e: LibertySetting) => void; onRemove: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const custom = entry.corner !== '' && !CORNER_OPTIONS.includes(entry.corner);
  const [customMode, setCustomMode] = useState(custom);
  const m = (k: string) => missing.has(`entry.${entry.id}.${k}`);
  const anyMissing = ['corner', 'beol_inform', 'voltage', 'temperature', 'condition', 'pdk_file', 'dbs_file'].some(m);
  const shown = open || anyMissing;

  const pdkRec = recommendPdk(pdkFiles, entry);
  const dbsRec = recommendDbs(dbsFiles, entry);
  const pdkOpts: Opt[] = [
    ...pdkRec.map((r) => ({ value: r.name, label: r.name, star: true, bold: r.rank === MATCH_EXACT })),
    ...(pdkRec.length ? [{ value: '', label: '', divider: true }] : []),
    ...pdkFiles.filter((f) => !pdkRec.some((r) => r.name === f)).map((f) => ({ value: f, label: f })),
  ];
  const dbsOpts: Opt[] = [
    ...dbsRec.map((r) => ({ value: r.name, label: r.name, star: true, bold: r.rank === MATCH_EXACT })),
    ...(dbsRec.length ? [{ value: '', label: '', divider: true }] : []),
    ...dbsFiles.filter((f) => !dbsRec.some((r) => r.name === f)).map((f) => ({ value: f, label: f })),
  ];
  const set = (k: keyof LibertySetting, v: string) => onChange({ ...entry, [k]: v });
  const looking = lookingForText(entry);
  const customBad = customMode && entry.corner !== '' && !CORNER_CUSTOM_PATTERN.test(entry.corner);

  return (
    <Box sx={{ background: T.sf, border: `1px solid ${T.ln2}`, borderRadius: '4px', p: '10px 12px' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <FoldButton open={shown} onClick={() => setOpen((v) => !v)} />
        <Box sx={{ fontSize: 13, fontWeight: 700 }}>Liberty #{index + 1}</Box>
        {!shown && <Box component="span" sx={{ fontFamily: FONT_MONO, fontSize: 11.5, color: T.tx2 }}>{collapsedSummary(entry) || '—'}</Box>}
        <Box sx={{ flex: 1 }} />
        <Box
          component="button"
          type="button"
          aria-label={`Remove Liberty #${index + 1}`}
          onClick={() => setConfirm(true)}
          sx={{ width: 28, height: 28, display: 'grid', placeItems: 'center', border: `1px solid ${T.ln2}`, borderRadius: '4px', background: T.sf, color: T.danger, cursor: 'pointer', '&:hover': { background: T.dangerSoft, borderColor: T.dangerLine } }}
        >
          <CloseIcon sx={{ fontSize: 15 }} />
        </Box>
      </Box>
      {shown && (
        <Box sx={{ mt: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0,1fr))', gap: '4px 10px' }}>
            <Lbl>Corner</Lbl><Lbl>BEOL Inform</Lbl><Lbl>Voltage</Lbl><Lbl>Temperature</Lbl><Lbl>Condition</Lbl>
            <Box>
              <SelectInput
                value={customMode ? CORNER_CUSTOM : entry.corner}
                onChange={(v) => { if (v === CORNER_CUSTOM) { setCustomMode(true); set('corner', ''); } else { setCustomMode(false); set('corner', v); } }}
                options={[...CORNER_OPTIONS.map((o) => ({ value: o, label: o })), { value: CORNER_CUSTOM, label: CORNER_CUSTOM_LABEL }]}
                missing={m('corner') && !customMode}
              />
              {customMode && (
                <Box sx={{ mt: '4px' }}>
                  <TextInput value={entry.corner} onChange={(v) => set('corner', v)} mono placeholder="letters, digits, -" error={customBad} missing={m('corner')} />
                </Box>
              )}
            </Box>
            <SelectInput value={entry.beol_inform} onChange={(v) => set('beol_inform', v)} options={BEOL_OPTIONS.map((o) => ({ value: o, label: o }))} missing={m('beol_inform')} />
            <TextInput value={entry.voltage} onChange={(v) => set('voltage', v)} unit="V" missing={m('voltage')} />
            <TextInput value={entry.temperature} onChange={(v) => set('temperature', v)} unit="℃" missing={m('temperature')} />
            <SelectInput value={entry.condition} onChange={(v) => set('condition', v)} options={conditions.map((o) => ({ value: o, label: o }))} missing={m('condition')} />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '4px 10px' }}>
            <Lbl>Primitive liberty file (PDK)</Lbl><Lbl>DBS output file (auto-mapped)</Lbl>
            <SelectInput
              value={entry.pdk_file}
              mono
              onChange={(v) => onChange({ ...entry, pdk_file: v, dbs_file: autoSelectDbs(dbsFiles, entry) || entry.dbs_file })}
              options={pdkOpts}
              missing={m('pdk_file')}
              placeholder={pdkFiles.length ? '— Select PDK file —' : '— Validate Step 1 first —'}
            />
            <SelectInput value={entry.dbs_file} mono onChange={(v) => set('dbs_file', v)} options={dbsOpts} missing={m('dbs_file')} placeholder="— Select DBS file —" />
          </Box>
          {looking && (
            <SmallNote tone={pdkRec.length ? 'ok' : 'warn'}>
              {looking} - {pdkRec.length} PDK candidate(s), {dbsRec.length} DBS candidate(s).
            </SmallNote>
          )}
        </Box>
      )}
      <Dialog open={confirm} onClose={() => setConfirm(false)} PaperProps={{ sx: { width: 380 } }}>
        <Box sx={{ p: '18px 20px 8px', fontSize: 14, fontWeight: 700 }}>Remove Liberty #{index + 1}?</Box>
        <Box sx={{ px: '20px', fontSize: 12, color: T.tx2 }}>This liberty setting will be removed.</Box>
        <Box
          component="form"
          onSubmit={(e: React.FormEvent) => { e.preventDefault(); setConfirm(false); onRemove(); }}
          sx={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', p: '16px 20px' }}
        >
          <SirenButton onClick={() => setConfirm(false)}>Cancel</SirenButton>
          {/* Enter = Yes(PyQt 확인창과 같다) */}
          <SirenButton type="submit" variant="primary" autoFocus sx={{ background: T.danger }}>Remove</SirenButton>
        </Box>
      </Dialog>
    </Box>
  );
}

function Lbl({ children }: { children: React.ReactNode }) {
  return <Box sx={{ fontSize: 11.5, color: T.tx2 }}>{children}</Box>;
}

export function FoldButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <Box
      component="button"
      type="button"
      aria-expanded={open}
      aria-label={open ? 'Collapse' : 'Expand'}
      onClick={onClick}
      sx={{ width: 24, height: 24, flex: '0 0 24px', display: 'grid', placeItems: 'center', border: `1px solid ${T.ln2}`, borderRadius: '4px', background: T.sf, color: T.tx2, cursor: 'pointer', '&:hover': { background: T.sf3 } }}
    >
      <ExpandIcon sx={{ fontSize: 16, transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform .15s' }} />
    </Box>
  );
}
