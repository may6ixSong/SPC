import { useEffect, useState } from 'react';
import { Box, LinearProgress } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import DescriptionIcon from '@mui/icons-material/DescriptionOutlined';
import StorageIcon from '@mui/icons-material/StorageOutlined';
import { libertyApi } from '@/api/liberty/libertyApi';
import type { GeneratedFile, Job } from '@/api/liberty/types';
import { SirenButton } from '@/components/common/SirenButton';
import { ActionBar, Card, SmallNote } from '@/components/liberty/ui';
import { useLiberty } from '@/store/libertyStore';
import { toast } from '@/store/toastStore';
import { toApiError } from '@/api/client';
import { OA_SIREN_URL } from '@/config/oa';
import { FONT_MONO, T } from '@/theme/tokens';
import { FileViewerDialog } from './FileViewerDialog';

/** 진행 중인 job을 1초마다 조회한다(끝나면 멈춘다). */
function useJob(projectId: string, id: string | null) {
  return useQuery({
    queryKey: ['liberty-job', projectId, id],
    queryFn: () => libertyApi.getJob(projectId, id as string),
    enabled: !!id,
    refetchInterval: (q) => (q.state.data && (q.state.data.status === 'succeeded' || q.state.data.status === 'failed') ? false : 1000),
  });
}

