import { useEffect, useState } from 'react';
import {
  Disc3,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Upload,
} from 'lucide-react';
import { DspState, Track } from '@/src/types/audio';
import { formatDuration } from '@/src/data/library';
import { SpectrumAnalyzer } from '@/src/components/SpectrumAnalyzer';
import { ArtworkOrVinylThumb } from '@/src/components/ArtworkOrVinylThumb';

interface NowPlayingViewProps {
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeatMode: 'off' | 'all' | 'one';
  dspState: DspState;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (sec: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSelectTrack: (track: Track) => void;
  onOpenFx: () => void;
  onImportAudio?: () => void;
}

export function NowPlayingView({
  currentTrack,
  queue,
  isPlaying,
  currentTime,
  duration,
  shuffle,
  repeatMode,
  dspState,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onSelectTrack,
  onOpenFx,
  onImportAudio,
}: NowPlayingViewProps) {
  const rawCover = currentTrack?.coverArt?.trim() ?? '';
  const [artFailed, setArtFailed] = useState(false);

  useEffect(() => {
    setArtFailed(false);
  }, [currentTrack?.id, rawCover]);

  const hasArtwork = Boolean(rawCover) && !artFailed;

  if (!currentTrack) {
    return (
      <div
        className="relative overflow-hidden bg-[var(--th-stage-bg)] border border-[var(--th-border)] rounded-2xl px-6 py-16 sm:py-24 text-center flex flex-col items-center justify-center"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 38%, var(--th-stage-glow-primary) 0%, transparent 56%)',
          }}
        />
        <div className="relative z-10 flex flex-col items-center max-w-md">
          <div
            className="w-32 h-32 sm:w-40 sm:h-40 rounded-full relative flex items-center justify-center mb-6"
            style={{
              backgroundColor: '#0A0B0E',
              backgroundImage: [
                'radial-gradient(circle at center, transparent 66%, var(--th-stage-glow-rim) 70%, rgba(10,11,14,0.95) 72%)',
                'repeating-radial-gradient(circle at center, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, rgba(8,9,12,0.94) 1.5px, rgba(16,18,24,0.94) 3px)',
              ].join(', '),
              boxShadow:
                '0 18px 42px rgba(0,0,0,0.45), inset 0 0 0 1px var(--th-stage-glow-rim)',
            }}
          >
            <div
              className="w-[34%] h-[34%] rounded-full flex items-center justify-center border border-white/15"
              style={{
                backgroundColor: 'var(--th-surface-elevated)',
                boxShadow: 'inset 0 0 0 2px var(--th-accent-border)',
              }}
            >
              <Disc3 className="w-4 h-4 text-[var(--th-accent)]" />
            </div>
          </div>

