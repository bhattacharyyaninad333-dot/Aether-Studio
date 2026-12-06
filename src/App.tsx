import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Folder,
  Library,
  Menu,
  Mic2,
  Pause,
  Play,
  Radio,
  Settings,
  SkipBack,
  SkipForward,
  Sliders,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { DspState, NavSection, Track } from '@/src/types/audio';
import { ThemeSettings } from '@/src/types/theme';
import { BUILTIN_TRACKS, formatDuration } from '@/src/data/library';
import { AUDIOPHILE_PROFILES, INITIAL_DSP_STATE } from '@/src/data/presets';
import { dspEngine } from '@/src/audio/dspEngine';
import {
  buildFolderArtworkMap,
  extractAudioMetadata,
} from '@/src/utils/audioMetadata';
import {
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  loadSavedThemeSettings,
  resolveAppearance,
} from '@/src/utils/themeEngine';
import { ArtworkOrVinylThumb } from '@/src/components/ArtworkOrVinylThumb';
import { NowPlayingView } from '@/src/components/NowPlayingView';
import { AllSongsView } from '@/src/components/AllSongsView';
import { ArtistsView } from '@/src/components/ArtistsView';
import { AlbumsView } from '@/src/components/AlbumsView';
import { FoldersView } from '@/src/components/FoldersView';
import { FxStudioView } from '@/src/components/FxStudioView';
import { SettingsView } from '@/src/components/SettingsView';

const DSP_STORAGE_KEY = 'aether_studio_dsp_v1';

