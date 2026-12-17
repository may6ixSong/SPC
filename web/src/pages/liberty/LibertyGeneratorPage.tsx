import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import CheckIcon from '@mui/icons-material/CheckRounded';
import LockIcon from '@mui/icons-material/LockOutlined';
import GuideIcon from '@mui/icons-material/MenuBookOutlined';
import { AppShell } from '@/components/layout/AppShell';
import { SubHeader } from '@/components/common/SubHeader';
import { SirenButton } from '@/components/common/SirenButton';
import { useAuth } from '@/app/AuthProvider';
import { useCurrentProject } from '@/app/ProjectGate';
import { HPC_TOOLS } from '@/config/tools';
import { ConfigFormatError, downloadJson, fromPyqtPayload, toPyqtPayload } from '@/lib/liberty/pyqtFormat';
import { defaultConfig, readDraft, StepNo, useIsDirty, useLiberty, writeDraft } from '@/store/libertyStore';
import { toast } from '@/store/toastStore';
import { FONT_MONO, T } from '@/theme/tokens';
import { IdPill } from '@/pages/ProjectInfoPage';
import { ConfigListDialog, SaveConfigDialog } from './ConfigDialogs';
import { Step1Setup } from './Step1Setup';
import { Step2Udc } from './Step2Udc';
import { Step3Settings } from './Step3Settings';
import { Step4Generate } from './Step4Generate';

const STEPS: { no: StepNo; label: string; sub: string }[] = [
  { no: 1, label: 'Setup & Validate', sub: 'PDK · Port List · DBS' },
  { no: 2, label: 'UDC Settings', sub: 'Common · Voltage Map · Liberty 설정' },
  { no: 3, label: 'Constants & Pin Settings', sub: 'Constants · DBS output pin · Power' },
  { no: 4, label: 'Generate', sub: '.lib → .db' },
];

const TOOL = HPC_TOOLS.find((t) => t.key === 'liberty')!;

/** 도구 사용자 가이드 — 도구마다 화면의 "가이드" 버튼이 새 창(팝업)으로 연다. */
export function openGuide(href: string, name: string) {
  window.open(href, `siren-guide-${name}`, 'popup,width=1240,height=900,noopener');
}

/**
 * Liberty Generator(HPC Design Data 도구 #1) — LibertyGenScript PyQt 앱의 GUI를 옮긴 화면.
 * 실제 검사·생성·변환은 backend가 liberty-gen CLI로 한다(api/liberty/libertyApi.ts). 이 화면은 설정을 만들고 결과를 보여 준다.
 *
 * 설정 저장
 *   - 저장된 Config: 과제별로 HPC DB에 이름을 붙여 저장 · 불러오기 · 덮어쓰기 · 새로 저장(사람은 userId만 저장).
 *   - Import/Export Config: PyQt 앱과 **같은 JSON 파일**(liberty_generator_config v1) — 서로 주고받을 수 있다.
 *   - 브라우저 임시 저장: 새로고침해도 입력이 남도록 이 브라우저에만 자동 보관(서버와 무관).
 */
