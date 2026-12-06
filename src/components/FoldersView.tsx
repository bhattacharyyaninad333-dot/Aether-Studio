import { useMemo, useRef, useState } from 'react';
import { Folder, FolderPlus, Music, Play, Upload } from 'lucide-react';
import { Track } from '@/src/types/audio';
import { formatDuration } from '@/src/data/library';

interface FoldersViewProps {
  tracks: Track[];
  currentTrack: Track | null;
  onSelectTrack: (track: Track) => void;
  onImportFiles: (files: FileList) => void;
}

export function FoldersView({
  tracks,
  currentTrack,
  onSelectTrack,
  onImportFiles,
}: FoldersViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const folders = useMemo(() => {
    const map = new Map<string, Track[]>();
    for (const t of tracks) {
      const arr = map.get(t.folder) ?? [];
      arr.push(t);
      map.set(t.folder, arr);
    }
    return Array.from(map.entries())
      .map(([path, list]) => ({
        path,
        tracks: list.sort((a, b) => a.title.localeCompare(b.title)),
      }))
      .sort((a, b) => a.path.localeCompare(b.path));
  }, [tracks]);

  const [selectedFolder, setSelectedFolder] = useState<string>(
    folders[0]?.path ?? ''
  );

  const activeFolder =
    folders.find((f) => f.path === selectedFolder) ?? folders[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Local Audio Import Bar */}
      <div
        className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ boxShadow: 'var(--th-shadow)' }}
      >
        <div>
          <h2 className="text-sm font-semibold text-[var(--th-text-bright)]">
            Directory Browser & Local Audio Mount
          </h2>
          <p className="text-xs text-[var(--th-text-muted)] mt-0.5">
            Browse curated studio folders or mount local FLAC, WAV, MP3, and M4A directories directly into the DSP chain.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onImportFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <input
            ref={folderInputRef}
            type="file"
            multiple
            webkitdirectory=""
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onImportFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-lg border border-[var(--th-border-strong)] text-xs font-medium text-[var(--th-text)] hover:border-[var(--th-accent-border)] hover:text-[var(--th-accent)] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Add Audio Files</span>
          </button>
          <button
            type="button"
            onClick={() => folderInputRef.current?.click()}
            style={{
              backgroundColor: 'var(--th-accent)',
              color: 'var(--th-accent-fg)',
            }}
            className="px-3.5 py-2 rounded-lg text-xs font-medium hover:brightness-110 transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Mount Folder</span>
          </button>
        </div>
      </div>

      {/* Folder Tree + Contents */}
      {folders.length === 0 ? (
        <div
          className="bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-10 text-center"
          style={{ boxShadow: 'var(--th-shadow)' }}
        >
          <p className="text-sm font-medium text-[var(--th-text-bright)]">
            No folders mounted yet
          </p>
          <p className="text-xs text-[var(--th-text-muted)] mt-1">
            Use Add Audio Files or Mount Folder above to load tracks and local folder cover art.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className="lg:col-span-4 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl divide-y divide-[var(--th-border)] overflow-hidden"
          style={{ boxShadow: 'var(--th-shadow)' }}
        >
          {folders.map((folder) => {
            const isSelected = activeFolder?.path === folder.path;
            return (
              <button
                key={folder.path}
                type="button"
                onClick={() => setSelectedFolder(folder.path)}
                className={`w-full p-4 flex items-center justify-between gap-3 text-left transition-colors ${
                  isSelected
                    ? 'bg-[var(--th-surface-elevated)]'
                    : 'hover:bg-[var(--th-surface-hover)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Folder
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-[var(--th-accent)]' : 'text-[var(--th-text-muted)]'
                    }`}
                  />
                  <span
                    className={`text-xs font-mono truncate ${
                      isSelected ? 'text-[var(--th-accent)]' : 'text-[var(--th-text)]'
                    }`}
                  >
                    {folder.path}
                  </span>
                </div>
                <span className="text-xs font-mono text-[var(--th-text-muted)] tabular-nums shrink-0">
                  {folder.tracks.length}
                </span>
              </button>
            );
          })}
        </div>

        {activeFolder && (
          <div
            className="lg:col-span-8 bg-[var(--th-surface)] border border-[var(--th-border)] rounded-xl p-6"
            style={{ boxShadow: 'var(--th-shadow)' }}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--th-border)]">
              <div>
                <p className="text-xs font-mono text-[var(--th-text-muted)]">Directory Path</p>
                <h3 className="text-base font-mono font-medium text-[var(--th-text-bright)] mt-0.5">
                  {activeFolder.path}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectTrack(activeFolder.tracks[0])}
                style={{
                  backgroundColor: 'var(--th-accent)',
                  color: 'var(--th-accent-fg)',
                }}
                className="px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 hover:brightness-110 transition-all whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Folder</span>
              </button>
            </div>

            <div className="divide-y divide-[var(--th-border)] mt-2">
              {activeFolder.tracks.map((track) => {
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
                      <Music className="w-4 h-4 text-[var(--th-text-muted)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {track.title}
                        </p>
                        <p className="text-xs text-[var(--th-text-muted)] truncate">
                          {track.artist} · {track.sampleRateLabel} · {track.format}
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
      )}
    </div>
  );
}
