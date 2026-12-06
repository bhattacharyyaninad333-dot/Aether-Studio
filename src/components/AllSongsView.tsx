import { useEffect, useMemo, useRef, useState } from 'react';
import { Music, Pause, Play, Search, Upload, Zap } from 'lucide-react';
import { Track } from '@/src/types/audio';
import { formatDuration } from '@/src/data/library';
import { ArtworkOrVinylThumb } from '@/src/components/ArtworkOrVinylThumb';

const ALPHABET = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
  'Q',
  'R',
  'S',
  'T',
  'U',
  'V',
  'W',
  'X',
  'Y',
  'Z',
  '#',
];

function getTrackLetter(title: string): string {
  const first = title.trim().charAt(0).toUpperCase();
  if (first >= 'A' && first <= 'Z') return first;
  return '#';
}

interface AllSongsViewProps {
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onSelectTrack: (track: Track) => void;
  onTogglePlay: () => void;
  onImportAudio?: () => void;
}

export function AllSongsView({
  tracks,
  currentTrack,
  isPlaying,
  onSelectTrack,
  onTogglePlay,
  onImportAudio,
}: AllSongsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const [instantPlayOnLetter, setInstantPlayOnLetter] = useState(true);
  const [letterCycleIndex, setLetterCycleIndex] = useState<Record<string, number>>({});
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});

  const sortedTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...tracks]
      .filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const lA = getTrackLetter(a.title);
        const lB = getTrackLetter(b.title);
        if (lA === '#' && lB !== '#') return 1;
        if (lA !== '#' && lB === '#') return -1;
        return a.title.localeCompare(b.title);
      });
  }, [tracks, searchQuery]);

  const tracksByLetter = useMemo(() => {
    const map: Record<string, Track[]> = {};
    for (const letter of ALPHABET) map[letter] = [];
    for (const track of sortedTracks) {
      const l = getTrackLetter(track.title);
      map[l].push(track);
    }
    return map;
  }, [sortedTracks]);

  const handleLetterClick = (letter: string) => {
    const matching = tracksByLetter[letter];
    if (!matching || matching.length === 0) return;

    setActiveLetter(letter);

    const prevIdx = letterCycleIndex[letter] ?? -1;
    const nextIdx = (prevIdx + 1) % matching.length;
    setLetterCycleIndex((prev) => ({ ...prev, [letter]: nextIdx }));

    const targetTrack = matching[instantPlayOnLetter ? nextIdx : 0];
    const rowEl = rowRefs.current[targetTrack.id];
    const scrollContainer = listScrollRef.current;

    if (rowEl && scrollContainer) {
      const containerRect = scrollContainer.getBoundingClientRect();
      const rowRect = rowEl.getBoundingClientRect();
      const targetTop =
        scrollContainer.scrollTop + (rowRect.top - containerRect.top) - 42;
      scrollContainer.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth',
      });
    } else if (rowEl) {
      rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    if (instantPlayOnLetter) {
      onSelectTrack(targetTrack);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toUpperCase();
      if (key.length === 1 && key >= 'A' && key <= 'Z') {
        handleLetterClick(key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--th-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tracks, artists, or albums..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-[var(--th-surface)] border border-[var(--th-border)] rounded-lg text-[var(--th-text)] placeholder:text-[var(--th-text-muted)] focus:outline-none focus:border-[var(--th-accent-border)]"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-lg">
            <button
              type="button"
              onClick={() => setInstantPlayOnLetter(true)}
              style={
                instantPlayOnLetter
                  ? {
                      backgroundColor: 'var(--th-accent)',
                      color: 'var(--th-accent-fg)',
                    }
                  : undefined
              }
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                instantPlayOnLetter
                  ? ''
                  : 'text-[var(--th-text-muted)] hover:text-[var(--th-text)]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Letter Quick-Play</span>
            </button>
            <button
              type="button"
              onClick={() => setInstantPlayOnLetter(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                !instantPlayOnLetter
                  ? 'bg-[var(--th-surface-elevated)] text-[var(--th-text-bright)]'
                  : 'text-[var(--th-text-muted)] hover:text-[var(--th-text)]'
              }`}
            >
              <span>Jump Only</span>
            </button>
          </div>
          <span className="text-xs font-mono text-[var(--th-text-muted)] tabular-nums">
            {sortedTracks.length} songs
          </span>
        </div>
      </div>

      {/* High-Density Track Table with Right-Edge Vertical Floating Alphabet Index */}
      <div
        style={{ position: 'relative', boxShadow: 'var(--th-shadow)' }}
        className="relative bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl overflow-hidden"
      >
        <div
          ref={listScrollRef}
          className="overflow-y-auto overflow-x-auto max-h-[calc(100vh-260px)] min-h-[400px] pr-8 sm:pr-9"
        >
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-[5] bg-[var(--th-surface)]">
              <tr className="border-b border-[var(--th-border)] text-xs font-medium text-[var(--th-text-muted)]">
                <th className="py-3 pl-4 pr-2 w-10">#</th>
                <th className="py-3 px-3">Title</th>
                <th className="py-3 px-3 hidden md:table-cell">Artist</th>
                <th className="py-3 px-3 hidden lg:table-cell">Album</th>
                <th className="py-3 px-3 hidden sm:table-cell">Resolution</th>
                <th className="py-3 pl-3 pr-4 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--th-border)]">
              {sortedTracks.map((track, idx) => {
                const isCurrent = currentTrack?.id === track.id;
                const letter = getTrackLetter(track.title);
                const isFirstOfLetter =
                  idx === 0 || getTrackLetter(sortedTracks[idx - 1].title) !== letter;
                const matchesHighlight = activeLetter === letter;

                return (
                  <tr
                    key={track.id}
                    id={isFirstOfLetter ? `song-anchor-${letter}` : undefined}
                    data-letter={letter}
                    ref={(el) => {
                      rowRefs.current[track.id] = el;
                    }}
                    onClick={() =>
                      isCurrent ? onTogglePlay() : onSelectTrack(track)
                    }
                    style={
                      isCurrent
                        ? { backgroundColor: 'var(--th-accent-soft)' }
                        : matchesHighlight
                          ? { backgroundColor: 'var(--th-surface-hover)' }
                          : undefined
                    }
                    className="group cursor-pointer transition-colors hover:bg-[var(--th-surface-hover)]"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono text-xs text-[var(--th-text-muted)] tabular-nums">
                      <span className="group-hover:hidden">
                        {isCurrent && isPlaying ? (
                          <span className="text-[var(--th-accent)] font-semibold">▶</span>
                        ) : (
                          String(idx + 1).padStart(2, '0')
                        )}
                      </span>
                      <span className="hidden group-hover:inline-flex items-center text-[var(--th-accent)]">
                        {isCurrent && isPlaying ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ArtworkOrVinylThumb
                          src={track.coverArt}
                          alt={track.album}
                          className="w-9 h-9 rounded"
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${
                              isCurrent ? 'text-[var(--th-accent)]' : 'text-[var(--th-text)]'
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="text-xs text-[var(--th-text-muted)] truncate md:hidden">
                            {track.artist}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-sm text-[var(--th-text-secondary)] hidden md:table-cell truncate max-w-[180px]">
                      {track.artist}
                    </td>
                    <td className="py-2.5 px-3 text-sm text-[var(--th-text-muted)] hidden lg:table-cell truncate max-w-[200px]">
                      {track.album}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-mono text-[var(--th-text-muted)] hidden sm:table-cell whitespace-nowrap">
                      {track.sampleRateLabel} · {track.bitDepthLabel} · {track.format}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right text-xs font-mono text-[var(--th-text-muted)] tabular-nums">
                      {formatDuration(track.duration)}
                    </td>
                  </tr>
                );
              })}
              {sortedTracks.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-16 px-4 text-center">
                    {tracks.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-3 max-w-md mx-auto">
                        <div className="w-11 h-11 rounded-full bg-[var(--th-surface-elevated)] border border-[var(--th-border)] flex items-center justify-center text-[var(--th-text-muted)]">
                          <Music className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-[var(--th-text-bright)]">
                            No songs in your library yet
                          </p>
                          <p className="text-xs text-[var(--th-text-muted)]">
                            Import your local audio tracks or folders to populate the A–Z index and start listening.
                          </p>
                        </div>
                        {onImportAudio && (
                          <button
                            type="button"
                            onClick={onImportAudio}
                            style={{
                              backgroundColor: 'var(--th-accent)',
                              color: 'var(--th-accent-fg)',
                            }}
                            className="mt-1 px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 hover:brightness-110 transition-all whitespace-nowrap shrink-0"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Import Audio</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-sm text-[var(--th-text-muted)]">
                        No tracks match "{searchQuery}".
                      </span>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Vertical Floating Alphabet Index (A–Z, #) */}
        <nav
          aria-label="Alphabetical song index"
          style={{
            position: 'absolute',
            right: '4px',
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 10,
            backgroundColor: 'var(--th-bg-secondary)',
            borderColor: 'var(--th-border)',
          }}
          className="flex flex-col items-center justify-center py-1 px-0.5 rounded-md border max-h-[calc(100%-12px)] overflow-y-auto"
        >
          {ALPHABET.map((letter) => {
            const count = tracksByLetter[letter]?.length ?? 0;
            const isSelected = activeLetter === letter;
            const isCurrentTrackLetter =
              currentTrack && getTrackLetter(currentTrack.title) === letter;

            return (
              <button
                key={letter}
                type="button"
                disabled={count === 0}
                onClick={() => handleLetterClick(letter)}
                title={
                  count > 0
                    ? `${letter}: ${count} song${count > 1 ? 's' : ''}`
                    : `No songs starting with ${letter}`
                }
                style={
                  isSelected && count > 0
                    ? {
                        backgroundColor: 'var(--th-accent-soft)',
                        color: 'var(--th-accent)',
                      }
                    : undefined
                }
                className={`w-5 h-[14px] sm:h-[16px] rounded-sm font-mono text-[9px] sm:text-[10px] leading-none flex items-center justify-center transition-colors shrink-0 ${
                  count === 0
                    ? 'text-[var(--th-text-muted)] opacity-30 cursor-not-allowed'
                    : isSelected
                      ? 'font-semibold'
                      : isCurrentTrackLetter
                        ? 'text-[var(--th-accent)] font-medium'
                        : 'text-[var(--th-text-muted)] hover:text-[var(--th-text-bright)] hover:bg-[var(--th-surface-hover)]'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