export function LibertyGeneratorPage() {
  const project = useCurrentProject();
  const projectId = project.slug;
  const me = useAuth().unixId;
  const { loaded, step, validated, setStep, load, replaceConfig, loadedConfig } = useLiberty();
  const storeProject = useLiberty((s) => s.projectId);
  const dirty = useIsDirty();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<'list' | 'save' | null>(null);

  // 처음 열 때: 이 브라우저에 남은 작업이 있으면 이어서, 없으면 빈 설정
  useEffect(() => {
    if (storeProject === projectId && loaded) return;
    const d = readDraft(me, projectId);
    if (d) {
      load(projectId, d.config, d.loadedConfig);
      useLiberty.setState({ savedSnapshot: d.savedSnapshot });
    } else load(projectId, defaultConfig(), null);
  }, [projectId, storeProject, loaded, load, me]);

  // 입력이 바뀌면 0.5초 뒤 브라우저에 임시 보관(타자마다 쓰지 않는다)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const unsub = useLiberty.subscribe((s, prev) => {
      if (s.projectId !== projectId || (s.config === prev.config && s.loadedConfig === prev.loadedConfig && s.savedSnapshot === prev.savedSnapshot)) return;
      clearTimeout(t);
      t = setTimeout(() => writeDraft(me, projectId, { config: s.config, loadedConfig: s.loadedConfig, savedSnapshot: s.savedSnapshot }), 500);
    });
    return () => { clearTimeout(t); unsub(); };
  }, [projectId, me]);

  const reachable = (n: StepNo) => n === 1 || (n === 2 && validated[1]) || (n === 3 && validated[1] && validated[2]) || (n === 4 && validated[3]);

  const exportConfig = () => {
    const { config, dbsCheck } = useLiberty.getState();
    downloadJson(toPyqtPayload(config, dbsCheck));
  };
  const importConfig = async (f: File) => {
    try {
      const raw = JSON.parse(await f.text());
      replaceConfig(fromPyqtPayload(raw, useLiberty.getState().config), null);
      toast('Config를 가져왔습니다. Step 1부터 다시 Validate 하세요. (DB에는 아직 저장되지 않았습니다)', 'ok');
    } catch (e) {
      toast(e instanceof ConfigFormatError ? e.message : '올바른 config 파일(JSON)이 아닙니다.', 'error');
    }
  };

  return (
    <AppShell>
      <SubHeader
        title="Liberty Generator"
        meta={<><IdPill>{project.code}</IdPill><ConfigBadge name={loadedConfig?.name} revision={loadedConfig?.revision} dirty={dirty} /></>}
        actions={(
          <>
            <input ref={fileRef} type="file" accept=".json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importConfig(f); e.target.value = ''; }} />
            {TOOL.guide && <SirenButton onClick={() => openGuide(TOOL.guide!, TOOL.key)} title="사용자 가이드를 새 창으로 엽니다"><GuideIcon sx={{ fontSize: 15 }} />가이드</SirenButton>}
            <Box sx={{ width: '1px', height: 18, background: T.ln2, mx: '2px' }} />
            <SirenButton onClick={() => fileRef.current?.click()} title="PyQt 앱에서 Export한 파일도 그대로 가져올 수 있습니다">Import Config</SirenButton>
            <SirenButton onClick={exportConfig} title="PyQt 앱과 같은 형식(liberty_generator_config.json)">Export Config</SirenButton>
            <Box sx={{ width: '1px', height: 18, background: T.ln2, mx: '2px' }} />
            <SirenButton onClick={() => setDialog('list')}>저장된 Config</SirenButton>
            <SirenButton variant="primary" onClick={() => setDialog('save')}>저장</SirenButton>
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
              title={!reachable(s.no) ? '앞 단계에서 Validate를 먼저 통과하세요.' : undefined}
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
          <Box sx={{ p: '40px', textAlign: 'center', color: T.dm }}>설정을 불러오는 중…</Box>
        ) : (
          <>
            {step === 1 && <Step1Setup />}
            {step === 2 && <Step2Udc />}
            {step === 3 && <Step3Settings />}
            {step === 4 && <Step4Generate />}
          </>
        )}
      </Box>
      {dialog === 'list' && <ConfigListDialog projectId={projectId} onClose={() => setDialog(null)} />}
      {dialog === 'save' && <SaveConfigDialog projectId={projectId} onClose={() => setDialog(null)} onSaved={(c) => { setDialog(null); toast(`'${c.name}' rev.${c.revision}로 저장했습니다.`, 'ok'); }} />}
    </AppShell>
  );
}

/** 지금 화면의 설정이 어느 저장 config인지 + 저장 안 된 변경 표시 */
function ConfigBadge({ name, revision, dirty }: { name?: string; revision?: number; dirty: boolean }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 11.5, lineHeight: '18px', px: '8px', borderRadius: 9999, border: `1px solid ${name ? T.prLine : T.ln2}`, background: name ? T.prSoft : T.sf, color: T.tx2, maxWidth: 420 }}>
      <Box component="span" sx={{ fontWeight: 700, color: name ? T.pr : T.dm, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name ?? '새 설정'}</Box>
      {revision !== undefined && <Box component="span" sx={{ fontFamily: FONT_MONO, color: T.dm }}>rev.{revision}</Box>}
      {dirty && <Box component="span" sx={{ color: T.warn, fontWeight: 600 }}>● 저장 안 됨</Box>}
    </Box>
  );
}
