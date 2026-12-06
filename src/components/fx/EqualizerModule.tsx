import { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DspState, ParametricFilterType } from '@/src/types/audio';
import {
  formatFreqLabel,
  GRAPHIC_EQ_PRESETS,
  ISO_32_FREQUENCIES,
  PARAMETRIC_EQ_PRESETS,
} from '@/src/data/presets';

interface EqualizerModuleProps {
  dspState: DspState;
  onChange: (updater: (prev: DspState) => DspState) => void;
}

function logFreqToX(freq: number, width: number): number {
  const minLog = Math.log10(20);
  const maxLog = Math.log10(22000);
  const clamped = Math.max(20, Math.min(22000, freq));
  return ((Math.log10(clamped) - minLog) / (maxLog - minLog)) * width;
}

function xToLogFreq(x: number, width: number): number {
  const minLog = Math.log10(20);
  const maxLog = Math.log10(22000);
  const norm = Math.max(0, Math.min(1, x / width));
  return Math.round(Math.pow(10, minLog + norm * (maxLog - minLog)));
}

function gainToY(gainDb: number, height: number): number {
  const norm = (15 - gainDb) / 30;
  return Math.max(8, Math.min(height - 8, norm * height));
}

function yToGain(y: number, height: number): number {
  const norm = Math.max(0, Math.min(1, y / height));
  return Number((15 - norm * 30).toFixed(1));
}

