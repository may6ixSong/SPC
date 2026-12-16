import { Box, Tooltip } from '@mui/material';
import type { DbsPinInfo, PortPin, SerialLayout } from '@/api/liberty/types';
import { FieldLabel, SmallNote, TextInput } from '@/components/liberty/ui';
import { computeSerial } from '@/lib/liberty/pinLayout';
import { FONT_MONO, T } from '@/theme/tokens';

/**
 * Serial Cluster "More than 1" — DBS output pin 하나를 Left / Center(반복) / Right cluster로 LSB부터 나눈다
 * (PyQt `step3_settings/serial_layout_editor.py`). 입력하는 즉시 그림 · 미리보기 표가 다시 그려진다.
 */
export function SerialLayoutEditor({ pin, portPins, layout, onChange }: {
  pin: DbsPinInfo; portPins: PortPin[]; layout: SerialLayout; onChange: (l: SerialLayout) => void;
}) {
  const r = computeSerial(pin, layout, portPins);
  const set = (k: keyof SerialLayout, v: string) => onChange({ ...layout, [k]: v });
  const mapped = r.clusters.reduce((s, c) => s + c.cols, 0);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px', p: '10px', border: `1px solid ${T.ln}`, borderRadius: '4px', background: T.sf2 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '190px minmax(0,1fr)', alignItems: 'start', gap: '8px' }}>
        <FieldLabel info="Wildcard: '*' matches digits only (RD_EN_* → RD_EN_0 … RD_EN_15). Bus name: the bus is sliced evenly per cluster (CSEL → CSEL[15:0], CSEL[31:16] …).">Related Pin (wildcard or bus)</FieldLabel>
        <Box>
          <TextInput value={layout.related_wildcard} onChange={(v) => set('related_wildcard', v)} mono placeholder="e.g. RD_EN_* or CSEL" />
          {r.relatedNames.length > 0 && (
            <Box sx={{ mt: '4px', fontFamily: FONT_MONO, fontSize: 11, color: T.tx2, lineHeight: '16px' }}>
              {r.relatedMode === 'bus' ? 'Slices: ' : 'Matched: '}
              {r.relatedNames.length <= 4 ? r.relatedNames.join(', ') : `${r.relatedNames.slice(0, 2).join(', ')} … ${r.relatedNames.slice(-1)[0]}`}
              <Box component="span" sx={{ color: T.dm }}> ({r.relatedNames.length})</Box>
            </Box>
          )}
        </Box>
        <FieldLabel info="Left / Right: one cluster each (0 = none). Center: size of one repeated cluster — (Bits − Left − Right) must divide evenly.">Cluster size</FieldLabel>
        <Box sx={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {(['left', 'center', 'right'] as const).map((k) => (
            <Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Box component="span" sx={{ fontSize: 11.5, color: T.tx2 }}>{k === 'center' ? 'Center (each)' : k[0].toUpperCase() + k.slice(1)}</Box>
              <TextInput value={layout[k]} onChange={(v) => set(k, v)} error={!!r.fieldErrors[k]} width={84} />
            </Box>
          ))}
        </Box>
        <FieldLabel>Related Pin of cluster #1</FieldLabel>
        <Box sx={{ display: 'flex', gap: '16px', minHeight: 28, alignItems: 'center' }}>
          {(['first', 'last'] as const).map((v) => (
            <Box key={v} component="label" sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 12, cursor: 'pointer' }}>
              <Box component="input" type="radio" name={`first-${pin.name}`} checked={layout.first === v} onChange={() => set('first', v)} sx={{ m: 0, accentColor: T.pr }} />
              {v === 'first' ? 'First matched pin' : 'Last matched pin'}
            </Box>
          ))}
        </Box>
      </Box>

      <ClusterBar r={r} bits={pin.bits} />

      {r.errors.map((e) => <SmallNote key={e} tone="danger">✗ {e}</SmallNote>)}

      {r.clusters.length > 0 && (
        <>
          <PreviewTable clusters={r.clusters} />
          <SmallNote tone={!r.errors.length ? 'ok' : 'dm'}>
            {r.clusters.length} cluster(s) · {mapped} / {pin.bits} bits mapped
          </SmallNote>
        </>
      )}
    </Box>
  );
}

