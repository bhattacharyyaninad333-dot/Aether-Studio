import { useMemo, useState } from 'react';
import { ArrowLeft, Disc3, Play, Upload } from 'lucide-react';
import { Track } from '@/src/types/audio';
import { formatDuration } from '@/src/data/library';
import { ArtworkOrVinylThumb } from '@/src/components/ArtworkOrVinylThumb';

interface AlbumsViewProps {
  tracks: Track[];
  currentTrack: Track | null;
  onSelectTrack: (track: Track) => void;
  onImportAudio?: () => void;
}

export function AlbumsView({
  tracks,
  currentTrack,
  onSelectTrack,
  onImportAudio,
}: AlbumsViewProps) {
  const albums = useMemo(() => {
    const map = new Map<string, Track[]>();
    for (const t of tracks) {
      const arr = map.get(t.album) ?? [];
      arr.push(t);
      map.set(t.album, arr);
    }
    return Array.from(map.entries()).map(([title, list]) => {
      const sorted = [...list].sort((a, b) => a.trackNumber - b.trackNumber);
      return {
        title,
        artist: sorted[0].artist,
        year: sorted[0].year,
        coverArt: sorted.find((t) => Boolean(t.coverArt))?.coverArt ?? '',
        resolution: `${sorted[0].sampleRateLabel} · ${sorted[0].bitDepthLabel} · ${sorted[0].format}`,
        tracks: sorted,
      };
    });
  }, [tracks]);

  const [openedAlbumTitle, setOpenedAlbumTitle] = useState<string | null>(null);
  const openedAlbum =
    albums.find((a) => a.title === openedAlbumTitle) ?? null;

  if (albums.length === 0) {
    return (
      <div
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-12 text-center flex flex-col items-center justify-center gap-3"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div className="w-11 h-11 rounded-full bg-[var(--th-surface-elevated)] border border-[var(--th-border)] flex items-center justify-center text-[var(--th-text-muted)]">
          <Disc3 className="w-5 h-5" />
        </div>
        <div className="space-y-1 max-w-md">
          <h2 className="text-base font-medium text-[var(--th-text-bright)]">No Albums Available</h2>
          <p className="text-xs text-[var(--th-text-muted)]">
            Import local audio files or album folders to inspect cover art, metadata, and tracklists.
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

  if (openedAlbum) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setOpenedAlbumTitle(null)}
          className="inline-flex items-center gap-2 text-xs font-medium text-[var(--th-text-secondary)] hover:text-[var(--th-text-bright)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Albums</span>
        </button>

        <div
          className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6 md:p-8"
          style={{ boxShadow: 'var(--th-shadow)' }}
        >
          <div className="flex flex-col md:flex-row gap-8 items-start md:items-end pb-8 border-b border-[var(--th-border)]">
            <ArtworkOrVinylThumb
              src={openedAlbum.coverArt}
              alt={openedAlbum.title}
              className="w-44 h-44 rounded-lg"
            />
            <div className="space-y-3 flex-1">
              <p className="text-xs font-mono text-[var(--th-text-muted)]">
                {openedAlbum.year} · {openedAlbum.tracks.length} tracks ·{' '}
                {openedAlbum.resolution}
              </p>
              <h2 className="text-2xl md:text-3xl font-semibold text-[var(--th-text-bright)]">
                {openedAlbum.title}
              </h2>
              <p className="text-sm text-[var(--th-text-secondary)]">{openedAlbum.artist}</p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onSelectTrack(openedAlbum.tracks[0])}
                  style={{
                    backgroundColor: 'var(--th-accent)',
                    color: 'var(--th-accent-fg)',
                  }}
                  className="px-5 py-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 hover:brightness-110 transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play Album</span>
                </button>
              </div>
            </div>
          </div>

          <div className="divide-y divide-[var(--th-border)] mt-2">
            {openedAlbum.tracks.map((track) => {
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
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="w-6 text-xs font-mono text-[var(--th-text-muted)] tabular-nums">
                      {String(track.trackNumber).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {track.title}
                      </p>
                      <p className="text-xs text-[var(--th-text-muted)] truncate">
                        {track.bpm} BPM · {track.folder}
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
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {albums.map((album) => (
        <div
          key={album.title}
          onClick={() => setOpenedAlbumTitle(album.title)}
          style={{ boxShadow: 'var(--th-shadow)' }}
          className="group cursor-pointer bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-4 hover:border-[var(--th-border-strong)] transition-colors"
        >
          <div className="aspect-square w-full overflow-hidden rounded-lg bg-[var(--th-surface-elevated)] mb-4 relative">
            <ArtworkOrVinylThumb
              src={album.coverArt}
              alt={album.title}
              className="w-full h-full rounded-lg border-0 group-hover:scale-[1.03] transition-transform duration-300"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectTrack(album.tracks[0]);
              }}
              aria-label={`Play ${album.title}`}
              style={{
                backgroundColor: 'var(--th-accent)',
                color: 'var(--th-accent-fg)',
              }}
              className="absolute bottom-3 right-3 w-10 h-10 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </button>
          </div>
          <h3 className="text-sm font-semibold text-[var(--th-text-bright)] truncate">
            {album.title}
          </h3>
          <p className="text-xs text-[var(--th-text-secondary)] truncate mt-0.5">
            {album.artist}
          </p>
          <p className="text-xs font-mono text-[var(--th-text-muted)] mt-2 truncate tabular-nums">
            {album.tracks.length} tracks · {album.resolution}
          </p>
        </div>
      ))}
    </div>
  );
}
