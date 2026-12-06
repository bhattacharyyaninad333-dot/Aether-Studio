import { useState } from 'react';
import { Power, RotateCcw } from 'lucide-react';
import { DspState, FxSubTab } from '@/src/types/audio';
import { INITIAL_DSP_STATE } from '@/src/data/presets';
import { EqualizerModule } from '@/src/components/fx/EqualizerModule';
import { BassDynamicsModule } from '@/src/components/fx/BassDynamicsModule';
import { VocalClarityModule } from '@/src/components/fx/VocalClarityModule';
import { SpatialReverbModule } from '@/src/components/fx/SpatialReverbModule';
import { SurroundRoomModule } from '@/src/components/fx/SurroundRoomModule';
import { AudiophileOutputModule } from '@/src/components/fx/AudiophileOutputModule';

interface FxStudioViewProps {
  dspState: DspState;
  isPlaying: boolean;
  onChange: (updater: (prev: DspState) => DspState) => void;
}

const FX_TABS: Array<{ id: FxSubTab; label: string }> = [
  { id: 'equalizer', label: '32-Band EQ' },
  { id: 'bass-dynamics', label: 'Bass Tuner & Tube' },
  { id: 'vocal-clarity', label: 'Voice · Mid · Clarity' },
  { id: 'spatial-reverb', label: 'Stereo & Reverb' },
  { id: 'surround', label: '5.1 / 7.1 Surround' },
  { id: 'audiophile-output', label: 'Audiophile & Studio Output' },
];

export function FxStudioView({
  dspState,
  isPlaying,
  onChange,
}: FxStudioViewProps) {
  const [activeTab, setActiveTab] = useState<FxSubTab>('equalizer');

  return (
    <div className="space-y-6">
      {/* Global DSP Rack Control Bar */}
      <div
        className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-4"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0">
          {FX_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--th-accent)',
                        color: 'var(--th-accent-fg)',
                      }
                    : undefined
                }
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'font-semibold'
                    : 'text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] hover:bg-[var(--th-surface-hover)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              onChange((p) => ({ ...p, masterBypass: !p.masterBypass }))
            }
            style={
              !dspState.masterBypass
                ? {
                    borderColor: 'var(--th-accent-border)',
                    backgroundColor: 'var(--th-accent-soft)',
                    color: 'var(--th-accent)',
                  }
                : undefined
            }
            className={`px-3.5 py-2 rounded-lg border text-xs font-mono inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
              dspState.masterBypass
                ? 'border-[var(--th-border-strong)] bg-[var(--th-surface-elevated)] text-[var(--th-text-muted)]'
                : ''
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{dspState.masterBypass ? 'DSP BYPASSED' : 'DSP ENGAGED'}</span>
          </button>

          <button
            type="button"
            onClick={() => onChange(() => INITIAL_DSP_STATE)}
            className="px-3.5 py-2 rounded-lg border border-[var(--th-border)] text-xs text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Rack</span>
          </button>
        </div>
      </div>

      {/* Active FX Module */}
      {activeTab === 'equalizer' && (
        <EqualizerModule dspState={dspState} onChange={onChange} />
      )}
      {activeTab === 'bass-dynamics' && (
        <BassDynamicsModule dspState={dspState} onChange={onChange} />
      )}
      {activeTab === 'vocal-clarity' && (
        <VocalClarityModule dspState={dspState} onChange={onChange} />
      )}
      {activeTab === 'spatial-reverb' && (
        <SpatialReverbModule dspState={dspState} onChange={onChange} />
      )}
      {activeTab === 'surround' && (
        <SurroundRoomModule dspState={dspState} onChange={onChange} />
      )}
      {activeTab === 'audiophile-output' && (
        <AudiophileOutputModule
          dspState={dspState}
          isPlaying={isPlaying}
          onChange={onChange}
        />
      )}
    </div>
  );
}
