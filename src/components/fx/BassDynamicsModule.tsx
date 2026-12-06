import { CrossoverSlope, DspState, SubwooferType } from '@/src/types/audio';

interface BassDynamicsModuleProps {
  dspState: DspState;
  onChange: (updater: (prev: DspState) => DspState) => void;
}

const SUBWOOFER_TYPES: Array<{
  id: SubwooferType;
  label: string;
  desc: string;
}> = [
  { id: 'sealed', label: 'Sealed Box', desc: 'Tight transient accuracy, gentle 12 dB/oct roll-off' },
  { id: 'ported', label: 'Ported Reflex', desc: '+3.2 dB resonant weight around tuning frequency' },
  { id: 'bandpass', label: '4th-Order Bandpass', desc: 'Focused punchy chest slam' },
  { id: 'horn', label: 'Dual 18" Horn', desc: 'High-efficiency cinema sub pressure' },
  { id: 'planar', label: 'Studio Planar Sub', desc: 'Ultra-linear sub-bass extension' },
];

export function BassDynamicsModule({
  dspState,
  onChange,
}: BassDynamicsModuleProps) {
  const bt = dspState.bassTuner;
  const tube = dspState.bassTube;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Bass Tuner */}
      <section
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-6"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--th-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
              Precision Bass Tuner
            </h2>
            <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
              Low-frequency cut-off, resonant center selector, and acoustic subwoofer modeling
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange((p) => ({
                ...p,
                bassTuner: { ...p.bassTuner, enabled: !p.bassTuner.enabled },
              }))
            }
            style={
              bt.enabled
                ? {
                    backgroundColor: 'var(--th-accent)',
                    color: 'var(--th-accent-fg)',
                    borderColor: 'var(--th-accent)',
                  }
                : undefined
            }
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium border shrink-0 ${
              bt.enabled
                ? ''
                : 'bg-[var(--th-surface-elevated)] text-[var(--th-text-muted)] border-[var(--th-border-strong)]'
            }`}
          >
            {bt.enabled ? 'ACTIVE' : 'BYPASS'}
          </button>
        </div>

        <div className="space-y-2.5">
          <label className="block text-xs font-medium text-[var(--th-text-secondary)]">
            Subwoofer Enclosure Architecture
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SUBWOOFER_TYPES.map((sub) => {
              const active = bt.subwooferType === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      bassTuner: { ...p.bassTuner, subwooferType: sub.id },
                    }))
                  }
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--th-accent-soft)',
                          borderColor: 'var(--th-accent-border)',
                        }
                      : undefined
                  }
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    active
                      ? 'text-[var(--th-text-bright)]'
                      : 'bg-[var(--th-bg)] border-[var(--th-border)] text-[var(--th-text-secondary)] hover:border-[var(--th-border-strong)]'
                  }`}
                >
                  <p className="text-xs font-semibold">{sub.label}</p>
                  <p className="text-[11px] text-[var(--th-text-muted)] mt-0.5">{sub.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Frequency Cut-Off (Shelf / Crossover)</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {bt.cutoffFreq} Hz
            </span>
          </div>
          <input
            type="range"
            min={30}
            max={250}
            step={1}
            value={bt.cutoffFreq}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                bassTuner: { ...p.bassTuner, cutoffFreq: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Center Frequency Selector (Tuning Peak)</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {bt.centerFreq} Hz
            </span>
          </div>
          <input
            type="range"
            min={20}
            max={160}
            step={1}
            value={bt.centerFreq}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                bassTuner: { ...p.bassTuner, centerFreq: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
          <div className="flex gap-1.5 pt-1">
            {[28, 40, 55, 75, 100].map((hz) => (
              <button
                key={hz}
                type="button"
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    bassTuner: { ...p.bassTuner, centerFreq: hz },
                  }))
                }
                style={
                  bt.centerFreq === hz
                    ? {
                        borderColor: 'var(--th-accent)',
                        color: 'var(--th-accent)',
                        backgroundColor: 'var(--th-accent-soft)',
                      }
                    : undefined
                }
                className={`px-2.5 py-1 rounded text-[11px] font-mono border ${
                  bt.centerFreq === hz
                    ? ''
                    : 'border-[var(--th-border)] text-[var(--th-text-muted)] hover:text-[var(--th-text-bright)]'
                }`}
              >
                {hz} Hz
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-8 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Subwoofer Drive Gain</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                +{bt.gainDb.toFixed(1)} dB
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              step={0.2}
              value={bt.gainDb}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  bassTuner: { ...p.bassTuner, gainDb: Number(e.target.value) },
                }))
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="sm:col-span-4">
            <button
              type="button"
              onClick={() =>
                onChange((p) => ({
                  ...p,
                  bassTuner: { ...p.bassTuner, phaseInvert: !p.bassTuner.phaseInvert },
                }))
              }
              style={
                bt.phaseInvert
                  ? {
                      borderColor: 'var(--th-accent)',
                      color: 'var(--th-accent)',
                      backgroundColor: 'var(--th-accent-soft)',
                    }
                  : undefined
              }
              className={`w-full py-2 px-3 rounded-lg border text-xs font-mono transition-colors ${
                bt.phaseInvert
                  ? ''
                  : 'border-[var(--th-border)] text-[var(--th-text-secondary)] bg-[var(--th-bg)]'
              }`}
            >
              Phase: {bt.phaseInvert ? '180° INV' : '0° NORM'}
            </button>
          </div>
        </div>
      </section>

      {/* Bass Tube Effect */}
      <section
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-6"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--th-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
              Bass Tube Effect & Crossover
            </h2>
            <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
              Band-limited parallel triode saturation with subsonic filter, slope, and bias control
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange((p) => ({
                ...p,
                bassTube: { ...p.bassTube, enabled: !p.bassTube.enabled },
              }))
            }
            style={
              tube.enabled
                ? {
                    backgroundColor: 'var(--th-accent)',
                    color: 'var(--th-accent-fg)',
                    borderColor: 'var(--th-accent)',
                  }
                : undefined
            }
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium border shrink-0 ${
              tube.enabled
                ? ''
                : 'bg-[var(--th-surface-elevated)] text-[var(--th-text-muted)] border-[var(--th-border-strong)]'
            }`}
          >
            {tube.enabled ? 'ACTIVE' : 'BYPASS'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Subsonic HPF</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {tube.highPassFreq} Hz
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={55}
              step={1}
              value={tube.highPassFreq}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  bassTube: { ...p.bassTube, highPassFreq: Number(e.target.value) },
                }))
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Crossover LPF</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {tube.lowPassFreq} Hz
              </span>
            </div>
            <input
              type="range"
              min={40}
              max={220}
              step={1}
              value={tube.lowPassFreq}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  bassTube: { ...p.bassTube, lowPassFreq: Number(e.target.value) },
                }))
              }
              className="w-full studio-slider"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs text-[var(--th-text-secondary)]">
            Linkwitz / Butterworth Crossover Slope
          </label>
          <div className="grid grid-cols-3 gap-2">
            {([12, 24, 48] as CrossoverSlope[]).map((slope) => (
              <button
                key={slope}
                type="button"
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    bassTube: { ...p.bassTube, slope },
                  }))
                }
                style={
                  tube.slope === slope
                    ? {
                        backgroundColor: 'var(--th-accent)',
                        color: 'var(--th-accent-fg)',
                        borderColor: 'var(--th-accent)',
                      }
                    : undefined
                }
                className={`py-2 rounded-lg text-xs font-mono border transition-colors ${
                  tube.slope === slope
                    ? 'font-semibold'
                    : 'bg-[var(--th-bg)] text-[var(--th-text-secondary)] border-[var(--th-border)] hover:text-[var(--th-text-bright)]'
                }`}
              >
                {slope} dB/oct
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Triode Drive / Warmth</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {tube.warmth}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={tube.warmth}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  bassTube: { ...p.bassTube, warmth: Number(e.target.value) },
                }))
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Tube Grid Bias (Even/Odd)</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {tube.tubeBias > 0 ? `+${tube.tubeBias.toFixed(2)}` : tube.tubeBias.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.05}
              value={tube.tubeBias}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  bassTube: { ...p.bassTube, tubeBias: Number(e.target.value) },
                }))
              }
              className="w-full studio-slider"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Tube Resonance</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {tube.resonance}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={tube.resonance}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  bassTube: { ...p.bassTube, resonance: Number(e.target.value) },
                }))
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Wet/Dry Mix</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {tube.mix}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={tube.mix}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  bassTube: { ...p.bassTube, mix: Number(e.target.value) },
                }))
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--th-text-secondary)]">Tube Trim</span>
              <span className="font-mono text-[var(--th-accent)] tabular-nums">
                {tube.outputDb > 0 ? `+${tube.outputDb.toFixed(1)}` : tube.outputDb.toFixed(1)} dB
              </span>
            </div>
            <input
              type="range"
              min={-6}
              max={6}
              step={0.2}
              value={tube.outputDb}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  bassTube: { ...p.bassTube, outputDb: Number(e.target.value) },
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
