import { useState } from 'react';
import { Box } from '@mui/material';
import PlayIcon from '@mui/icons-material/PlayArrowRounded';
import CheckIcon from '@mui/icons-material/CheckRounded';
import CloseIcon from '@mui/icons-material/CloseRounded';
import { libertyApi } from '@/api/liberty/libertyApi';
import type { InputPaths, SweepExportResult } from '@/api/liberty/types';
import { SirenButton } from '@/components/common/SirenButton';
import { ActionBar, BusyOverlay, Card, FieldLabel, FormGrid, PathInput, ResultLines, SmallNote, TextInput } from '@/components/liberty/ui';
import { useLiberty } from '@/store/libertyStore';
import { toast } from '@/store/toastStore';
import { FONT_MONO, T } from '@/theme/tokens';

const PATH_FIELDS: { key: keyof InputPaths; label: string; kind: 'dir' | 'file'; exts?: string[] }[] = [
  { key: 'pdk_folder', label: 'PDK Folder', kind: 'dir' },
  { key: 'port_list_file', label: 'Port List (Excel)', kind: 'file', exts: ['.xls', '.xlsx'] },
  { key: 'dbs_folder', label: 'DBS Simulation Folder', kind: 'dir' },
];

/** Step 1 — PDK Folder → Port List → DBS Simulation Folder 입력과 검사(PyQt SetupView). */
export function Step1Setup() {
  const { config, patch, validated, setValidated, step1, setStep1, setStep, projectId } = useLiberty();
  const [busy, setBusy] = useState<string | null>(null);
  const [sweepOpen, setSweepOpen] = useState(false);
  const [sweep, setSweep] = useState<SweepExportResult | null>(null);
  const [missing, setMissing] = useState(false);

  const setPath = (k: keyof InputPaths, v: string) => {
    patch((c) => ({ ...c, paths: { ...c.paths, [k]: v } }));
    if (k !== 'sweep_data_folder') { setValidated(1, false); setStep1(null); }
  };

  const validate = async () => {
    setBusy('Validating input paths…');
    setMissing(true);
    try {
      const r = await libertyApi.validateStep1(config.paths);
      setStep1(r);
      setValidated(1, r.ok);
      if (r.ok && projectId) await libertyApi.saveConfig(projectId, config);
    } finally { setBusy(null); }
  };

  const sweepReady = !!(config.paths.pdk_folder && config.constants.dff_cell_name && config.constants.primitive_cell_name && config.paths.sweep_data_folder);
  const exportSweep = async () => {
    setBusy('Exporting sweep data…');
    try {
      const r = await libertyApi.exportSweep({
        pdk_folder: config.paths.pdk_folder, dff_cell_name: config.constants.dff_cell_name, lut_table: config.constants.primitive_cell_name, output_folder: config.paths.sweep_data_folder,
      });
      setSweep(r);
      toast(`${r.files.filter((f) => f.ok).length} sweep data file(s) written.`, 'ok');
    } finally { setBusy(null); }
  };

  return (
    <>
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', p: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <Card
          title="Input Paths"
          info="Paths on the HPC file system. PDK Folder: every file whose extension starts with .lib is a PDK/DK file. Port List: .xls or .xlsx — the Port column classifies rows as PORT / PWR / GND. DBS Simulation Folder: .mt0 DBS output files."
        >
          <FormGrid labelWidth={170}>
            {PATH_FIELDS.map((f) => (
              <Box key={f.key} sx={{ display: 'contents' }}>
                <FieldLabel htmlFor={f.key}>{f.label}</FieldLabel>
                <Box sx={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <PathInput id={f.key} value={config.paths[f.key]} onChange={(v) => setPath(f.key, v)} kind={f.kind} exts={f.exts} missing={missing} title={`Select ${f.label}`} />
                  {f.key === 'pdk_folder' && (
                    <SirenButton variant={sweepOpen ? 'on' : 'default'} onClick={() => setSweepOpen((v) => !v)} sx={{ flex: '0 0 auto', color: T.pr, fontWeight: 600 }}>
                      <PlayIcon sx={{ fontSize: 15, transform: sweepOpen ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }} />
                      Sweep Data
                    </SirenButton>
                  )}
                </Box>
                {f.key === 'pdk_folder' && sweepOpen && (
                  <>
                    <Box />
                    <Box sx={{ border: `1px solid ${T.prLine}`, background: T.prSoft, borderRadius: '4px', p: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 12, fontWeight: 700 }}>
                        Sweep Data export
                        <SmallNote>— writes UDC_&lt;pdk&gt;.txt (HSPICE .data slope/Cload block) per PDK file. Optional, no Validate needed.</SmallNote>
                      </Box>
                      <FormGrid labelWidth={120}>
                        <FieldLabel info="Shared with Step 3 Constants.">DFF Cell Name</FieldLabel>
                        <TextInput value={config.constants.dff_cell_name} onChange={(v) => patch((c) => ({ ...c, constants: { ...c.constants, dff_cell_name: v } }))} mono />
                        <FieldLabel info="Shared with Step 3 Constants.">LUT Table</FieldLabel>
                        <TextInput value={config.constants.primitive_cell_name} onChange={(v) => patch((c) => ({ ...c, constants: { ...c.constants, primitive_cell_name: v } }))} mono />
                        <FieldLabel>Output Folder</FieldLabel>
                        <Box sx={{ display: 'flex', gap: '6px' }}>
                          <PathInput value={config.paths.sweep_data_folder} onChange={(v) => setPath('sweep_data_folder', v)} kind="dir" />
                          <SirenButton variant="primary" disabled={!sweepReady} onClick={exportSweep}>Export</SirenButton>
                        </Box>
                      </FormGrid>
                      {sweep && (
                        <ResultLines lines={sweep.files.map((f) => ({ level: f.ok ? 'ok' : 'error', text: f.ok ? f.output : `${f.pdk}: ${f.error}` }))} />
                      )}
                    </Box>
                  </>
                )}
              </Box>
            ))}
          </FormGrid>
        </Card>

        <Card title="Validation">
          <Box sx={{ display: 'flex', alignItems: 'flex-start', px: '24px', py: '6px' }}>
            {(step1?.stages ?? PATH_FIELDS.map((f) => ({ key: f.key, label: f.label === 'Port List (Excel)' ? 'Port List' : f.label.replace(' Folder', ' Folder'), ok: false, summary: 'Not checked' }))).map((s, i, arr) => {
              const state = !step1 ? 'idle' : s.ok ? 'ok' : 'fail';
              return (
                <Box key={s.key} sx={{ display: 'contents' }}>
                  <Box sx={{ width: 180, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <Box sx={{
                      width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', color: '#fff',
                      background: state === 'ok' ? T.ok : state === 'fail' ? T.danger : T.sf4,
                    }}
                    >
                      {state === 'ok' ? <CheckIcon sx={{ fontSize: 18 }} /> : state === 'fail' ? <CloseIcon sx={{ fontSize: 18 }} /> : <Box component="span" sx={{ color: T.dm, fontSize: 12, fontWeight: 700 }}>{i + 1}</Box>}
                    </Box>
                    <Box sx={{ fontSize: 12.5, fontWeight: 700 }}>{s.label}</Box>
                    <Box sx={{ fontSize: 11.5, color: state === 'fail' ? T.danger : T.dm }}>{s.summary}</Box>
                  </Box>
                  {i < arr.length - 1 && <Box sx={{ flex: 1, height: 2, mt: '15px', background: state === 'ok' && arr[i + 1].ok && step1 ? T.ok : T.ln2 }} />}
                </Box>
              );
            })}
          </Box>
        </Card>

        <Card title="Details" sx={{ flex: '1 0 160px', display: 'flex', flexDirection: 'column' }}>
          {step1 ? <ResultLines lines={step1.details} /> : <SmallNote>Run Validate to scan the PDK folder, read the Port List and scan the DBS folder.</SmallNote>}
          {step1?.ok && (
            <Box sx={{ mt: '10px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <FileList title="PDK/DK files" files={step1.pdkFiles} />
              <FileList title="DBS output files" files={step1.dbsFiles} />
            </Box>
          )}
        </Card>
      </Box>
      <ActionBar
        status={step1 && (step1.ok ? <Box sx={{ color: T.ok }}>All input paths are valid.</Box> : <Box sx={{ color: T.danger }}>Fix the errors in Details and validate again.</Box>)}
        right={(
          <>
            <SirenButton variant="primary" onClick={validate} disabled={!!busy}>Validate</SirenButton>
            <SirenButton variant="primary" disabled={!validated[1]} title={!validated[1] ? 'Run Validate first.' : undefined} onClick={() => setStep(2)}>Next</SirenButton>
          </>
        )}
      />
      <BusyOverlay open={!!busy} text={busy ?? ''} />
    </>
  );
}

function FileList({ title, files }: { title: string; files: string[] }) {
  return (
    <Box>
      <Box sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.8px', color: T.thTx, mb: '4px' }}>{title.toUpperCase()} · {files.length}</Box>
      <Box sx={{ border: `1px solid ${T.ln}`, borderRadius: '2px', maxHeight: 140, overflow: 'auto' }}>
        {files.map((f) => <Box key={f} sx={{ fontFamily: FONT_MONO, fontSize: 11, px: '8px', py: '3px', borderBottom: `1px solid ${T.ln}`, '&:last-of-type': { borderBottom: 'none' } }}>{f}</Box>)}
      </Box>
    </Box>
  );
}