/** Step 4 — backend가 liberty-gen CLI로 생성(job)하고, 화면은 진행·결과·로그를 보여 준다. 이어서 .db 변환. PyQt GenerateView. */
export function Step4Generate() {
  const { config, generateJobId, convertJobId, setJobs, setStep } = useLiberty();
  const projectId = useLiberty((x) => x.projectId) ?? '';
  const gen = useJob(projectId, generateJobId).data;
  const conv = useJob(projectId, convertJobId).data;
  const [viewing, setViewing] = useState<string | null>(null);
  const running = gen?.status === 'running' || gen?.status === 'queued' || conv?.status === 'running';

  const convert = async () => {
    if (!gen) return;
    try {
      const job = await libertyApi.startConvertDb(projectId, { generateJobId: gen.id, libPaths: gen.files.filter((f) => f.ok).map((f) => f.path) });
      setJobs({ convertJobId: job.id });
    } catch (e) { toast(toApiError(e).message, 'error'); }
  };

  return (
    <>
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', p: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <Card title="생성" right={<Box component="span" sx={{ fontSize: 12, color: T.tx2 }}>Output Path: <Box component="span" sx={{ fontFamily: FONT_MONO }}>{config.output_path}</Box></Box>}>
          <ProgressBlock job={gen} idle="작업이 시작되기를 기다리는 중…" />
          {gen && <RunInfo job={gen} />}
        </Card>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 180px minmax(0,1fr)', gap: '12px', minHeight: 260 }}>
          <Card title={`Liberty 파일 (${gen?.files.length ?? 0})`} info="파일을 누르면 읽기 전용 뷰어로 엽니다(vi 키: j/k, g/G, / 검색, n/N, q).">
            <FileGrid files={gen?.files ?? []} kind="lib" onOpen={setViewing} />
          </Card>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <SirenButton variant="primary" onClick={convert} disabled={gen?.status !== 'succeeded' || conv?.status === 'running'} sx={{ height: 34, px: '18px' }}>
              Convert to .db →
            </SirenButton>
            <SmallNote>lc_shell read_lib / write_lib</SmallNote>
          </Box>
          <Card title={`DB 파일 (${conv?.files.length ?? 0})`}>
            {conv && <Box sx={{ mb: '10px' }}><ProgressBlock job={conv} idle="" compact /></Box>}
            <FileGrid files={conv?.files ?? []} kind="db" />
            {!conv && <SmallNote>생성이 끝나면 liberty 파일을 .db로 변환할 수 있습니다(선택).</SmallNote>}
          </Card>
        </Box>

        <Card title="로그" info="HPC backend가 실행한 liberty-gen CLI의 출력">
          <Box sx={{ maxHeight: 220, overflow: 'auto', background: '#0d1117', color: '#c9d1d9', borderRadius: '4px', p: '8px 10px', fontFamily: FONT_MONO, fontSize: 11, lineHeight: '17px' }}>
            {[...(gen?.log ?? []), ...(conv?.log ?? [])].map((l, i) => <Box key={i} sx={{ whiteSpace: 'pre' }}>{l}</Box>)}
            {!gen && <Box sx={{ color: '#8b949e' }}>작업 없음</Box>}
          </Box>
        </Card>
      </Box>
      <ActionBar
        left={<SirenButton onClick={() => setStep(3)} disabled={running} title={running ? '생성 중에는 돌아갈 수 없습니다.' : undefined}>이전</SirenButton>}
        status={gen && <Box sx={{ color: T.dm }}>Job <Box component="span" sx={{ fontFamily: FONT_MONO }}>{gen.id}</Box> · {new Date(gen.startedAt).toLocaleTimeString('ko-KR')} 시작</Box>}
      />
      {viewing && <FileViewerDialog projectId={projectId} path={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

/** 이 실행이 어떤 저장 config로 돌았는지 + OA 실행 기록 전송 상태 */
function RunInfo({ job }: { job: Job }) {
  const a = job.actionLog;
  const oa = a.status === 'sent'
    ? <Box component="span" sx={{ color: T.ok, fontWeight: 600 }}>✓ SIREN OA에 기록됨 <Box component="span" sx={{ fontFamily: FONT_MONO, fontWeight: 400, color: T.dm }}>{a.oaRunId}</Box></Box>
    : a.status === 'failed'
      ? <Box component="span" sx={{ color: T.danger, fontWeight: 600 }}>✗ OA 기록 실패 — {a.error ?? '알 수 없는 오류'} (생성은 계속됩니다)</Box>
      : <Box component="span" sx={{ color: T.dm }}>OA에 기록하는 중…</Box>;
  const cell = (k: string, v: React.ReactNode) => (
    <Box sx={{ display: 'flex', gap: '8px', fontSize: 12, minWidth: 0 }}>
      <Box component="span" sx={{ color: T.dm, flex: '0 0 auto' }}>{k}</Box>
      <Box component="span" sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v}</Box>
    </Box>
  );
  return (
    <Box sx={{ mt: '10px', pt: '10px', borderTop: `1px solid ${T.ln}`, display: 'grid', gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,0.7fr) minmax(0,2fr)', gap: '6px 20px' }}>
      {cell('Config', <><b>{job.configName}</b> <Box component="span" sx={{ fontFamily: FONT_MONO, color: T.dm }}>rev.{job.configRevision}</Box></>)}
      {cell('실행', <Box component="span" sx={{ fontFamily: FONT_MONO }}>{job.requestedBy}</Box>)}
      {cell('실행 기록', <>{oa}<Box component="span" sx={{ color: T.dm }}> · OA망 PC에서 SIREN에 접속해 확인 ({OA_SIREN_URL})</Box></>)}
    </Box>
  );
}

function ProgressBlock({ job, idle, compact }: { job?: Job; idle: string; compact?: boolean }) {
  const [, force] = useState(0);
  useEffect(() => { const t = setInterval(() => force((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  if (!job) return <SmallNote>{idle}</SmallNote>;
  const color = job.status === 'failed' ? 'error' : job.status === 'succeeded' ? 'success' : 'primary';
  return (
    <Box>
      <LinearProgress variant="determinate" value={job.progress * 100} color={color} sx={{ height: compact ? 6 : 10, borderRadius: 9999, background: T.sf4 }} />
      <Box sx={{ mt: '8px', fontSize: 12.5, fontWeight: 700, color: job.status === 'succeeded' ? T.ok : job.status === 'failed' ? T.danger : T.tx }}>
        {job.message}
        {!compact && <Box component="span" sx={{ ml: '8px', fontWeight: 400, color: T.dm }}>{job.done}/{job.total}</Box>}
      </Box>
    </Box>
  );
}

function FileGrid({ files, kind, onOpen }: { files: GeneratedFile[]; kind: 'lib' | 'db'; onOpen?: (path: string) => void }) {
  const Icon = kind === 'lib' ? DescriptionIcon : StorageIcon;
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '8px' }}>
      {files.map((f) => (
        <Box
          key={f.path}
          component={onOpen ? 'button' : 'div'}
          type={onOpen ? 'button' : undefined}
          onClick={onOpen ? () => onOpen(f.path) : undefined}
          title={f.path}
          sx={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', p: '10px 8px', border: `1px solid ${T.ln}`, borderRadius: '4px', background: T.sf,
            fontFamily: 'inherit', cursor: onOpen ? 'pointer' : 'default', color: f.ok ? T.tx : T.danger, '&:hover': onOpen ? { borderColor: T.pr, background: T.prSoft } : undefined,
          }}
        >
          <Icon sx={{ fontSize: 30, color: f.ok ? (kind === 'lib' ? T.pr : T.ok) : T.danger }} />
          <Box sx={{ fontFamily: FONT_MONO, fontSize: 10.5, lineHeight: '14px', textAlign: 'center', wordBreak: 'break-all', color: onOpen ? T.pr : T.tx }}>{f.name}</Box>
          <Box sx={{ fontSize: 10.5, color: T.dm }}>{(f.size / 1024).toFixed(0)} KB</Box>
        </Box>
      ))}
    </Box>
  );
}