          <h2 className="font-display text-xl font-semibold text-[var(--th-text-bright)]">
            Turntable Ready
          </h2>
          <p className="text-sm text-[var(--th-text-secondary)] mt-1.5">
            Import local FLAC, WAV, MP3, M4A, or OGG files to load album artwork and play through the studio DSP chain.
          </p>
          {onImportAudio && (
            <button
              type="button"
              onClick={onImportAudio}
              style={{
                backgroundColor: 'var(--th-accent)',
                color: 'var(--th-accent-fg)',
              }}
              className="mt-6 px-5 py-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 hover:brightness-110 transition-all whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>Import Audio</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const activeProcessors: string[] = [];
  if (!dspState.masterBypass) {
    if (dspState.eqEnabled)
      activeProcessors.push(
        dspState.eqMode === 'graphic' ? '32-Band Graphic EQ' : '8-Band Parametric EQ'
      );
    if (dspState.bassTuner.enabled) activeProcessors.push('Bass Tuner');
    if (dspState.bassTube.enabled) activeProcessors.push('Bass Tube');
    if (dspState.stereoEnhancer.enabled) activeProcessors.push('Stereo Enhancer');
    if (dspState.reverb.enabled) activeProcessors.push(`Reverb (${dspState.reverb.presetName})`);
    if (dspState.voiceThickener.enabled) activeProcessors.push('Voice Thickener');
    if (dspState.midEnhancer.enabled) activeProcessors.push('Mid Enhancer');
    if (dspState.clarityEnhancer.enabled) activeProcessors.push('Clarity');
    if (dspState.surround.mode !== 'off')
      activeProcessors.push(`Surround ${dspState.surround.mode}`);
  }

  const upcoming = queue
    .filter((t) => t.id !== currentTrack.id)
    .slice(0, 8);

  const safeDuration = Math.max(1, duration);
  const clampedTime = Math.min(currentTime, safeDuration);
  const remaining = Math.max(0, safeDuration - clampedTime);
  const progressPct = Math.min(100, Math.max(0, (clampedTime / safeDuration) * 100));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      {/* Cinematic Luxury Vinyl & Album Artwork Listening Stage */}
      <div
        className="xl:col-span-8 relative overflow-hidden bg-[var(--th-stage-bg)] border border-[var(--th-border)] rounded-2xl p-6 sm:p-10 md:p-12 transition-colors"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        {/* Theme-Adapted Directional Studio Lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: [
              'radial-gradient(circle at 38% 34%, var(--th-stage-glow-primary) 0%, transparent 50%)',
              'radial-gradient(circle at 68% 36%, var(--th-stage-glow-rim) 0%, transparent 58%)',
              'linear-gradient(128deg, transparent 36%, var(--th-stage-spotlight) 56%, transparent 76%)',
            ].join(', '),
          }}
        />

        <div className="relative z-10 flex flex-col items-center">
          {/* Central Hero Media Stage:
              - With Artwork: Square original-aspect-ratio sleeve (z-20) + 45–50% exposed spinning vinyl (z-10)
              - Without Artwork: Continuous spinning 3D vinyl record centered as primary hero with custom center label */}
          <div className="w-full flex justify-center py-2 sm:py-4">
            <div className="relative flex items-center w-[290px] sm:w-[396px] md:w-[448px] h-[206px] sm:h-[276px] md:h-[314px]">
              {/* Theme-Matched Ambient Rim Halo */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full transition-all duration-500 ease-out ${
                  hasArtwork
                    ? 'right-[2px] w-[192px] h-[192px] sm:w-[260px] sm:h-[260px] md:w-[298px] md:h-[298px]'
                    : 'left-1/2 -translate-x-1/2 w-[206px] h-[206px] sm:w-[274px] sm:h-[274px] md:w-[310px] md:h-[310px]'
                }`}
                style={{
                  boxShadow:
                    '0 0 54px var(--th-stage-glow-rim), 0 0 92px var(--th-stage-glow-primary)',
                }}
              />

              {/* Persistent Spinning Vinyl Record Node (never unmounts on track switch) */}
              <div
                className={`absolute top-1/2 z-10 transition-all duration-500 ease-out ${
                  hasArtwork
                    ? 'left-[100px] sm:left-[138px] md:left-[154px] w-[188px] h-[188px] sm:w-[256px] sm:h-[256px] md:w-[292px] md:h-[292px]'
                    : 'left-1/2 w-[204px] h-[204px] sm:w-[272px] sm:h-[272px] md:w-[308px] md:h-[308px]'
                }`}
                style={{
                  transform: hasArtwork
                    ? `translate3d(${isPlaying ? '2px' : '-6px'}, -50%, 0)`
                    : 'translate3d(-50%, -50%, 0)',
                }}
              >
                <div
                  className="w-full h-full rounded-full relative"
                  style={{
                    boxShadow:
                      '0 24px 54px rgba(0, 0, 0, 0.68), inset 0 0 0 1px var(--th-stage-glow-rim)',
                  }}
                >
                  {/* Continuous 360-deg Rotating Vinyl Disc */}
                  <div
                    className="vinyl-disc-spin w-full h-full rounded-full relative overflow-hidden"
                    style={{
                      animationPlayState: isPlaying ? 'running' : 'paused',
                      backgroundColor: '#090A0D',
                      backgroundImage: [
                        'radial-gradient(circle at center, transparent 65%, var(--th-stage-glow-rim) 69.5%, var(--th-accent-soft) 70.6%, rgba(9, 10, 13, 0.96) 72.5%)',
                        'conic-gradient(from 24deg, rgba(255,255,255,0.12) 0deg, rgba(255,255,255,0.01) 36deg, var(--th-stage-glow-rim) 78deg, rgba(0,0,0,0) 130deg, rgba(255,255,255,0.10) 186deg, rgba(255,255,255,0.01) 222deg, var(--th-stage-glow-primary) 270deg, rgba(0,0,0,0) 326deg, rgba(255,255,255,0.12) 360deg)',
                        'repeating-radial-gradient(circle at center, rgba(255,255,255,0.042) 0px, rgba(255,255,255,0.042) 1px, rgba(7,8,11,0.93) 1.5px, rgba(16,18,24,0.93) 3px)',
                      ].join(', '),
                    }}
                  >
                    {/* Pressed Run-In, Track Band, and Run-Out Grooves */}
                    <div className="absolute inset-[7%] rounded-full border border-white/[0.04] pointer-events-none" />
                    <div className="absolute inset-[15%] rounded-full border border-white/[0.045] pointer-events-none" />
                    <div className="absolute inset-[24%] rounded-full border border-white/[0.04] pointer-events-none" />
                    <div className="absolute inset-[33.5%] rounded-full border border-black/85 pointer-events-none" />

                    {/* Center Record Label */}
                    <div
                      className="absolute inset-[34.5%] rounded-full overflow-hidden border border-white/20 flex items-center justify-center text-center"
                      style={{
                        backgroundColor: '#15171E',
                        boxShadow:
                          'inset 0 0 18px rgba(0,0,0,0.72), 0 0 0 2px rgba(0,0,0,0.65)',
                      }}
                    >
                      {hasArtwork ? (
                        <>
                          <img
                            src={rawCover}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover opacity-85 contrast-110"
                          />
                          <div
                            className="absolute inset-0"
                            style={{
                              background:
                                'radial-gradient(circle at center, rgba(10,11,14,0.15) 0%, rgba(10,11,14,0.62) 100%)',
                            }}
                          />
                        </>
                      ) : (
                        <div
                          className="w-full h-full flex flex-col items-center justify-between py-2 sm:py-3 px-2 relative"
                          style={{
                            background:
                              'radial-gradient(circle at 35% 30%, #242630 0%, #121318 78%)',
                          }}
                        >
                          <div
                            aria-hidden="true"
                            className="absolute inset-1.5 rounded-full border pointer-events-none"
                            style={{ borderColor: 'var(--th-accent-border)' }}
                          />
                          <div className="flex flex-col items-center max-w-[76%] relative z-10">
                            <span className="text-[7px] sm:text-[8px] font-mono uppercase tracking-[0.14em] text-[var(--th-accent)] truncate max-w-full">
                              {currentTrack.format}
                            </span>
                            <span className="text-[7px] sm:text-[8px] font-medium text-zinc-100 truncate max-w-full leading-tight">
                              {currentTrack.title}
                            </span>
                          </div>
                          <span className="text-[6.5px] sm:text-[7.5px] font-mono text-zinc-300 tracking-wider uppercase truncate max-w-[78%] relative z-10">
                            33⅓ · {currentTrack.sampleRateLabel}
                          </span>
                        </div>
                      )}

                      {/* Machined Center Spindle */}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#060709] border border-white/35 shadow-[0_0_8px_rgba(0,0,0,0.9)] z-20" />
                    </div>
                  </div>

                  {/* Stationary Directional Studio Spotlight Over Rotating Grooves */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{
                      background:
                        'radial-gradient(circle at 72% 26%, rgba(255,255,255,0.12) 0%, var(--th-stage-spotlight) 34%, transparent 66%)',
                    }}
                  />
                </div>
              </div>

              {/* Foreground Square Album Artwork Sleeve (Only Visible When Artwork Exists & Loads) */}
              {hasArtwork && (
                <div
                  className="relative z-20 w-[196px] h-[196px] sm:w-[268px] sm:h-[268px] md:w-[304px] md:h-[304px] rounded-xl overflow-hidden bg-[var(--th-surface)] border border-[var(--th-border-strong)] shrink-0 transition-opacity duration-300"
                  style={{
                    boxShadow:
                      '18px 24px 48px rgba(0, 0, 0, 0.45), 4px 0 24px rgba(0, 0, 0, 0.35), 0 0 42px var(--th-stage-glow-primary)',
                  }}
                >
                  {/* Soft ambient edge fill for non-square covers so original aspect ratio never distorts or crops */}
                  <img
                    src={rawCover}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-35 pointer-events-none"
                  />
                  <img
                    src={rawCover}
                    alt={`${currentTrack.album} cover art`}
                    referrerPolicy="no-referrer"
                    onError={() => setArtFailed(true)}
                    className="relative z-10 w-full h-full object-contain select-none"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 38%, rgba(0,0,0,0.20) 100%)',
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Track Metadata Hierarchy Below Artwork */}
          <div className="mt-7 sm:mt-9 text-center max-w-xl w-full space-y-1.5">
            <p className="text-[11px] font-mono text-[var(--th-text-muted)] tracking-wide tabular-nums">
              {currentTrack.sampleRateLabel} · {currentTrack.bitDepthLabel} ·{' '}
              {currentTrack.format}
              {currentTrack.bpm > 0 ? ` · ${currentTrack.bpm} BPM` : ''}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--th-text-bright)] tracking-tight [text-wrap:balance]">
              {currentTrack.title}
            </h1>
            <p className="text-sm sm:text-base text-[var(--th-text-secondary)]">
              {currentTrack.artist} <span aria-hidden="true">·</span>{' '}
              <span className="text-[var(--th-text-muted)]">{currentTrack.album}</span>
            </p>
          </div>

          {/* Minimal Progress Bar with Elapsed & Remaining Time */}
          <div className="mt-7 w-full max-w-lg space-y-2">
            <div className="flex sm:hidden items-center justify-between gap-3">
              <span className="text-xs font-mono text-[var(--th-text-muted)] tabular-nums">
                {formatDuration(clampedTime)}
              </span>
              <button
                type="button"
                onClick={onOpenFx}
                style={{
                  backgroundColor: 'var(--th-glass-bg)',
                  borderColor: 'var(--th-glass-border)',
                }}
                className="px-3 py-1 rounded-lg backdrop-blur-md border text-xs font-medium text-[var(--th-text)] hover:border-[var(--th-accent-border)] hover:text-[var(--th-accent)] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>FX Rack</span>
              </button>
              <span className="text-xs font-mono text-[var(--th-text-muted)] tabular-nums">
                -{formatDuration(remaining)}
              </span>
            </div>

            <div className="relative flex items-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 h-[3px] rounded-full bg-[var(--th-accent)]"
                style={{ width: `${progressPct}%` }}
              />
              <input
                type="range"
                min={0}
                max={safeDuration}
                step={0.1}
                value={clampedTime}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Seek track position"
                className="w-full studio-slider relative z-10"
              />
            </div>

            <div className="hidden sm:flex items-center justify-between text-xs font-mono text-[var(--th-text-muted)] tabular-nums">
              <span>{formatDuration(clampedTime)}</span>
              <span>-{formatDuration(remaining)}</span>
            </div>
          </div>

          {/* Balanced Glassmorphic Transport Controls */}
          <div className="mt-6 flex items-center justify-center gap-3 sm:gap-4 w-full max-w-lg">
            <button
              type="button"
              onClick={onToggleShuffle}
              title="Toggle Shuffle"
              aria-label="Toggle Shuffle"
              style={
                shuffle
                  ? {
                      backgroundColor: 'var(--th-accent-soft)',
                      borderColor: 'var(--th-accent-border)',
                      color: 'var(--th-accent)',
                    }
                  : {
                      backgroundColor: 'var(--th-glass-bg)',
                      borderColor: 'var(--th-glass-border)',
                    }
              }
              className="w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)]"
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              title="Previous Track"
              aria-label="Previous Track"
              style={{
                backgroundColor: 'var(--th-glass-bg)',
                borderColor: 'var(--th-glass-border)',
              }}
              className="w-11 h-11 rounded-full backdrop-blur-md border text-[var(--th-text)] hover:text-[var(--th-text-bright)] flex items-center justify-center transition-colors"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              title={isPlaying ? 'Pause' : 'Play'}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              style={{
                backgroundColor: 'var(--th-accent)',
                color: 'var(--th-accent-fg)',
                boxShadow: '0 8px 28px var(--th-accent-soft)',
              }}
              className="w-14 h-14 rounded-full flex items-center justify-center hover:brightness-110 active:scale-95 transition-all"
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              title="Next Track"
              aria-label="Next Track"
              style={{
                backgroundColor: 'var(--th-glass-bg)',
                borderColor: 'var(--th-glass-border)',
              }}
              className="w-11 h-11 rounded-full backdrop-blur-md border text-[var(--th-text)] hover:text-[var(--th-text-bright)] flex items-center justify-center transition-colors"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              title={`Repeat: ${repeatMode}`}
              aria-label={`Repeat: ${repeatMode}`}
              style={
                repeatMode !== 'off'
                  ? {
                      backgroundColor: 'var(--th-accent-soft)',
                      borderColor: 'var(--th-accent-border)',
                      color: 'var(--th-accent)',
                    }
                  : {
                      backgroundColor: 'var(--th-glass-bg)',
                      borderColor: 'var(--th-glass-border)',
                    }
              }
              className="h-10 px-3 rounded-full backdrop-blur-md border flex items-center justify-center gap-1 text-xs font-mono transition-colors text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)]"
            >
              <Repeat className="w-4 h-4" />
              {repeatMode === 'one' && <span className="text-[10px] font-semibold">1</span>}
            </button>

            <button
              type="button"
              onClick={onOpenFx}
              title="Open FX Rack"
              style={{
                backgroundColor: 'var(--th-glass-bg)',
                borderColor: 'var(--th-glass-border)',
              }}
              className="hidden sm:inline-flex px-3.5 h-10 rounded-full backdrop-blur-md border text-xs font-medium text-[var(--th-text)] hover:border-[var(--th-accent-border)] hover:text-[var(--th-accent)] transition-colors items-center gap-1.5 whitespace-nowrap shrink-0 ml-1"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>FX Rack</span>
            </button>
          </div>

          {/* Subtle Real-Time Spectrum & Active DSP Chain */}
          <div className="mt-9 pt-6 border-t border-[var(--th-border)] w-full">
            <div className="flex items-center justify-between gap-4 mb-3">
              <span className="text-xs font-medium text-[var(--th-text-muted)]">
                Real-Time Output Spectrum (20 Hz – 22 kHz)
              </span>
              <span className="text-xs font-mono text-[var(--th-text-secondary)] truncate">
                {dspState.masterBypass
                  ? 'Master DSP Bypassed (Pure Direct)'
                  : activeProcessors.length > 0
                    ? activeProcessors.join(' · ')
                    : 'Flat Signal Path'}
              </span>
            </div>
            <div className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl px-4 pt-3 pb-2">
              <SpectrumAnalyzer isPlaying={isPlaying} height={88} />
            </div>
          </div>
        </div>
      </div>

      {/* Up Next Queue */}
      <div
        className="xl:col-span-4 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-2xl p-6"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[var(--th-text-bright)]">Up Next in Queue</h2>
          <span className="text-xs font-mono text-[var(--th-text-muted)] tabular-nums">
            {queue.length} track{queue.length === 1 ? '' : 's'}
          </span>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-xs text-[var(--th-text-muted)] py-6 text-center">
            No additional tracks queued. Import more audio files to build a playlist.
          </p>
        ) : (
          <div className="divide-y divide-[var(--th-border)]">
            {upcoming.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrack(track)}
                className="w-full py-3 flex items-center gap-3 text-left hover:bg-[var(--th-surface-hover)] transition-colors rounded px-1.5 -mx-1.5"
              >
                <ArtworkOrVinylThumb
                  src={track.coverArt}
                  alt={track.album}
                  className="w-10 h-10 rounded"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--th-text)] truncate">
                    {track.title}
                  </p>
                  <p className="text-xs text-[var(--th-text-muted)] truncate">
                    {track.artist} · {track.sampleRateLabel}
                  </p>
                </div>
                <span className="text-xs font-mono text-[var(--th-text-muted)] tabular-nums shrink-0">
                  {formatDuration(track.duration)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
