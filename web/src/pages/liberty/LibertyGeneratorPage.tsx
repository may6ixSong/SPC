import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { useParams } from 'react-router-dom';
import CheckIcon from '@mui/icons-material/CheckRounded';
import LockIcon from '@mui/icons-material/LockOutlined';
import { AppShell } from '@/components/layout/AppShell';
import { SubHeader } from '@/components/common/SubHeader';
import { SirenButton } from '@/components/common/SirenButton';
import { libertyApi } from '@/api/liberty/libertyApi';
import { useOaProject } from '@/api/oaApi';
import { mergeConfig, StepNo, useLiberty } from '@/store/libertyStore';
import { toast } from '@/store/toastStore';
import { T } from '@/theme/tokens';
import { IdPill } from '@/pages/ProjectInfoPage';
import { Step1Setup } from './Step1Setup';
import { Step2Udc } from './Step2Udc';
import { Step3Settings } from './Step3Settings';
import { Step4Generate } from './Step4Generate';

const STEPS: { no: StepNo; label: string; sub: string }[] = [
  { no: 1, label: 'Setup & Validate', sub: 'PDK · Port List · DBS' },
  { no: 2, label: 'UDC Settings', sub: 'Common · Voltage map · Liberty settings' },
  { no: 3, label: 'Constants & Pin Settings', sub: 'Constants · DBS output pin · Power' },
  { no: 4, label: 'Generate', sub: '.lib → .db' },
];

/**
 * Liberty Generator(HPC Design Data 도구 #1) — LibertyGenScript PyQt 앱의 GUI를 옮긴 화면.
 * 실제 검사·생성·변환은 backend가 liberty-gen CLI로 한다(api/liberty/libertyApi.ts). 이 화면은 설정을 만들고 결과를 보여 준다.
 *
 * 설정은 과제마다 backend에 저장된다(Save / Validate·Next 때 자동 저장). Export·Import Config는 PyQt 앱과 같은 JSON 한 파일이다.
 */
export function LibertyGeneratorPage() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const { data: project } = useOaProject(projectId);
  const { loaded, step, validated, setStep, load, config } = useLiberty();
  const storeProject = useLiberty((s) => s.projectId);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (storeProject === projectId && loaded) return;
    libertyApi.getConfig(projectId).then((raw) => load(projectId, mergeConfig(raw)));
  }, [projectId, storeProject, loaded, load]);

  const reachable = (n: StepNo) => n === 1 || (n === 2 && validated[1]) || (n === 3 && validated[1] && validated[2]) || (n === 4 && validated[3]);

  const save = async () => { await libertyApi.saveConfig(projectId, config); toast('Settings saved for this project.', 'ok'); };
  const exportConfig = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `liberty_config_${project?.code ?? projectId}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importConfig = async (f: File) => {
    try {
      const raw = JSON.parse(await f.text());
      load(projectId, mergeConfig(raw));
      toast('Config imported — validate each step again.', 'ok');
    } catch { toast('Not a valid config file.', 'error'); }
  };

  return (
    <AppShell>
      <SubHeader
        title="Liberty Generator"
        meta={project ? <><IdPill>{project.code}</IdPill><IdPill>{project.revision}</IdPill></> : undefined}
        actions={(
          <>
            <input ref={fileRef} type="file" accept=".json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importConfig(f); e.target.value = ''; }} />
            <SirenButton onClick={() => fileRef.current?.click()}>Import Config</SirenButton>
            <SirenButton onClick={exportConfig}>Export Config</SirenButton>
            <SirenButton variant="primary" onClick={save}>Save</SirenButton>
          </>
        )}
      />
      {/* 단계 표시 — 지나간 단계는 눌러서 돌아갈 수 있고(돌아가면 그 단계는 다시 Validate), 아직 못 가는 단계는 잠겨 있다. */}
      <Box sx={{ flex: '0 0 auto', display: 'flex', alignItems: 'stretch', gap: '0', px: '12px', background: T.sf, borderBottom: `1px solid ${T.ln}` }}>
        {STEPS.map((s, i) => {
          const on = s.no === step;
          const done = s.no < step || (s.no <= 3 && validated[s.no as 1 | 2 | 3]);
          const can = reachable(s.no) && s.no !== step;
          return (
            <Box
              key={s.no}
              component="button"
              type="button"
              disabled={!can}
              onClick={() => setStep(s.no)}
              title={!reachable(s.no) ? 'Run Validate on the previous step first.' : undefined}
              sx={{
                flex: 1, display: 'flex', alignItems: 'center', gap: '10px', py: '10px', pr: '12px', border: 'none', background: 'transparent', fontFamily: 'inherit', textAlign: 'left',
                cursor: can ? 'pointer' : 'default', borderBottom: `3px solid ${on ? T.pr : 'transparent'}`, position: 'relative',
                '&:hover': can ? { '& .lbl': { color: T.pr } } : undefined,
              }}
            >
              <Box sx={{
                width: 24, height: 24, flex: '0 0 24px', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700,
                background: on ? T.pr : done ? T.ok : T.sf4, color: on || done ? '#fff' : T.dm,
              }}
              >
                {done && !on ? <CheckIcon sx={{ fontSize: 15 }} /> : !reachable(s.no) ? <LockIcon sx={{ fontSize: 12 }} /> : s.no}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Box className="lbl" sx={{ fontSize: 12.5, fontWeight: 700, color: on ? T.pr : reachable(s.no) ? T.tx : T.dm, whiteSpace: 'nowrap' }}>{s.no}. {s.label}</Box>
                <Box sx={{ fontSize: 11, color: T.dm, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.sub}</Box>
              </Box>
              {i < STEPS.length - 1 && <Box sx={{ flex: 1, height: '1px', background: done ? T.okLine : T.ln2, ml: '8px', minWidth: 16 }} />}
            </Box>
          );
        })}
      </Box>
      <Box sx={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: T.bg }}>
        {!loaded || storeProject !== projectId ? (
          <Box sx={{ p: '40px', textAlign: 'center', color: T.dm }}>Loading settings…</Box>
        ) : (
          <>
            {step === 1 && <Step1Setup />}
            {step === 2 && <Step2Udc />}
            {step === 3 && <Step3Settings />}
            {step === 4 && <Step4Generate />}
          </>
        )}
      </Box>
    </AppShell>
  );
}
