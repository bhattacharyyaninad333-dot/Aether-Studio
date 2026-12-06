import { DspState } from '@/src/types/audio';

interface VocalClarityModuleProps {
  dspState: DspState;
  onChange: (updater: (prev: DspState) => DspState) => void;
}

export function VocalClarityModule({
  dspState,
  onChange,
}: VocalClarityModuleProps) {
  const vt = dspState.voiceThickener;
  const me = dspState.midEnhancer;
  const ce = dspState.clarityEnhancer;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Voice Thickener */}
      <section
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-5"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--th-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
              Voice Thickener
            </h2>
            <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
              Chest formant warmth, harmonic saturation, and subtle vocal micro-doubling
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange((p) => ({
                ...p,
                voiceThickener: {
                  ...p.voiceThickener,
                  enabled: !p.voiceThickener.enabled,
                },
              }))
            }
            style={
              vt.enabled
                ? {
                    backgroundColor: 'var(--th-accent)',
                    color: 'var(--th-accent-fg)',
                    borderColor: 'var(--th-accent)',
                  }
                : undefined
            }
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium border shrink-0 ${
              vt.enabled
                ? ''
                : 'bg-[var(--th-surface-elevated)] text-[var(--th-text-muted)] border-[var(--th-border-strong)]'
            }`}
          >
            {vt.enabled ? 'ACTIVE' : 'BYPASS'}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Thickness Amount</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {vt.amount}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={vt.amount}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                voiceThickener: { ...p.voiceThickener, amount: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Chest Formant Frequency</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {vt.bodyFreq} Hz
            </span>
          </div>
          <input
            type="range"
            min={120}
            max={340}
            step={2}
            value={vt.bodyFreq}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                voiceThickener: { ...p.voiceThickener, bodyFreq: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Micro-Doubler Delay</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {vt.doublerMs} ms
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={20}
            step={0.5}
            value={vt.doublerMs}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                voiceThickener: { ...p.voiceThickener, doublerMs: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Harmonic Density</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {vt.harmonics}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={vt.harmonics}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                voiceThickener: { ...p.voiceThickener, harmonics: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>
      </section>

      {/* Mid Enhancer */}
      <section
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-5"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--th-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
              Mid Enhancer
            </h2>
            <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
              Variable-Q midrange presence contour for acoustic instruments and vocals
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange((p) => ({
                ...p,
                midEnhancer: { ...p.midEnhancer, enabled: !p.midEnhancer.enabled },
              }))
            }
            style={
              me.enabled
                ? {
                    backgroundColor: 'var(--th-accent)',
                    color: 'var(--th-accent-fg)',
                    borderColor: 'var(--th-accent)',
                  }
                : undefined
            }
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium border shrink-0 ${
              me.enabled
                ? ''
                : 'bg-[var(--th-surface-elevated)] text-[var(--th-text-muted)] border-[var(--th-border-strong)]'
            }`}
          >
            {me.enabled ? 'ACTIVE' : 'BYPASS'}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Midrange Contour Gain</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {me.gainDb > 0 ? `+${me.gainDb.toFixed(1)}` : me.gainDb.toFixed(1)} dB
            </span>
          </div>
          <input
            type="range"
            min={-6}
            max={9}
            step={0.1}
            value={me.gainDb}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                midEnhancer: { ...p.midEnhancer, gainDb: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Focus Frequency</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {me.focusFreq} Hz
            </span>
          </div>
          <input
            type="range"
            min={500}
            max={3000}
            step={25}
            value={me.focusFreq}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                midEnhancer: { ...p.midEnhancer, focusFreq: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Filter Q Width</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {me.q.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0.4}
            max={4.0}
            step={0.05}
            value={me.q}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                midEnhancer: { ...p.midEnhancer, q: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Center Channel Focus</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {me.centerFocus}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={me.centerFocus}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                midEnhancer: { ...p.midEnhancer, centerFocus: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>
      </section>

      {/* Clarity Enhancer */}
      <section
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-5"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--th-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
              Clarity Enhancer
            </h2>
            <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
              High-frequency air shelf paired with dynamic transient harmonic exciter
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange((p) => ({
                ...p,
                clarityEnhancer: {
                  ...p.clarityEnhancer,
                  enabled: !p.clarityEnhancer.enabled,
                },
              }))
            }
            style={
              ce.enabled
                ? {
                    backgroundColor: 'var(--th-accent)',
                    color: 'var(--th-accent-fg)',
                    borderColor: 'var(--th-accent)',
                  }
                : undefined
            }
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium border shrink-0 ${
              ce.enabled
                ? ''
                : 'bg-[var(--th-surface-elevated)] text-[var(--th-text-muted)] border-[var(--th-border-strong)]'
            }`}
          >
            {ce.enabled ? 'ACTIVE' : 'BYPASS'}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Clarity & Air Amount</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {ce.amount}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={ce.amount}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                clarityEnhancer: { ...p.clarityEnhancer, amount: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Air Shelf Corner</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {(ce.airFreq / 1000).toFixed(1)} kHz
            </span>
          </div>
          <input
            type="range"
            min={3500}
            max={14000}
            step={100}
            value={ce.airFreq}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                clarityEnhancer: { ...p.clarityEnhancer, airFreq: Number(e.target.value) },
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--th-text-secondary)]">Harmonic Exciter</span>
            <span className="font-mono text-[var(--th-accent)] tabular-nums">
              {ce.harmonicExciter}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={ce.harmonicExciter}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                clarityEnhancer: {
                  ...p.clarityEnhancer,
                  harmonicExciter: Number(e.target.value),
                },
              }))
            }
            className="w-full studio-slider"
          />
        </div>
      </section>
    </div>
  );
}
