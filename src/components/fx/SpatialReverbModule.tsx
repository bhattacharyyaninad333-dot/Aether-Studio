import { DspState } from '@/src/types/audio';
import { REVERB_PRESETS } from '@/src/data/presets';

interface SpatialReverbModuleProps {
  dspState: DspState;
  onChange: (updater: (prev: DspState) => DspState) => void;
}

export function SpatialReverbModule({
  dspState,
  onChange,
}: SpatialReverbModuleProps) {
  const se = dspState.stereoEnhancer;
  const rev = dspState.reverb;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Stereo Enhancer */}
      <section
        className="xl:col-span-5 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-6"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--th-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
              Stereo Enhancer (M/S Matrix)
            </h2>
            <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
              Mid/Side soundstage width, Haas micro-delay spread, and phase-locked bass mono anchor
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange((p) => ({
                ...p,
                stereoEnhancer: {
                  ...p.stereoEnhancer,
                  enabled: !p.stereoEnhancer.enabled,
                },
              }))
            }
            style={
              se.enabled
                ? {
                    backgroundColor: 'var(--th-accent)',
                    color: 'var(--th-accent-fg)',
                    borderColor: 'var(--th-accent)',
                  }
                : undefined
            }
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium border shrink-0 ${
              se.enabled
                ? ''
                : 'bg-[var(--th-surface-elevated)] text-[var(--th-text-muted)] border-[var(--th-border-strong)]'
            }`}
          >
            {se.enabled ? 'ACTIVE' : 'BYPASS'}
          </button>
        </div>

        <div className="bg-[var(--th-bg)] border border-[var(--th-border)] rounded-lg p-4 flex flex-col items-center">
          <svg viewBox="0 0 240 100" className="w-full max-w-[260px] h-24">
            <path
              d="M 20 88 A 100 78 0 0 1 220 88"
              fill="none"
              stroke="var(--th-border-strong)"
              strokeWidth="1.5"
            />
            {(() => {
              const halfSpan = Math.min(96, (se.width / 200) * 96);
              const leftX = 120 - halfSpan;
              const rightX = 120 + halfSpan;
              return (
                <>
                  <path
                    d={`M 120 90 L ${leftX} 24 A ${halfSpan} 60 0 0 1 ${rightX} 24 Z`}
                    fill={se.enabled ? 'var(--th-accent-soft)' : 'var(--th-surface-hover)'}
                    stroke={se.enabled ? 'var(--th-accent)' : 'var(--th-text-muted)'}
                    strokeWidth="1.5"
                  />
                  <circle cx={120} cy={90} r={4} fill="var(--th-text-bright)" />
                </>
              );
            })()}
          </svg>
          <span className="text-xs font-mono text-[var(--th-text-muted)] tabular-nums">
            Soundstage Width: {se.width}%
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Stereo Width (0% Mono – 200% Wide)</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {se.width}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={200}
            step={1}
            value={se.width}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                stereoEnhancer: { ...p.stereoEnhancer, width: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Haas Micro-Delay Spread</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {se.haasSpreadMs.toFixed(1)} ms
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={25}
            step={0.5}
            value={se.haasSpreadMs}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                stereoEnhancer: {
                  ...p.stereoEnhancer,
                  haasSpreadMs: Number(e.target.value),
                },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="pt-2 border-t border-[var(--th-border)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[var(--th-text-secondary)]">
              Bass Mono Anchor (Low-End Phase Coherence)
            </span>
            <button
              type="button"
              onClick={() =>
                onChange((p) => ({
                  ...p,
                  stereoEnhancer: {
                    ...p.stereoEnhancer,
                    bassMonoEnabled: !p.stereoEnhancer.bassMonoEnabled,
                  },
                }))
              }
              style={
                se.bassMonoEnabled
                  ? {
                      borderColor: 'var(--th-accent-border)',
                      color: 'var(--th-accent)',
                      backgroundColor: 'var(--th-accent-soft)',
                    }
                  : undefined
              }
              className={`px-2.5 py-1 rounded text-xs font-mono border ${
                se.bassMonoEnabled
                  ? ''
                  : 'border-[var(--th-border)] text-[var(--th-text-muted)]'
              }`}
            >
              {se.bassMonoEnabled ? 'LOCKED' : 'OFF'}
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-muted)]">Anchor Crossover</span>
              <span className="font-mono text-[var(--th-text)] tabular-nums">
                {se.bassMonoFreq} Hz
              </span>
            </div>
            <input
              type="range"
              min={40}
              max={200}
              step={5}
              value={se.bassMonoFreq}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  stereoEnhancer: {
                    ...p.stereoEnhancer,
                    bassMonoFreq: Number(e.target.value),
                  },
                }))
              }
              className="w-full studio-slider"
            />
          </div>
        </div>
      </section>

      {/* Convolution Reverb */}
      <section
        className="xl:col-span-7 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-6"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--th-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
              Acoustic Convolution Reverb
            </h2>
            <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
              Synthesized stereo impulse responses with manual decay, pre-delay, damping, and early reflections
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange((p) => ({
                ...p,
                reverb: { ...p.reverb, enabled: !p.reverb.enabled },
              }))
            }
            style={
              rev.enabled
                ? {
                    backgroundColor: 'var(--th-accent)',
                    color: 'var(--th-accent-fg)',
                    borderColor: 'var(--th-accent)',
                  }
                : undefined
            }
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium border shrink-0 ${
              rev.enabled
                ? ''
                : 'bg-[var(--th-surface-elevated)] text-[var(--th-text-muted)] border-[var(--th-border-strong)]'
            }`}
          >
            {rev.enabled ? 'ACTIVE' : 'BYPASS'}
          </button>
        </div>

        <div className="space-y-2">
          <label className="block text-xs text-[var(--th-text-secondary)]">Room Presets</label>
          <div className="flex flex-wrap gap-2">
            {REVERB_PRESETS.map((preset) => {
              const active = rev.presetName === preset.name;
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      reverb: {
                        enabled: true,
                        presetName: preset.name,
                        roomSizeSec: preset.roomSizeSec,
                        preDelayMs: preset.preDelayMs,
                        hfDampingHz: preset.hfDampingHz,
                        earlyReflections: preset.earlyReflections,
                        diffusion: preset.diffusion,
                        wetMix: preset.wetMix,
                      },
                    }))
                  }
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--th-accent)',
                          color: 'var(--th-accent-fg)',
                          borderColor: 'var(--th-accent)',
                        }
                      : undefined
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    active
                      ? ''
                      : 'bg-[var(--th-bg)] text-[var(--th-text-secondary)] border-[var(--th-border)] hover:text-[var(--th-text-bright)]'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Room Size / Decay (RT60)</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {rev.roomSizeSec.toFixed(2)} s
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={6.0}
              step={0.05}
              value={rev.roomSizeSec}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  reverb: {
                    ...p.reverb,
                    presetName: 'Custom',
                    roomSizeSec: Number(e.target.value),
                  },
                }))
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Pre-Delay</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {rev.preDelayMs} ms
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={120}
              step={1}
              value={rev.preDelayMs}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  reverb: {
                    ...p.reverb,
                    presetName: 'Custom',
                    preDelayMs: Number(e.target.value),
                  },
                }))
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">HF Damping Roll-off</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {(rev.hfDampingHz / 1000).toFixed(1)} kHz
              </span>
            </div>
            <input
              type="range"
              min={1000}
              max={18000}
              step={100}
              value={rev.hfDampingHz}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  reverb: {
                    ...p.reverb,
                    presetName: 'Custom',
                    hfDampingHz: Number(e.target.value),
                  },
                }))
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Early Reflections</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {rev.earlyReflections}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={rev.earlyReflections}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  reverb: {
                    ...p.reverb,
                    presetName: 'Custom',
                    earlyReflections: Number(e.target.value),
                  },
                }))
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Tail Diffusion</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {rev.diffusion}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={rev.diffusion}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  reverb: {
                    ...p.reverb,
                    presetName: 'Custom',
                    diffusion: Number(e.target.value),
                  },
                }))
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Wet / Dry Mix</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {rev.wetMix}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={rev.wetMix}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  reverb: {
                    ...p.reverb,
                    presetName: 'Custom',
                    wetMix: Number(e.target.value),
                  },
                }))
              }
              className="w-full studio-slider"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
