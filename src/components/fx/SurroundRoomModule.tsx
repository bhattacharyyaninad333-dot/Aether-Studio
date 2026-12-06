import { useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { DspState, SpeakerRole, SurroundMode } from '@/src/types/audio';
import {
  SURROUND_5_1_SPEAKERS,
  SURROUND_7_1_SPEAKERS,
  SURROUND_PRESETS,
} from '@/src/data/presets';

interface SurroundRoomModuleProps {
  dspState: DspState;
  onChange: (updater: (prev: DspState) => DspState) => void;
}

const ROOM_SIZE = 380;
const CENTER = ROOM_SIZE / 2;
const MAX_DIST_M = 5.5;

function polarToXY(azimuthDeg: number, distanceM: number) {
  const rad = (azimuthDeg * Math.PI) / 180;
  const r = (Math.min(MAX_DIST_M, Math.max(0.5, distanceM)) / MAX_DIST_M) * (CENTER - 32);
  return {
    x: CENTER + Math.sin(rad) * r,
    y: CENTER - Math.cos(rad) * r,
  };
}

function xyToPolar(x: number, y: number) {
  const dx = x - CENTER;
  const dy = CENTER - y;
  const rPx = Math.sqrt(dx * dx + dy * dy);
  const maxR = CENTER - 32;
  const distanceM = Number(
    Math.max(0.5, Math.min(MAX_DIST_M, (rPx / maxR) * MAX_DIST_M)).toFixed(2)
  );
  const azimuthDeg = Math.round((Math.atan2(dx, dy) * 180) / Math.PI);
  return { azimuthDeg, distanceM };
}

export function SurroundRoomModule({
  dspState,
  onChange,
}: SurroundRoomModuleProps) {
  const sur = dspState.surround;
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<SpeakerRole>('L');
  const [draggingId, setDraggingId] = useState<SpeakerRole | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const switchMode = (mode: SurroundMode) => {
    onChange((p) => {
      if (mode === 'off') {
        return { ...p, surround: { ...p.surround, mode: 'off' } };
      }
      const nextSpeakers =
        mode === '5.1'
          ? SURROUND_5_1_SPEAKERS.map((s) => ({ ...s }))
          : SURROUND_7_1_SPEAKERS.map((s) => ({ ...s }));
      return {
        ...p,
        surround: {
          ...p.surround,
          mode,
          presetName:
            mode === '5.1' ? 'ITU-R BS.775 5.1 Standard' : 'Cinema 7.1 Wide Stage',
          speakers: nextSpeakers,
        },
      };
    });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * ROOM_SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * ROOM_SIZE;
    const { azimuthDeg, distanceM } = xyToPolar(x, y);

    onChange((p) => ({
      ...p,
      surround: {
        ...p.surround,
        presetName: 'Custom Room Layout',
        speakers: p.surround.speakers.map((s) =>
          s.id === draggingId ? { ...s, azimuthDeg, distanceM } : s
        ),
      },
    }));
  };

  const selectedSpeaker =
    sur.speakers.find((s) => s.id === selectedSpeakerId) ?? sur.speakers[0];
  const minDist = Math.min(...sur.speakers.map((s) => s.distanceM));

  return (
    <div className="space-y-6">
      <div
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div>
          <h2 className="text-base font-semibold text-[var(--th-text-bright)]">
            5.1 & 7.1 Virtual Surround Acoustic Stage
          </h2>
          <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
            Drag speakers on the room plot or dial exact azimuth angles and distances (with speed-of-sound delay alignment)
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-[var(--th-bg-secondary)] border border-[var(--th-border)] rounded-lg">
            {(
              [
                ['off', 'Stereo (Off)'],
                ['5.1', '5.1 Surround'],
                ['7.1', '7.1 Surround'],
              ] as Array<[SurroundMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                style={
                  sur.mode === m
                    ? {
                        backgroundColor: 'var(--th-accent)',
                        color: 'var(--th-accent-fg)',
                      }
                    : undefined
                }
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sur.mode === m
                    ? ''
                    : 'text-[var(--th-text-muted)] hover:text-[var(--th-text-bright)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={sur.presetName}
            onChange={(e) => {
              const found = SURROUND_PRESETS.find((pr) => pr.name === e.target.value);
              if (!found) return;
              onChange((p) => ({
                ...p,
                surround: {
                  ...p.surround,
                  mode: found.mode,
                  presetName: found.name,
                  ambienceLevel: found.ambienceLevel,
                  centerSpread: found.centerSpread,
                  lfeCrossoverHz: found.lfeCrossoverHz,
                  speakers: found.speakers.map((s) => ({ ...s })),
                },
              }));
            }}
            aria-label="Surround Room Preset"
            className="px-3 py-2 text-xs bg-[var(--th-bg-secondary)] border border-[var(--th-border-strong)] rounded-lg text-[var(--th-text)] focus:outline-none focus:border-[var(--th-accent)]"
          >
            {SURROUND_PRESETS.map((pr) => (
              <option key={pr.name} value={pr.name}>
                {pr.name}
              </option>
            ))}
            {sur.presetName === 'Custom Room Layout' && (
              <option value="Custom Room Layout">Custom Room Layout</option>
            )}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div
          className="xl:col-span-5 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 flex flex-col items-center"
          style={{ boxShadow: 'var(--th-shadow)' }}
        >
          <div className="w-full flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[var(--th-text-secondary)]">
              Interactive Speaker Placement
            </span>
            <span className="text-xs font-mono text-[var(--th-text-muted)]">
              {sur.mode === 'off' ? 'Bypassed' : `${sur.speakers.length} Channels Active`}
            </span>
          </div>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${ROOM_SIZE} ${ROOM_SIZE}`}
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDraggingId(null)}
            onPointerLeave={() => setDraggingId(null)}
            className="w-full max-w-[380px] aspect-square bg-[var(--th-bg)] border border-[var(--th-border)] rounded-xl select-none touch-none"
          >
            {[1, 2, 3, 4, 5].map((m) => {
              const r = (m / MAX_DIST_M) * (CENTER - 32);
              return (
                <g key={m}>
                  <circle
                    cx={CENTER}
                    cy={CENTER}
                    r={r}
                    fill="none"
                    stroke="var(--th-border)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={CENTER + 4}
                    y={CENTER - r + 10}
                    fill="var(--th-text-muted)"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {m}m
                  </text>
                </g>
              );
            })}

            <line
              x1={CENTER}
              y1={14}
              x2={CENTER}
              y2={ROOM_SIZE - 14}
              stroke="var(--th-border)"
            />
            <line
              x1={14}
              y1={CENTER}
              x2={ROOM_SIZE - 14}
              y2={CENTER}
              stroke="var(--th-border)"
            />

            <circle
              cx={CENTER}
              cy={CENTER}
              r={14}
              fill="var(--th-surface-elevated)"
              stroke="var(--th-border-strong)"
              strokeWidth="1.5"
            />
            <polygon
              points={`${CENTER},${CENTER - 8} ${CENTER - 5},${CENTER + 4} ${CENTER + 5},${CENTER + 4}`}
              fill="var(--th-text-secondary)"
            />

            {sur.speakers.map((spk) => {
              const pos = polarToXY(spk.azimuthDeg, spk.distanceM);
              const isSelected = spk.id === selectedSpeakerId;
              const isDimmed = sur.mode === 'off' || spk.muted;

              return (
                <g
                  key={spk.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedSpeakerId(spk.id);
                    setDraggingId(spk.id);
                  }}
                  className="cursor-grab active:cursor-grabbing"
                >
                  <line
                    x1={CENTER}
                    y1={CENTER}
                    x2={pos.x}
                    y2={pos.y}
                    stroke={
                      isDimmed
                        ? 'var(--th-border)'
                        : isSelected
                          ? 'var(--th-accent)'
                          : 'var(--th-accent-border)'
                    }
                    strokeWidth={isSelected ? '1.8' : '1'}
                  />
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isSelected ? 17 : 14}
                    fill={
                      isDimmed
                        ? 'var(--th-surface)'
                        : isSelected
                          ? 'var(--th-accent)'
                          : 'var(--th-surface-elevated)'
                    }
                    stroke={isDimmed ? 'var(--th-text-muted)' : 'var(--th-accent)'}
                    strokeWidth={isSelected ? '2' : '1.5'}
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 3.5}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                    fill={isSelected && !isDimmed ? 'var(--th-accent-fg)' : 'var(--th-text-bright)'}
                  >
                    {spk.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="xl:col-span-7 space-y-6">
          {selectedSpeaker && (
            <div
              className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 space-y-5"
              style={{ boxShadow: 'var(--th-shadow)' }}
            >
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--th-border)]">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--th-text-bright)]">
                    {selectedSpeaker.label} ({selectedSpeaker.id}) Calibration
                  </h3>
                  <p className="text-xs font-mono text-[var(--th-text-muted)] mt-0.5 tabular-nums">
                    Propagation Delay Compensation:{' '}
                    {(((selectedSpeaker.distanceM - minDist) / 343) * 1000).toFixed(2)} ms
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      surround: {
                        ...p.surround,
                        speakers: p.surround.speakers.map((s) =>
                          s.id === selectedSpeaker.id
                            ? { ...s, muted: !s.muted }
                            : s
                        ),
                      },
                    }))
                  }
                  className={`px-3 py-1.5 rounded-lg border text-xs font-mono inline-flex items-center gap-1.5 ${
                    selectedSpeaker.muted
                      ? 'border-red-500/40 text-red-400 bg-red-500/10'
                      : 'border-[var(--th-border)] text-[var(--th-text)] bg-[var(--th-bg)]'
                  }`}
                >
                  {selectedSpeaker.muted ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>MUTED</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>ACTIVE</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--th-text-secondary)]">Azimuth Angle</span>
                    <span className="font-mono text-[var(--th-accent)] tabular-nums">
                      {selectedSpeaker.azimuthDeg}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={selectedSpeaker.azimuthDeg}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        surround: {
                          ...p.surround,
                          presetName: 'Custom Room Layout',
                          speakers: p.surround.speakers.map((s) =>
                            s.id === selectedSpeaker.id
                              ? { ...s, azimuthDeg: Number(e.target.value) }
                              : s
                          ),
                        },
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--th-text-secondary)]">Listener Distance</span>
                    <span className="font-mono text-[var(--th-accent)] tabular-nums">
                      {selectedSpeaker.distanceM.toFixed(2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={5.5}
                    step={0.05}
                    value={selectedSpeaker.distanceM}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        surround: {
                          ...p.surround,
                          presetName: 'Custom Room Layout',
                          speakers: p.surround.speakers.map((s) =>
                            s.id === selectedSpeaker.id
                              ? { ...s, distanceM: Number(e.target.value) }
                              : s
                          ),
                        },
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--th-text-secondary)]">Channel Trim</span>
                    <span className="font-mono text-[var(--th-accent)] tabular-nums">
                      {selectedSpeaker.trimDb > 0
                        ? `+${selectedSpeaker.trimDb.toFixed(1)}`
                        : selectedSpeaker.trimDb.toFixed(1)}{' '}
                      dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={6}
                    step={0.2}
                    value={selectedSpeaker.trimDb}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        surround: {
                          ...p.surround,
                          speakers: p.surround.speakers.map((s) =>
                            s.id === selectedSpeaker.id
                              ? { ...s, trimDb: Number(e.target.value) }
                              : s
                          ),
                        },
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[var(--th-border)]">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--th-text-muted)]">Rear Ambience</span>
                    <span className="font-mono text-[var(--th-text)] tabular-nums">
                      {sur.ambienceLevel}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sur.ambienceLevel}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        surround: {
                          ...p.surround,
                          ambienceLevel: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--th-text-muted)]">Center Spread</span>
                    <span className="font-mono text-[var(--th-text)] tabular-nums">
                      {sur.centerSpread}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sur.centerSpread}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        surround: {
                          ...p.surround,
                          centerSpread: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--th-text-muted)]">LFE Low-Pass</span>
                    <span className="font-mono text-[var(--th-text)] tabular-nums">
                      {sur.lfeCrossoverHz} Hz
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={140}
                    step={5}
                    value={sur.lfeCrossoverHz}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        surround: {
                          ...p.surround,
                          lfeCrossoverHz: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </div>
          )}

          <div
            className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl overflow-hidden"
            style={{ boxShadow: 'var(--th-shadow)' }}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--th-border)] text-xs text-[var(--th-text-muted)]">
                  <th className="py-2.5 px-4">Channel</th>
                  <th className="py-2.5 px-3 text-right">Azimuth</th>
                  <th className="py-2.5 px-3 text-right">Distance</th>
                  <th className="py-2.5 px-3 text-right">Delay</th>
                  <th className="py-2.5 px-4 text-right">Trim</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--th-border)] text-xs font-mono tabular-nums">
                {sur.speakers.map((spk) => {
                  const isSelected = spk.id === selectedSpeakerId;
                  const delayMs = (((spk.distanceM - minDist) / 343) * 1000).toFixed(2);
                  return (
                    <tr
                      key={spk.id}
                      onClick={() => setSelectedSpeakerId(spk.id)}
                      style={isSelected ? { backgroundColor: 'var(--th-accent-soft)', color: 'var(--th-accent)' } : undefined}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? '' : 'hover:bg-[var(--th-surface-hover)] text-[var(--th-text)]'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-sans font-medium">
                        {spk.id} · <span className="text-[var(--th-text-muted)]">{spk.label}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right">{spk.azimuthDeg}°</td>
                      <td className="py-2.5 px-3 text-right">{spk.distanceM.toFixed(2)} m</td>
                      <td className="py-2.5 px-3 text-right">{delayMs} ms</td>
                      <td className="py-2.5 px-4 text-right">
                        {spk.trimDb > 0 ? `+${spk.trimDb.toFixed(1)}` : spk.trimDb.toFixed(1)} dB
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
