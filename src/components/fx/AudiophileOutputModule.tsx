import { useEffect, useState } from 'react';
import {
  AudioMeterSnapshot,
  BitDepthMode,
  ChannelAuditMode,
  CrossfeedMode,
  DspState,
  LimiterCeiling,
  OversamplingRate,
  TargetSampleRate,
} from '@/src/types/audio';
import { AUDIOPHILE_PROFILES } from '@/src/data/presets';
import { dspEngine } from '@/src/audio/dspEngine';

interface AudiophileOutputModuleProps {
  dspState: DspState;
  isPlaying: boolean;
  onChange: (updater: (prev: DspState) => DspState) => void;
}

export function AudiophileOutputModule({
  dspState,
  isPlaying,
  onChange,
}: AudiophileOutputModuleProps) {
  const au = dspState.audiophile;
  const [meters, setMeters] = useState<AudioMeterSnapshot | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMeters(dspEngine.getMeterSnapshot());
    }, 65);
    return () => clearInterval(id);
  }, [isPlaying]);

  const toPct = (db: number) => Math.max(0, Math.min(100, ((db + 60) / 60) * 100));

  return (
    <div className="space-y-6">
      {/* Audiophile Master Profiles */}
      <section
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-4"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div>
          <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
            Audiophile & Studio Mastering Presets
          </h2>
          <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
            Complete multi-stage signal profiles tuned for reference listening and audio engineering evaluation
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {AUDIOPHILE_PROFILES.map((profile) => {
            const isSelected = au.activeProfileId === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    ...profile.apply(prev),
                  }))
                }
                style={
                  isSelected
                    ? {
                        backgroundColor: 'var(--th-accent-soft)',
                        borderColor: 'var(--th-accent-border)',
                      }
                    : undefined
                }
                className={`p-5 rounded-xl border text-left transition-colors ${
                  isSelected
                    ? ''
                    : 'bg-[var(--th-bg)] border-[var(--th-border)] hover:border-[var(--th-border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--th-text-bright)]">
                    {profile.name}
                  </h3>
                  <span
                    className={`text-xs font-mono ${
                      isSelected ? 'text-[var(--th-accent)]' : 'text-[var(--th-text-muted)]'
                    }`}
                  >
                    {isSelected ? 'ACTIVE' : 'LOAD'}
                  </span>
                </div>
                <p className="text-xs font-mono text-[var(--th-text-secondary)] mt-1">
                  {profile.subtitle}
                </p>
                <p className="text-xs text-[var(--th-text-muted)] mt-2 leading-relaxed">
                  {profile.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section
          className="xl:col-span-8 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-6"
          style={{ boxShadow: 'var(--th-shadow)' }}
        >
          <div className="pb-4 border-b border-[var(--th-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
                Studio-Quality Output Engine
              </h2>
              <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
                Clocking, precision dithering, oversampling, true-peak ceiling, and engineering channel audit
              </p>
            </div>
            <span className="text-xs font-mono text-[var(--th-accent)] tabular-nums">
              Host DAC: {(dspEngine.getSampleRate() / 1000).toFixed(1)} kHz
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-xs text-[var(--th-text-secondary)]">
                Internal DSP Target Sample Rate
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {([44100, 48000, 88200, 96000, 192000] as TargetSampleRate[]).map(
                  (sr) => (
                    <button
                      key={sr}
                      type="button"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          audiophile: { ...p.audiophile, targetSampleRate: sr },
                        }))
                      }
                      style={
                        au.targetSampleRate === sr
                          ? {
                              backgroundColor: 'var(--th-accent)',
                              color: 'var(--th-accent-fg)',
                              borderColor: 'var(--th-accent)',
                            }
                          : undefined
                      }
                      className={`py-2 rounded-lg text-xs font-mono border transition-colors ${
                        au.targetSampleRate === sr
                          ? 'font-semibold'
                          : 'bg-[var(--th-bg)] text-[var(--th-text-secondary)] border-[var(--th-border)] hover:text-[var(--th-text-bright)]'
                      }`}
                    >
                      {sr / 1000}k
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-[var(--th-text-secondary)]">
                Bit Depth & Dither Topology
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(
                  [
                    ['16-tpdf', '16-bit TPDF'],
                    ['24-studio', '24-bit'],
                    ['32-float', '32-bit Float'],
                    ['64-reference', '64-bit Ref'],
                  ] as Array<[BitDepthMode, string]>
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        audiophile: { ...p.audiophile, bitDepthMode: mode },
                      }))
                    }
                    style={
                      au.bitDepthMode === mode
                        ? {
                            backgroundColor: 'var(--th-accent)',
                            color: 'var(--th-accent-fg)',
                            borderColor: 'var(--th-accent)',
                          }
                        : undefined
                    }
                    className={`py-2 px-2 rounded-lg text-xs font-mono border transition-colors whitespace-nowrap ${
                      au.bitDepthMode === mode
                        ? 'font-semibold'
                        : 'bg-[var(--th-bg)] text-[var(--th-text-secondary)] border-[var(--th-border)] hover:text-[var(--th-text-bright)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-xs text-[var(--th-text-secondary)]">
                Nonlinear Saturation Oversampling
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {([1, 2, 4, 8] as OversamplingRate[]).map((os) => (
                  <button
                    key={os}
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        audiophile: { ...p.audiophile, oversampling: os },
                      }))
                    }
                    style={
                      au.oversampling === os
                        ? {
                            backgroundColor: 'var(--th-accent)',
                            color: 'var(--th-accent-fg)',
                            borderColor: 'var(--th-accent)',
                          }
                        : undefined
                    }
                    className={`py-2 rounded-lg text-xs font-mono border transition-colors ${
                      au.oversampling === os
                        ? 'font-semibold'
                        : 'bg-[var(--th-bg)] text-[var(--th-text-secondary)] border-[var(--th-border)] hover:text-[var(--th-text-bright)]'
                    }`}
                  >
                    {os}x
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-[var(--th-text-secondary)]">
                  True-Peak Mastering Limiter Ceiling
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      audiophile: {
                        ...p.audiophile,
                        limiterEnabled: !p.audiophile.limiterEnabled,
                      },
                    }))
                  }
                  className={`text-xs font-mono ${
                    au.limiterEnabled ? 'text-[var(--th-accent)]' : 'text-[var(--th-text-muted)]'
                  }`}
                >
                  {au.limiterEnabled ? 'ENGAGED' : 'BYPASSED'}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {([-0.1, -0.3, -1.0, 0] as LimiterCeiling[]).map((ceil) => {
                  const active = au.limiterCeilingDb === ceil && au.limiterEnabled;
                  return (
                    <button
                      key={ceil}
                      type="button"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          audiophile: {
                            ...p.audiophile,
                            limiterEnabled: true,
                            limiterCeilingDb: ceil,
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
                      className={`py-2 rounded-lg text-xs font-mono border transition-colors ${
                        active
                          ? 'font-semibold'
                          : 'bg-[var(--th-bg)] text-[var(--th-text-secondary)] border-[var(--th-border)] hover:text-[var(--th-text-bright)]'
                      }`}
                    >
                      {ceil === 0 ? '0.0 dB' : `${ceil} dBTP`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-xs text-[var(--th-text-secondary)]">
                Engineering Channel Audit
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    ['stereo', 'Stereo'],
                    ['swap', 'Swap L↔R'],
                    ['mono', 'Mono Sum'],
                    ['side-only', 'Side (L-R)'],
                  ] as Array<[ChannelAuditMode, string]>
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        audiophile: { ...p.audiophile, channelAudit: mode },
                      }))
                    }
                    style={
                      au.channelAudit === mode
                        ? {
                            backgroundColor: 'var(--th-accent)',
                            color: 'var(--th-accent-fg)',
                            borderColor: 'var(--th-accent)',
                          }
                        : undefined
                    }
                    className={`py-2 px-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      au.channelAudit === mode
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
              <label className="block text-xs text-[var(--th-text-secondary)]">
                Binaural Headphone Crossfeed
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['off', 'Off'],
                    ['subtle', 'Subtle Natural'],
                    ['meier', 'Meier Studio'],
                  ] as Array<[CrossfeedMode, string]>
                ).map(([cf, label]) => (
                  <button
                    key={cf}
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        audiophile: { ...p.audiophile, crossfeed: cf },
                      }))
                    }
                    style={
                      au.crossfeed === cf
                        ? {
                            backgroundColor: 'var(--th-accent)',
                            color: 'var(--th-accent-fg)',
                            borderColor: 'var(--th-accent)',
                          }
                        : undefined
                    }
                    className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors ${
                      au.crossfeed === cf
                        ? ''
                        : 'bg-[var(--th-bg)] text-[var(--th-text-secondary)] border-[var(--th-border)] hover:text-[var(--th-text-bright)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-2 border-t border-[var(--th-border)] items-end">
            <div className="md:col-span-6 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--th-text-secondary)]">Input Headroom Trim (Pre-Amp)</span>
                <span className="font-mono text-[var(--th-accent)] tabular-nums">
                  {au.preampDb > 0 ? `+${au.preampDb.toFixed(1)}` : au.preampDb.toFixed(1)} dB
                </span>
              </div>
              <input
                type="range"
                min={-12}
                max={12}
                step={0.5}
                value={au.preampDb}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    audiophile: { ...p.audiophile, preampDb: Number(e.target.value) },
                  }))
                }
                className="w-full studio-slider"
              />
            </div>

            <div className="md:col-span-6 flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    audiophile: {
                      ...p.audiophile,
                      phaseInvertLeft: !p.audiophile.phaseInvertLeft,
                    },
                  }))
                }
                style={
                  au.phaseInvertLeft
                    ? {
                        borderColor: 'var(--th-accent)',
                        color: 'var(--th-accent)',
                        backgroundColor: 'var(--th-accent-soft)',
                      }
                    : undefined
                }
                className={`flex-1 py-2 px-3 rounded-lg border text-xs font-mono ${
                  au.phaseInvertLeft
                    ? ''
                    : 'border-[var(--th-border)] text-[var(--th-text-secondary)] bg-[var(--th-bg)]'
                }`}
              >
                Ø Invert L
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    audiophile: {
                      ...p.audiophile,
                      phaseInvertRight: !p.audiophile.phaseInvertRight,
                    },
                  }))
                }
                style={
                  au.phaseInvertRight
                    ? {
                        borderColor: 'var(--th-accent)',
                        color: 'var(--th-accent)',
                        backgroundColor: 'var(--th-accent-soft)',
                      }
                    : undefined
                }
                className={`flex-1 py-2 px-3 rounded-lg border text-xs font-mono ${
                  au.phaseInvertRight
                    ? ''
                    : 'border-[var(--th-border)] text-[var(--th-text-secondary)] bg-[var(--th-bg)]'
                }`}
              >
                Ø Invert R
              </button>
            </div>
          </div>
        </section>

        <section
          className="xl:col-span-4 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-5"
          style={{ boxShadow: 'var(--th-shadow)' }}
        >
          <div>
            <h3 className="text-sm font-semibold text-[var(--th-text-bright)]">
              Output Loudness & Phase Metering
            </h3>
            <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
              Measured post-limiter at master output stage
            </p>
          </div>

          <div className="space-y-3 bg-[var(--th-bg)] border border-[var(--th-border)] rounded-lg p-4">
            {[
              { label: 'L', rms: meters?.rmsL ?? -60, peak: meters?.peakL ?? -60 },
              { label: 'R', rms: meters?.rmsR ?? -60, peak: meters?.peakR ?? -60 },
            ].map((ch) => (
              <div key={ch.label} className="space-y-1">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <span className="text-[var(--th-text-muted)]">Channel {ch.label}</span>
                  <span className="text-[var(--th-text)]">
                    {ch.rms.toFixed(1)} dBFS (Pk {ch.peak.toFixed(1)})
                  </span>
                </div>
                <div className="h-2.5 bg-[var(--th-surface-elevated)] rounded overflow-hidden relative">
                  <div
                    className="h-full bg-[var(--th-accent)] transition-all duration-75"
                    style={{ width: `${toPct(ch.rms)}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[var(--th-text-bright)]"
                    style={{ left: `${toPct(ch.peak)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[var(--th-bg)] border border-[var(--th-border)] rounded-lg p-4">
              <p className="text-xs text-[var(--th-text-muted)]">Integrated Loudness</p>
              <p className="text-lg font-mono font-semibold text-[var(--th-text-bright)] mt-1 tabular-nums">
                {(meters?.lufsIntegrated ?? -60).toFixed(1)} LUFS
              </p>
            </div>
            <div className="bg-[var(--th-bg)] border border-[var(--th-border)] rounded-lg p-4">
              <p className="text-xs text-[var(--th-text-muted)]">Phase Correlation</p>
              <p className="text-lg font-mono font-semibold text-[var(--th-accent)] mt-1 tabular-nums">
                {(meters?.correlation ?? 1) >= 0 ? '+' : ''}
                {(meters?.correlation ?? 1).toFixed(2)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-mono text-[var(--th-text-muted)]">
              <span>-1.0 (Out of Phase)</span>
              <span>0</span>
              <span>+1.0 (Coherent)</span>
            </div>
            <div className="h-2 bg-[var(--th-bg)] border border-[var(--th-border)] rounded relative">
              <div className="absolute top-0 bottom-0 left-1/2 w-px bg-[var(--th-border-strong)]" />
              <div
                className="absolute top-0 bottom-0 w-2 bg-[var(--th-accent)] rounded-sm -translate-x-1/2 transition-all duration-75"
                style={{
                  left: `${(((meters?.correlation ?? 1) + 1) / 2) * 100}%`,
                }}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