/** 직사각형 그림 — 칸 폭은 bit 크기에 비례, Left/Right 경계 실선, Center 안은 점선, 나머지는 빨간 칸 */
function ClusterBar({ r, bits }: { r: ReturnType<typeof computeSerial>; bits: number }) {
  if (!r.clusters.length) {
    return <Box sx={{ height: 34, border: `1px dashed ${T.ln3}`, borderRadius: '2px', display: 'grid', placeItems: 'center', fontSize: 11, color: T.dm }}>Enter Left / Center / Right to see the layout</Box>;
  }
  const rightIdx = r.clusters.findIndex((c) => c.area === 'Right');
  const showEvery = Math.ceil(r.clusters.length / 24);
  const cells: React.ReactNode[] = [];
  r.clusters.forEach((c, i) => {
    if (r.remainder && i === (rightIdx >= 0 ? rightIdx : r.clusters.length)) {
      cells.push(<Box key="rem" sx={{ flex: r.remainder, background: T.dangerSoft, borderLeft: `1px solid ${T.danger}`, display: 'grid', placeItems: 'center', fontSize: 10, color: T.danger }}>+{r.remainder}</Box>);
    }
    const solid = c.area !== 'Center' || i === 0 || r.clusters[i - 1].area !== 'Center';
    cells.push(
      <Tooltip key={c.index} title={`#${c.index} ${c.area} · ${c.label}${c.related ? ` · ${c.related}` : ''}`} placement="top">
        <Box sx={{
          flex: c.cols, minWidth: 0, display: 'grid', placeItems: 'center', fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
          background: c.area === 'Center' ? T.prSoft : T.infoSoft, color: c.area === 'Center' ? T.selTx : T.info,
          borderLeft: i === 0 ? 'none' : `1px ${solid ? 'solid' : 'dashed'} ${solid ? T.pr : T.prLine}`,
        }}
        >
          {(i % showEvery === 0 || i === r.clusters.length - 1) ? `#${c.index}` : ''}
        </Box>
      </Tooltip>,
    );
  });
  if (r.remainder && rightIdx < 0) {
    // 위 루프에서 Right가 없으면 끝에 넣는다
    cells.push(<Box key="rem-end" sx={{ flex: r.remainder, background: T.dangerSoft, borderLeft: `1px solid ${T.danger}` }} />);
  }
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONT_MONO, fontSize: 10, color: T.dm, mb: '2px' }}>
        <span>LSB [0]</span><span>[{bits - 1}] MSB</span>
      </Box>
      <Box sx={{ display: 'flex', height: 34, border: `1px solid ${T.pr}`, borderRadius: '2px', overflow: 'hidden', background: T.sf }}>{cells}</Box>
    </Box>
  );
}

/** 결과 미리보기 표 — 많으면 앞 3줄 + ⋮ + 뒤 2줄 */
function PreviewTable({ clusters }: { clusters: ReturnType<typeof computeSerial>['clusters'] }) {
  const rows = clusters.length > 6 ? [...clusters.slice(0, 3), null, ...clusters.slice(-2)] : clusters;
  const th = { textAlign: 'left' as const, fontWeight: 400, fontSize: 11, letterSpacing: '0.8px', color: T.thTx, background: T.sf3, px: '8px', height: 24, borderBottom: `1px solid ${T.ln2}` };
  const td = { px: '8px', height: 24, borderBottom: `1px solid ${T.ln}`, fontFamily: FONT_MONO, fontSize: 11 };
  return (
    <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', background: T.sf, border: `1px solid ${T.ln2}` }}>
      <thead><tr>{['#', 'Area', 'Bits', 'DBS output pin bits', 'Related Pin'].map((h) => <Box component="th" key={h} sx={th}>{h}</Box>)}</tr></thead>
      <tbody>
        {rows.map((c, i) => (c ? (
          <tr key={c.index}>
            <Box component="td" sx={td}>{c.index}</Box>
            <Box component="td" sx={{ ...td, fontFamily: 'inherit' }}>{c.area}</Box>
            <Box component="td" sx={td}>{c.cols}</Box>
            <Box component="td" sx={td}>{c.label}</Box>
            <Box component="td" sx={{ ...td, color: c.related ? T.tx : T.dm }}>{c.related ?? '—'}</Box>
          </tr>
        ) : (
          <tr key={`gap${i}`}><Box component="td" colSpan={5} sx={{ ...td, textAlign: 'center', color: T.dm }}>⋮ {clusters.length - 5} more</Box></tr>
        )))}
      </tbody>
    </Box>
  );
}