export function EqualizerModule({ dspState, onChange }: EqualizerModuleProps) {
  const [selectedBandIdx, setSelectedBandIdx] = useState(0);
  const [draggingParamIdx, setDraggingParamIdx] = useState<number | null>(null);
  const [paintingGraphic, setPaintingGraphic] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const svgW = 860;
  const svgH = 210;

  const curvePoints: Array<{ x: number; y: number }> = [];
  if (dspState.eqMode === 'graphic') {
    ISO_32_FREQUENCIES.forEach((freq, idx) => {
      curvePoints.push({
        x: logFreqToX(freq, svgW),
        y: gainToY(dspState.graphicBands[idx] ?? 0, svgH),
      });
    });
  } else {
    for (let i = 0; i <= 72; i++) {
      const f = xToLogFreq((i / 72) * svgW, svgW);
      let totalDb = 0;
      for (const b of dspState.parametricBands) {
        if (!b.enabled) continue;
        if (b.type === 'lowshelf') {
          const ratio = f / b.frequency;
          totalDb += b.gain / (1 + Math.pow(ratio, 2));
        } else if (b.type === 'highshelf') {
          const ratio = b.frequency / f;
          totalDb += b.gain / (1 + Math.pow(ratio, 2));
        } else if (b.type === 'notch') {
          const oct = Math.log2(f / b.frequency);
          const bw = 1 / Math.max(0.2, b.q);
          totalDb += -12 * Math.exp(-(oct * oct) / (bw * bw * 0.35));
        } else {
          const oct = Math.log2(f / b.frequency);
          const bw = 1 / Math.max(0.2, b.q);
          totalDb += b.gain * Math.exp(-(oct * oct) / (bw * bw * 0.45));
        }
      }
      curvePoints.push({
        x: logFreqToX(f, svgW),
        y: gainToY(Math.max(-15, Math.min(15, totalDb)), svgH),
      });
    }
  }

  const pathD = curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaD = `${pathD} L ${svgW} ${svgH / 2} L 0 ${svgH / 2} Z`;

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingParamIdx === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * svgW;
    const y = ((e.clientY - rect.top) / rect.height) * svgH;
    const freq = xToLogFreq(x, svgW);
    const gain = yToGain(y, svgH);

    onChange((prev) => ({
      ...prev,
      parametricPresetName: 'Custom',
      parametricBands: prev.parametricBands.map((b, i) =>
        i === draggingParamIdx ? { ...b, frequency: freq, gain } : b
      ),
    }));
  };

  const activeParamBand = dspState.parametricBands[selectedBandIdx];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() =>
              onChange((p) => ({ ...p, eqEnabled: !p.eqEnabled }))
            }
            style={
              dspState.eqEnabled
                ? {
                    backgroundColor: 'var(--th-accent)',
                    color: 'var(--th-accent-fg)',
                    borderColor: 'var(--th-accent)',
                  }
                : undefined
            }
            className={`px-3.5 py-1.5 rounded-md text-xs font-mono font-medium border transition-colors ${
              dspState.eqEnabled
                ? ''
                : 'bg-[var(--th-surface-elevated)] text-[var(--th-text-muted)] border-[var(--th-border-strong)]'
            }`}
          >
            {dspState.eqEnabled ? 'EQ ACTIVE' : 'EQ BYPASSED'}
          </button>

          <div>
            <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
              32-Band Mastering Equalizer
            </h2>
            <p className="text-xs text-[var(--th-text-muted)]">
              ISO 1/3-octave 20 Hz – 22 kHz graphic faders & 8-node parametric topology
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-[var(--th-bg-secondary)] border border-[var(--th-border)] rounded-lg">
            <button
              type="button"
              onClick={() => onChange((p) => ({ ...p, eqMode: 'graphic' }))}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                dspState.eqMode === 'graphic'
                  ? 'bg-[var(--th-surface-elevated)] text-[var(--th-accent)]'
                  : 'text-[var(--th-text-muted)] hover:text-[var(--th-text-bright)]'
              }`}
            >
              32-Band Graphic
            </button>
            <button
              type="button"
              onClick={() => onChange((p) => ({ ...p, eqMode: 'parametric' }))}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                dspState.eqMode === 'parametric'
                  ? 'bg-[var(--th-surface-elevated)] text-[var(--th-accent)]'
                  : 'text-[var(--th-text-muted)] hover:text-[var(--th-text-bright)]'
              }`}
            >
              Parametric EQ
            </button>
          </div>

          {dspState.eqMode === 'graphic' ? (
            <select
              value={dspState.eqPresetName}
              onChange={(e) => {
                const name = e.target.value;
                const vals = GRAPHIC_EQ_PRESETS[name];
                if (!vals) return;
                onChange((p) => ({
                  ...p,
                  eqEnabled: true,
                  eqPresetName: name,
                  graphicBands: [...vals],
                }));
              }}
              aria-label="Graphic EQ Preset"
              className="px-3 py-2 text-xs bg-[var(--th-bg-secondary)] border border-[var(--th-border-strong)] rounded-lg text-[var(--th-text)] focus:outline-none focus:border-[var(--th-accent)]"
            >
              {Object.keys(GRAPHIC_EQ_PRESETS).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
              {dspState.eqPresetName === 'Custom' && (
                <option value="Custom">Custom Curve</option>
              )}
            </select>
          ) : (
            <select
              value={dspState.parametricPresetName}
              onChange={(e) => {
                const name = e.target.value;
                const bands = PARAMETRIC_EQ_PRESETS[name];
                if (!bands) return;
                onChange((p) => ({
                  ...p,
                  eqEnabled: true,
                  parametricPresetName: name,
                  parametricBands: bands.map((b) => ({ ...b })),
                }));
              }}
              aria-label="Parametric EQ Preset"
              className="px-3 py-2 text-xs bg-[var(--th-bg-secondary)] border border-[var(--th-border-strong)] rounded-lg text-[var(--th-text)] focus:outline-none focus:border-[var(--th-accent)]"
            >
              {Object.keys(PARAMETRIC_EQ_PRESETS).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
              {dspState.parametricPresetName === 'Custom' && (
                <option value="Custom">Custom Curve</option>
              )}
            </select>
          )}

          <button
            type="button"
            onClick={() =>
              onChange((p) =>
                p.eqMode === 'graphic'
                  ? {
                      ...p,
                      eqPresetName: 'Flat',
                      graphicBands: new Array(32).fill(0),
                    }
                  : {
                      ...p,
                      parametricPresetName: 'Studio Neutral',
                      parametricBands: PARAMETRIC_EQ_PRESETS['Studio Neutral'].map(
                        (b) => ({ ...b })
                      ),
                    }
              )
            }
            className="px-3 py-2 rounded-lg border border-[var(--th-border)] text-xs text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Flatten</span>
          </button>
        </div>
      </div>

      {/* Interactive Frequency Response Graph */}
      <div
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-5"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-mono text-[var(--th-text-muted)]">
            {dspState.eqMode === 'parametric'
              ? 'Drag any numbered node to sculpt frequency & gain'
              : 'Real-time 32-band transfer curve (±15 dB)'}
          </span>
          <span className="text-xs font-mono text-[var(--th-text-muted)] tabular-nums">
            20 Hz — 22 kHz
          </span>
        </div>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${svgW} ${svgH}`}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={() => setDraggingParamIdx(null)}
          onPointerLeave={() => setDraggingParamIdx(null)}
          className="w-full h-48 bg-[var(--th-bg)] rounded-lg border border-[var(--th-border)] select-none touch-none"
        >
          {[-12, -6, 0, 6, 12].map((db) => {
            const y = gainToY(db, svgH);
            return (
              <g key={db}>
                <line
                  x1={0}
                  y1={y}
                  x2={svgW}
                  y2={y}
                  stroke={db === 0 ? 'var(--th-border-strong)' : 'var(--th-border)'}
                  strokeDasharray={db === 0 ? undefined : '3 3'}
                />
                <text
                  x={6}
                  y={y - 4}
                  fill="var(--th-text-muted)"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {db > 0 ? `+${db}` : db} dB
                </text>
              </g>
            );
          })}

          {[31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000].map((hz) => {
            const x = logFreqToX(hz, svgW);
            return (
              <g key={hz}>
                <line
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={svgH}
                  stroke="var(--th-border)"
                />
                <text
                  x={x + 3}
                  y={svgH - 6}
                  fill="var(--th-text-muted)"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatFreqLabel(hz)}
                </text>
              </g>
            );
          })}

          <path
            d={areaD}
            fill={dspState.eqEnabled ? 'var(--th-accent-soft)' : 'var(--th-surface-hover)'}
          />
          <path
            d={pathD}
            fill="none"
            stroke={dspState.eqEnabled ? 'var(--th-accent)' : 'var(--th-text-muted)'}
            strokeWidth="2.2"
          />

          {dspState.eqMode === 'parametric' &&
            dspState.parametricBands.map((band, idx) => {
              const cx = logFreqToX(band.frequency, svgW);
              const cy = gainToY(band.gain, svgH);
              const isSelected = idx === selectedBandIdx;
              return (
                <g
                  key={band.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedBandIdx(idx);
                    setDraggingParamIdx(idx);
                  }}
                  className="cursor-grab active:cursor-grabbing"
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 11 : 9}
                    fill={
                      band.enabled
                        ? isSelected
                          ? 'var(--th-accent)'
                          : 'var(--th-surface-elevated)'
                        : 'var(--th-surface)'
                    }
                    stroke={band.enabled ? 'var(--th-accent)' : 'var(--th-text-muted)'}
                    strokeWidth="2"
                  />
                  <text
                    x={cx}
                    y={cy + 3.5}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                    fill={isSelected && band.enabled ? 'var(--th-accent-fg)' : 'var(--th-text-bright)'}
                  >
                    {band.id}
                  </text>
                </g>
              );
            })}
        </svg>
      </div>

      {/* Mode Specific Controls */}
      {dspState.eqMode === 'graphic' ? (
        <div
          className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-5 overflow-x-auto"
          style={{ boxShadow: 'var(--th-shadow)' }}
          onPointerUp={() => setPaintingGraphic(false)}
          onPointerLeave={() => setPaintingGraphic(false)}
        >
          <div className="min-w-[820px] grid grid-cols-32 gap-1.5 items-end">
            {ISO_32_FREQUENCIES.map((freq, idx) => {
              const val = dspState.graphicBands[idx] ?? 0;
              const pct = ((val + 15) / 30) * 100;
              return (
                <div key={freq} className="flex flex-col items-center select-none">
                  <span className="text-[10px] font-mono text-[var(--th-text-muted)] tabular-nums mb-1.5">
                    {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}
                  </span>

                  <div
                    onPointerDown={(e) => {
                      setPaintingGraphic(true);
                      const rect = e.currentTarget.getBoundingClientRect();
                      const norm = 1 - Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                      const nextDb = Number((norm * 30 - 15).toFixed(1));
                      onChange((p) => {
                        const copy = [...p.graphicBands];
                        copy[idx] = nextDb;
                        return { ...p, eqPresetName: 'Custom', graphicBands: copy };
                      });
                    }}
                    onPointerMove={(e) => {
                      if (!paintingGraphic) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const norm = 1 - Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                      const nextDb = Number((norm * 30 - 15).toFixed(1));
                      onChange((p) => {
                        const copy = [...p.graphicBands];
                        copy[idx] = nextDb;
                        return { ...p, eqPresetName: 'Custom', graphicBands: copy };
                      });
                    }}
                    onDoubleClick={() => {
                      onChange((p) => {
                        const copy = [...p.graphicBands];
                        copy[idx] = 0;
                        return { ...p, eqPresetName: 'Custom', graphicBands: copy };
                      });
                    }}
                    title={`${formatFreqLabel(freq)} Hz — double-click to reset`}
                    className="relative w-5 h-44 bg-[var(--th-bg)] border border-[var(--th-border)] rounded cursor-ns-resize overflow-hidden"
                  >
                    <div className="absolute left-0 right-0 top-1/2 h-px bg-[var(--th-border-strong)]" />

                    <div
                      className="absolute left-0.5 right-0.5 transition-none"
                      style={{
                        backgroundColor: 'var(--th-accent-soft)',
                        bottom: val >= 0 ? '50%' : `${pct}%`,
                        height: `${Math.abs(val / 30) * 100}%`,
                      }}
                    />

                    <div
                      className="absolute left-0 right-0 h-2 bg-[var(--th-accent)] rounded-sm -translate-y-1/2 shadow"
                      style={{ bottom: `${pct}%` }}
                    />
                  </div>

                  <span className="text-[10px] font-mono text-[var(--th-text-muted)] mt-2 -rotate-45 origin-top-left translate-x-1.5 whitespace-nowrap">
                    {formatFreqLabel(freq)}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-[var(--th-text-muted)] mt-6">
            Tip: Click and drag smoothly across all 32 faders to draw your EQ contour. Double-click any band to zero it.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div
            className="lg:col-span-5 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl divide-y divide-[var(--th-border)] overflow-hidden"
            style={{ boxShadow: 'var(--th-shadow)' }}
          >
            {dspState.parametricBands.map((band, idx) => {
              const isSelected = idx === selectedBandIdx;
              return (
                <div
                  key={band.id}
                  onClick={() => setSelectedBandIdx(idx)}
                  className={`px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[var(--th-surface-elevated)]'
                      : 'hover:bg-[var(--th-surface-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onChange((p) => ({
                          ...p,
                          parametricBands: p.parametricBands.map((b, i) =>
                            i === idx ? { ...b, enabled: !b.enabled } : b
                          ),
                        }));
                      }}
                      style={
                        band.enabled
                          ? {
                              backgroundColor: 'var(--th-accent)',
                              color: 'var(--th-accent-fg)',
                            }
                          : undefined
                      }
                      className={`w-6 h-6 rounded font-mono text-xs font-semibold ${
                        band.enabled
                          ? ''
                          : 'bg-[var(--th-bg)] text-[var(--th-text-muted)] border border-[var(--th-border)]'
                      }`}
                    >
                      {band.id}
                    </button>
                    <div>
                      <p className="text-xs font-mono text-[var(--th-text)] tabular-nums">
                        {band.frequency} Hz · Q {band.q.toFixed(2)}
                      </p>
                      <p className="text-[11px] text-[var(--th-text-muted)] capitalize">
                        {band.type}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      band.gain !== 0 ? 'text-[var(--th-accent)]' : 'text-[var(--th-text-muted)]'
                    }`}
                  >
                    {band.gain > 0 ? `+${band.gain.toFixed(1)}` : band.gain.toFixed(1)} dB
                  </span>
                </div>
              );
            })}
          </div>

          {activeParamBand && (
            <div
              className="lg:col-span-7 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-6"
              style={{ boxShadow: 'var(--th-shadow)' }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--th-text-bright)]">
                    Band {activeParamBand.id} Parametric Controls
                  </h3>
                  <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
                    Fine-tune center frequency, filter topology, gain, and resonance Q
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      parametricBands: p.parametricBands.map((b, i) =>
                        i === selectedBandIdx ? { ...b, enabled: !b.enabled } : b
                      ),
                    }))
                  }
                  style={
                    activeParamBand.enabled
                      ? {
                          backgroundColor: 'var(--th-accent-soft)',
                          color: 'var(--th-accent)',
                          borderColor: 'var(--th-accent-border)',
                        }
                      : undefined
                  }
                  className={`px-3 py-1.5 rounded text-xs font-mono border ${
                    activeParamBand.enabled
                      ? ''
                      : 'bg-[var(--th-bg)] text-[var(--th-text-muted)] border-[var(--th-border)]'
                  }`}
                >
                  {activeParamBand.enabled ? 'Band Enabled' : 'Band Bypassed'}
                </button>
              </div>

              <div>
                <label className="block text-xs text-[var(--th-text-muted)] mb-2">
                  Filter Topology
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      ['peaking', 'Peaking'],
                      ['lowshelf', 'Low Shelf'],
                      ['highshelf', 'High Shelf'],
                      ['notch', 'Notch'],
                      ['bandpass', 'Bandpass'],
                    ] as Array<[ParametricFilterType, string]>
                  ).map(([typeKey, label]) => (
                    <button
                      key={typeKey}
                      type="button"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          parametricPresetName: 'Custom',
                          parametricBands: p.parametricBands.map((b, i) =>
                            i === selectedBandIdx ? { ...b, type: typeKey } : b
                          ),
                        }))
                      }
                      style={
                        activeParamBand.type === typeKey
                          ? {
                              backgroundColor: 'var(--th-accent)',
                              color: 'var(--th-accent-fg)',
                              borderColor: 'var(--th-accent)',
                            }
                          : undefined
                      }
                      className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors ${
                        activeParamBand.type === typeKey
                          ? ''
                          : 'bg-[var(--th-bg)] text-[var(--th-text-secondary)] border-[var(--th-border)] hover:text-[var(--th-text-bright)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--th-text-secondary)]">Center Frequency</span>
                  <span className="font-mono text-[var(--th-accent)] tabular-nums">
                    {activeParamBand.frequency} Hz
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1000}
                  value={Math.round(
                    ((Math.log10(activeParamBand.frequency) - Math.log10(20)) /
                      (Math.log10(22000) - Math.log10(20))) *
                      1000
                  )}
                  onChange={(e) => {
                    const norm = Number(e.target.value) / 1000;
                    const freq = Math.round(
                      Math.pow(
                        10,
                        Math.log10(20) + norm * (Math.log10(22000) - Math.log10(20))
                      )
                    );
                    onChange((p) => ({
                      ...p,
                      parametricPresetName: 'Custom',
                      parametricBands: p.parametricBands.map((b, i) =>
                        i === selectedBandIdx ? { ...b, frequency: freq } : b
                      ),
                    }));
                  }}
                  className="w-full studio-slider"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--th-text-secondary)]">Gain</span>
                  <span className="font-mono text-[var(--th-accent)] tabular-nums">
                    {activeParamBand.gain > 0
                      ? `+${activeParamBand.gain.toFixed(1)}`
                      : activeParamBand.gain.toFixed(1)}{' '}
                    dB
                  </span>
                </div>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  step={0.1}
                  value={activeParamBand.gain}
                  onChange={(e) => {
                    const gain = Number(e.target.value);
                    onChange((p) => ({
                      ...p,
                      parametricPresetName: 'Custom',
                      parametricBands: p.parametricBands.map((b, i) =>
                        i === selectedBandIdx ? { ...b, gain } : b
                      ),
                    }));
                  }}
                  className="w-full studio-slider"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--th-text-secondary)]">Q Factor (Bandwidth)</span>
                  <span className="font-mono text-[var(--th-accent)] tabular-nums">
                    {activeParamBand.q.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={12}
                  step={0.05}
                  value={activeParamBand.q}
                  onChange={(e) => {
                    const q = Number(e.target.value);
                    onChange((p) => ({
                      ...p,
                      parametricPresetName: 'Custom',
                      parametricBands: p.parametricBands.map((b, i) =>
                        i === selectedBandIdx ? { ...b, q } : b
                      ),
                    }));
                  }}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
