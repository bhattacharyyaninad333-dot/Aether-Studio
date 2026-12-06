import { useMemo, useState } from 'react';
import { Mic2, Play, Upload } from 'lucide-react';
import { Track } from '@/src/types/audio';
import { formatDuration } from '@/src/data/library';
import { ArtworkOrVinylThumb } from '@/src/components/ArtworkOrVinylThumb';

interface ArtistsViewProps {
  tracks: Track[];
  currentTrack: Track | null;
  onSelectTrack: (track: Track) => void;
  onImportAudio?: () => void;
}

export function ArtistsView({
  tracks,
  currentTrack,
  onSelectTrack,
  onImportAudio,
}: ArtistsViewProps) {
  const artists = useMemo(() => {
    const map = new Map<string, Track[]>();
    for (const t of tracks) {
      const arr = map.get(t.artist) ?? [];
      arr.push(t);
      map.set(t.artist, arr);
    }
    return Array.from(map.entries()).map(([name, list]) => ({
      name,
      tracks: list.sort((a, b) => a.title.localeCompare(b.title)),
      albums: Array.from(new Set(list.map((t) => t.album))),
      coverArt: list.find((t) => Boolean(t.coverArt))?.coverArt ?? '',
    }));
  }, [tracks]);

  const [selectedArtist, setSelectedArtist] = useState<string>(
    artists[0]?.name ?? ''
  );

  const active =
    artists.find((a) => a.name === selectedArtist) ?? artists[0] ?? null;

  if (artists.length === 0) {
    return (
      <div
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-12 text-center flex flex-col items-center justify-center gap-3"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="w-11 h-11 rounded-full bg-[var(--th-surface-elevated)] border border-[var(--th-border)] flex items-center justify-center text-[var(--th-text-muted)]">
          <Mic2 className="w-5 h-5" />
        </div>
        <div className="space-y-1 max-w-md">
          <h2 className="text-base font-medium text-[var(--th-text-bright)]">No Artists Found</h2>
          <p className="text-xs text-[var(--th-text-muted)]">
            Import audio files to group tracks automatically by artist metadata.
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
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div
        className="lg:col-span-4 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl divide-y divide-[var(--th-border)] overflow-hidden"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        {artists.map((artist) => {
          const isSelected = active?.name === artist.name;
          return (
            <button
              key={artist.name}
              type="button"
              onClick={() => setSelectedArtist(artist.name)}
              className={`w-full p-4 flex items-center gap-3.5 text-left transition-colors ${
                isSelected
                  ? 'bg-[var(--th-surface-elevated)]'
                  : 'hover:bg-[var(--th-surface-hover)]'
              }`}
            >
              <ArtworkOrVinylThumb
                src={artist.coverArt}
                alt={artist.name}
                className="w-12 h-12 rounded-lg"
              />
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-medium truncate ${
                    isSelected ? 'text-[var(--th-accent)]' : 'text-[var(--th-text)]'
                  }`}
                >
                  {artist.name}
                </p>
                <p className="text-xs text-[var(--th-text-muted)] mt-0.5 font-mono tabular-nums">
                  {artist.albums.length} album{artist.albums.length > 1 ? 's' : ''} ·{' '}
                  {artist.tracks.length} tracks
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {active && (
        <div
          className="lg:col-span-8 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6"
          style={{ boxShadow: 'var(--th-shadow)' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--th-border)]">
            <div className="flex items-center gap-4">
              <ArtworkOrVinylThumb
                src={active.coverArt}
                alt={active.name}
                className="w-16 h-16 rounded-lg"
              />
              <div>
                <h2 className="text-xl font-semibold text-[var(--th-text-bright)]">
                  {active.name}
                </h2>
                <p className="text-xs text-[var(--th-text-muted)] mt-1">
                  {active.albums.join(' · ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectTrack(active.tracks[0])}
              style={{
                backgroundColor: 'var(--th-accent)',
                color: 'var(--th-accent-fg)',
              }}
              className="px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 hover:brightness-110 transition-all whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Artist</span>
            </button>
          </div>

          <div className="divide-y divide-[var(--th-border)] mt-2">
            {active.tracks.map((track, idx) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectTrack(track)}
                  className={`w-full py-3 px-2 -mx-2 rounded flex items-center justify-between gap-4 text-left hover:bg-[var(--th-surface-hover)] transition-colors ${
                    isCurrent ? 'text-[var(--th-accent)]' : 'text-[var(--th-text)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-xs font-mono text-[var(--th-text-muted)] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{track.title}</p>
                      <p className="text-xs text-[var(--th-text-muted)] truncate">
                        {track.album} · {track.sampleRateLabel} · {track.format}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-[var(--th-text-muted)] tabular-nums shrink-0">
                    {formatDuration(track.duration)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