function loadSavedDspState(): DspState {
  try {
    const raw = localStorage.getItem(DSP_STORAGE_KEY);
    if (!raw) return INITIAL_DSP_STATE;
    const parsed = JSON.parse(raw) as Partial<DspState>;
    return {
      ...INITIAL_DSP_STATE,
      ...parsed,
      bassTuner: { ...INITIAL_DSP_STATE.bassTuner, ...parsed.bassTuner },
      bassTube: { ...INITIAL_DSP_STATE.bassTube, ...parsed.bassTube },
      stereoEnhancer: {
        ...INITIAL_DSP_STATE.stereoEnhancer,
        ...parsed.stereoEnhancer,
      },
      reverb: { ...INITIAL_DSP_STATE.reverb, ...parsed.reverb },
      voiceThickener: {
        ...INITIAL_DSP_STATE.voiceThickener,
        ...parsed.voiceThickener,
      },
      clarityEnhancer: {
        ...INITIAL_DSP_STATE.clarityEnhancer,
        ...parsed.clarityEnhancer,
      },
      midEnhancer: { ...INITIAL_DSP_STATE.midEnhancer, ...parsed.midEnhancer },
      surround: { ...INITIAL_DSP_STATE.surround, ...parsed.surround },
      audiophile: { ...INITIAL_DSP_STATE.audiophile, ...parsed.audiophile },
    };
  } catch {
    return INITIAL_DSP_STATE;
  }
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof Disc3;
}> = [
  { id: 'now-playing', label: 'Now Playing', icon: Radio },
  { id: 'all-songs', label: 'All Songs', icon: Library },
  { id: 'artists', label: 'Artists', icon: Mic2 },
  { id: 'albums', label: 'Albums', icon: Disc3 },
  { id: 'folders', label: 'Folders', icon: Folder },
  { id: 'fx-studio', label: 'FX Studio', icon: Sliders },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [section, setSection] = useState<NavSection>('now-playing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tracks, setTracks] = useState<Track[]>(BUILTIN_TRACKS);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('all');
  const [dspState, setDspState] = useState<DspState>(loadSavedDspState);
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(
    loadSavedThemeSettings
  );
  const [resolvedAppearance, setResolvedAppearance] = useState(() =>
    resolveAppearance(themeSettings.themeId, themeSettings.appearanceMode)
  );

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const dspStateRef = useRef(dspState);
  dspStateRef.current = dspState;

  // Apply theme tokens, dark class, and persist preference
  useEffect(() => {
    const resolved = applyThemeToDocument(themeSettings);
    setResolvedAppearance(resolved);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(themeSettings));
    } catch {
      // ignore storage quota errors
    }
  }, [themeSettings]);

  // Listen for OS prefers-color-scheme updates when appearanceMode === 'system'
  useEffect(() => {
    if (themeSettings.appearanceMode !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      setResolvedAppearance(applyThemeToDocument(themeSettings));
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, [themeSettings]);

  // Apply DSP state to Web Audio engine & persist
  useEffect(() => {
    dspEngine.applyState(dspState);
    try {
      localStorage.setItem(DSP_STORAGE_KEY, JSON.stringify(dspState));
    } catch {
      // ignore storage quota errors
    }
  }, [dspState]);

  const playTrack = useCallback(async (track: Track) => {
    setCurrentTrack(track);
    setCurrentTime(0);
    setDuration(track.duration);
    setIsPlaying(true);
    try {
      await dspEngine.playTrack(track, dspStateRef.current, 0);
      setDuration(dspEngine.getDuration() || track.duration);
    } catch {
      setIsPlaying(false);
    }
  }, []);

  const handleNext = useCallback(() => {
    if (tracks.length === 0) return;
    if (repeatMode === 'one' && currentTrack) {
      void playTrack(currentTrack);
      return;
    }
    if (shuffle) {
      const candidates = tracks.filter((t) => t.id !== currentTrack?.id);
      const next =
        candidates[Math.floor(Math.random() * candidates.length)] ?? tracks[0];
      void playTrack(next);
      return;
    }
    const idx = tracks.findIndex((t) => t.id === currentTrack?.id);
    const nextIdx = idx >= 0 ? (idx + 1) % tracks.length : 0;
    if (idx === tracks.length - 1 && repeatMode === 'off') {
      setIsPlaying(false);
      return;
    }
    void playTrack(tracks[nextIdx]);
  }, [tracks, currentTrack, repeatMode, shuffle, playTrack]);

  const handlePrev = useCallback(() => {
    if (tracks.length === 0) return;
    if (dspEngine.getCurrentTime() > 3 && currentTrack) {
      dspEngine.seek(0, dspStateRef.current);
      setCurrentTime(0);
      return;
    }
    const idx = tracks.findIndex((t) => t.id === currentTrack?.id);
    const prevIdx =
      idx > 0 ? idx - 1 : tracks.length - 1;
    void playTrack(tracks[prevIdx]);
  }, [tracks, currentTrack, playTrack]);

  useEffect(() => {
    dspEngine.setOnEnded(() => {
      handleNext();
    });
  }, [handleNext]);

  // Playback clock sync
  useEffect(() => {
    const id = window.setInterval(() => {
      if (isPlaying) {
        setCurrentTime(dspEngine.getCurrentTime());
        const d = dspEngine.getDuration();
        if (d > 0) setDuration(d);
      }
    }, 150);
    return () => clearInterval(id);
  }, [isPlaying]);

  const handleTogglePlay = async () => {
    if (!currentTrack) {
      if (tracks[0]) await playTrack(tracks[0]);
      return;
    }
    if (isPlaying) {
      dspEngine.pause();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      try {
        await dspEngine.resume(dspState);
      } catch {
        await playTrack(currentTrack);
      }
    }
  };

  const handleSeek = (sec: number) => {
    setCurrentTime(sec);
    dspEngine.seek(sec, dspState);
  };

  const handleImportFiles = async (fileList: FileList) => {
    const allFiles = Array.from(fileList);
    const audioFiles = allFiles.filter(
      (f) =>
        f.type.startsWith('audio/') ||
        /\.(mp3|wav|flac|ogg|m4a|aac|opus)$/i.test(f.name)
    );
    if (audioFiles.length === 0) return;

    const folderArtMap = buildFolderArtworkMap(allFiles);
    const batchTs = Date.now();

    const newTracks: Track[] = await Promise.all(
      audioFiles.map(async (file, idx) => {
        const url = URL.createObjectURL(file);
        const rel = (file as File & { webkitRelativePath?: string })
          .webkitRelativePath;
        const folderPart =
          rel && rel.includes('/')
            ? `/${rel.split('/').slice(0, -1).join('/')}`
            : '/Local Imports';
        const cleanName = file.name.replace(/\.[^/.]+$/, '');
        const parts = cleanName.split(' - ');
        const fallbackArtist =
          parts.length > 1 ? parts[0].trim() : 'Unknown Artist';
        const fallbackTitle =
          parts.length > 1 ? parts.slice(1).join(' - ').trim() : cleanName;
        const ext = file.name.split('.').pop()?.toUpperCase() || 'AUDIO';

        const meta = await extractAudioMetadata(file);
        const folderCover = folderArtMap.get(folderPart) ?? '';
        const resolvedCover = meta.coverArtUrl || folderCover || '';
        const trackId = `local-${batchTs}-${idx}`;

        // Probe real audio duration asynchronously
        const tempAudio = new Audio(url);
        tempAudio.addEventListener('loadedmetadata', () => {
          if (Number.isFinite(tempAudio.duration)) {
            const dur = Math.round(tempAudio.duration);
            setTracks((prev) =>
              prev.map((t) => (t.id === trackId ? { ...t, duration: dur } : t))
            );
            setCurrentTrack((curr) => {
              if (curr?.id === trackId) {
                setDuration(dur);
                return { ...curr, duration: dur };
              }
              return curr;
            });
          }
        });

        return {
          id: trackId,
          title: meta.title || fallbackTitle,
          artist: meta.artist || fallbackArtist,
          album: meta.album || folderPart.split('/').pop() || 'Local Imports',
          folder: folderPart,
          duration: 0,
          sampleRateLabel: meta.sampleRateLabel || '48 kHz',
          bitDepthLabel: meta.bitDepthLabel || '24-bit',
          format: ext,
          coverArt: resolvedCover,
          trackNumber: meta.trackNumber || idx + 1,
          year: meta.year || new Date().getFullYear(),
          bpm: 0,
          isLocal: true,
          localUrl: url,
        };
      })
    );

    setTracks((prev) => [...newTracks, ...prev]);
    void playTrack(newTracks[0]);
  };

  const sectionTitle =
    NAV_ITEMS.find((i) => i.id === section)?.label ?? 'Library';

  return (
    <div className="min-h-screen bg-[var(--th-bg)] text-[var(--th-text)] flex flex-col transition-colors duration-200">
      <div className="flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-60 shrink-0 flex-col justify-between bg-[var(--th-bg-secondary)] border-r border-[var(--th-border)] p-5">
          <div className="space-y-8">
            <div className="px-2">
              <span className="font-display text-lg font-semibold tracking-tight text-[var(--th-text-bright)] whitespace-nowrap">
                Aether Studio
              </span>
            </div>

            <nav className="space-y-1" aria-label="Primary Navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--th-surface-elevated)',
                            color: 'var(--th-accent)',
                          }
                        : undefined
                    }
                    className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                      active
                        ? 'font-semibold'
                        : 'text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] hover:bg-[var(--th-surface-hover)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quick Audiophile Preset Switcher */}
          <div className="pt-5 border-t border-[var(--th-border)] space-y-2.5">
            <label
              htmlFor="sidebar-profile"
              className="block text-xs text-[var(--th-text-muted)] px-1"
            >
              Output Profile
            </label>
            <select
              id="sidebar-profile"
              value={dspState.audiophile.activeProfileId}
              onChange={(e) => {
                const found = AUDIOPHILE_PROFILES.find(
                  (p) => p.id === e.target.value
                );
                if (!found) return;
                setDspState((prev) => ({ ...prev, ...found.apply(prev) }));
              }}
              className="w-full px-2.5 py-2 text-xs bg-[var(--th-surface)] border border-[var(--th-border)] rounded-lg text-[var(--th-text)] focus:outline-none focus:border-[var(--th-accent)]"
            >
              {AUDIOPHILE_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </aside>

        {/* Mobile Drawer Overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 backdrop-blur-xs"
              style={{ backgroundColor: 'var(--th-backdrop)' }}
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-64 max-w-[80vw] bg-[var(--th-bg-secondary)] border-r border-[var(--th-border)] p-5 flex flex-col justify-between z-10">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg font-semibold text-[var(--th-text-bright)]">
                    Aether Studio
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)]"
                    aria-label="Close navigation"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSection(item.id);
                          setMobileMenuOpen(false);
                        }}
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--th-surface-elevated)',
                                color: 'var(--th-accent)',
                              }
                            : undefined
                        }
                        className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors ${
                          active
                            ? 'font-semibold'
                            : 'text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] hover:bg-[var(--th-surface-hover)]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content Viewport */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Workspace Header */}
          <header className="h-16 px-4 md:px-8 border-b border-[var(--th-border)] flex items-center justify-between gap-4 shrink-0 bg-[var(--th-bg)]">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden p-2 rounded-lg text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] hover:bg-[var(--th-surface-hover)]"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="font-display text-lg font-semibold text-[var(--th-text-bright)] whitespace-nowrap truncate">
                {sectionTitle}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <input
                ref={importInputRef}
                type="file"
                accept="audio/*,image/*,.flac,.wav,.mp3,.m4a,.aac,.ogg,.opus"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    void handleImportFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="px-3.5 py-2 rounded-lg border border-[var(--th-border)] bg-[var(--th-surface)] text-xs font-medium text-[var(--th-text)] hover:border-[var(--th-accent-border)] hover:text-[var(--th-accent)] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Audio</span>
              </button>

              <button
                type="button"
                onClick={() => setSection('settings')}
                aria-label="Theme Studio & Settings"
                style={
                  section === 'settings'
                    ? {
                        borderColor: 'var(--th-accent-border)',
                        backgroundColor: 'var(--th-accent-soft)',
                        color: 'var(--th-accent)',
                      }
                    : undefined
                }
                className={`p-2 rounded-lg border transition-colors shrink-0 ${
                  section === 'settings'
                    ? ''
                    : 'border-[var(--th-border)] bg-[var(--th-surface)] text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] hover:border-[var(--th-border-strong)]'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Scrollable Section Body */}
          <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-28">
            <div className="max-w-[1320px] mx-auto">
              {section === 'now-playing' && (
                <NowPlayingView
                  currentTrack={currentTrack}
                  queue={tracks}
                  isPlaying={isPlaying}
                  currentTime={currentTime}
                  duration={duration}
                  shuffle={shuffle}
                  repeatMode={repeatMode}
                  dspState={dspState}
                  onTogglePlay={handleTogglePlay}
                  onNext={handleNext}
                  onPrev={handlePrev}
                  onSeek={handleSeek}
                  onToggleShuffle={() => setShuffle((s) => !s)}
                  onCycleRepeat={() =>
                    setRepeatMode((m) =>
                      m === 'all' ? 'one' : m === 'one' ? 'off' : 'all'
                    )
                  }
                  onSelectTrack={(t) => void playTrack(t)}
                  onOpenFx={() => setSection('fx-studio')}
                  onImportAudio={() => importInputRef.current?.click()}
                />
              )}

              {section === 'all-songs' && (
                <AllSongsView
                  tracks={tracks}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  onSelectTrack={(t) => void playTrack(t)}
                  onTogglePlay={handleTogglePlay}
                  onImportAudio={() => importInputRef.current?.click()}
                />
              )}

              {section === 'artists' && (
                <ArtistsView
                  tracks={tracks}
                  currentTrack={currentTrack}
                  onSelectTrack={(t) => void playTrack(t)}
                  onImportAudio={() => importInputRef.current?.click()}
                />
              )}

              {section === 'albums' && (
                <AlbumsView
                  tracks={tracks}
                  currentTrack={currentTrack}
                  onSelectTrack={(t) => void playTrack(t)}
                  onImportAudio={() => importInputRef.current?.click()}
                />
              )}

              {section === 'folders' && (
                <FoldersView
                  tracks={tracks}
                  currentTrack={currentTrack}
                  onSelectTrack={(t) => void playTrack(t)}
                  onImportFiles={(files) => void handleImportFiles(files)}
                />
              )}

              {section === 'fx-studio' && (
                <FxStudioView
                  dspState={dspState}
                  isPlaying={isPlaying}
                  onChange={setDspState}
                />
              )}

              {section === 'settings' && (
                <SettingsView
                  themeSettings={themeSettings}
                  resolvedAppearance={resolvedAppearance}
                  onChangeTheme={setThemeSettings}
                  onResetDsp={() => setDspState(INITIAL_DSP_STATE)}
                  onOpenFxOutput={() => setSection('fx-studio')}
                />
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Persistent Minimal Transport Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 h-20 bg-[var(--th-bg-secondary)] border-t border-[var(--th-border)] px-4 md:px-6 flex items-center justify-between gap-4 transition-colors duration-200">
        {/* Track Info */}
        <button
          type="button"
          onClick={() =>
            currentTrack ? setSection('now-playing') : importInputRef.current?.click()
          }
          className="flex items-center gap-3 min-w-0 w-60 text-left group"
        >
          {currentTrack ? (
            <ArtworkOrVinylThumb
              src={currentTrack.coverArt}
              alt={currentTrack.album}
              className="w-11 h-11 rounded-md"
            />
          ) : (
            <ArtworkOrVinylThumb
              alt="No track loaded"
              className="w-11 h-11 rounded-md"
            />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--th-text-bright)] group-hover:text-[var(--th-accent)] transition-colors truncate">
              {currentTrack?.title ?? 'Import audio to play'}
            </p>
            <p className="text-xs text-[var(--th-text-muted)] truncate">
              {currentTrack
                ? `${currentTrack.artist} · ${currentTrack.sampleRateLabel}`
                : 'Aether Studio'}
            </p>
          </div>
        </button>

        {/* Center Transport & Progress */}
        <div className="flex-1 max-w-xl flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous track"
              className="text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] transition-colors"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              style={{
                backgroundColor: 'var(--th-accent)',
                color: 'var(--th-accent-fg)',
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:brightness-110 transition-all shadow-sm"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next track"
              className="text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] transition-colors"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="w-full hidden sm:flex items-center gap-2.5">
            <span className="text-[11px] font-mono text-[var(--th-text-muted)] tabular-nums w-9 text-right">
              {formatDuration(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(1, duration)}
              step={0.1}
              value={Math.min(currentTime, duration)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Playback progress"
              className="flex-1 studio-slider"
            />
            <span className="text-[11px] font-mono text-[var(--th-text-muted)] tabular-nums w-9">
              {formatDuration(duration)}
            </span>
          </div>
        </div>

        {/* Right Volume & FX Shortcut */}
        <div className="hidden md:flex items-center gap-4 w-56 justify-end">
          <div className="flex items-center gap-2 w-28">
            <Volume2 className="w-4 h-4 text-[var(--th-text-muted)] shrink-0" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={dspState.audiophile.masterVolume}
              onChange={(e) =>
                setDspState((p) => ({
                  ...p,
                  audiophile: {
                    ...p.audiophile,
                    masterVolume: Number(e.target.value),
                  },
                }))
              }
              aria-label="Master Volume"
              className="w-full studio-slider"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              setSection((s) => (s === 'fx-studio' ? 'now-playing' : 'fx-studio'))
            }
            style={
              section === 'fx-studio'
                ? {
                    borderColor: 'var(--th-accent)',
                    color: 'var(--th-accent)',
                    backgroundColor: 'var(--th-accent-soft)',
                  }
                : undefined
            }
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              section === 'fx-studio'
                ? ''
                : 'border-[var(--th-border)] text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] hover:border-[var(--th-border-strong)]'
            }`}
          >
            FX
          </button>
        </div>
      </footer>
    </div>
  );
}
