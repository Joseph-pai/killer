import React from 'react';
import { File as FileIcon, Folder, Music, Play } from 'lucide-react';
import type { FileNode, ThumbnailSize } from '../../types/ipc';
import { buildMediaUrl, getThumbnailConfig, isAudioExtension, isImageExtension } from '../../utils/mediaUtils';
import { formatBytes } from '../../utils/sortAndFormat';

interface ThumbnailGridProps {
  entries: FileNode[];
  selectedPaths: Set<string>;
  thumbnailSize: ThumbnailSize;
  onSelectEntry: (entry: FileNode, event: React.MouseEvent) => void;
  onOpenFolder: (folderPath: string) => void;
  onPlayAudio: (entry: FileNode) => void;
  loading: boolean;
  error: string | null;
}

export const ThumbnailGrid: React.FC<ThumbnailGridProps> = ({
  entries,
  selectedPaths,
  thumbnailSize,
  onSelectEntry,
  onOpenFolder,
  onPlayAudio,
  loading,
  error
}) => {
  const { gridClass, imgHeightClass, px } = getThumbnailConfig(thumbnailSize);

  if (error) {
    return (
      <div className="m-4 rounded-lg border border-rose-800/60 bg-rose-950/30 p-4 text-sm text-rose-300">
        無法讀取目錄：{error}
      </div>
    );
  }

  if (loading && entries.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-400">
        正在掃描目錄內容...
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-500">
        此資料夾為空
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4">
      <div className={`grid gap-3 ${gridClass}`}>
        {entries.map((entry) => {
          const isSelected = selectedPaths.has(entry.path);
          const isImage = !entry.isDirectory && isImageExtension(entry.extension);
          const isAudio = !entry.isDirectory && isAudioExtension(entry.extension);

          return (
            <div
              key={entry.path}
              onClick={(e) => onSelectEntry(entry, e)}
              onDoubleClick={() => {
                if (entry.isDirectory) onOpenFolder(entry.path);
                else if (isAudio) onPlayAudio(entry);
              }}
              className={`group flex cursor-pointer select-none flex-col overflow-hidden rounded-xl border p-2.5 transition ${
                isSelected
                  ? 'border-sky-500 bg-sky-600/20 shadow-md shadow-sky-950/50'
                  : 'border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div
                className={`relative flex w-full items-center justify-center overflow-hidden rounded-lg bg-slate-950 ${imgHeightClass}`}
              >
                {isImage ? (
                  <img
                    src={buildMediaUrl(entry.path, px)}
                    alt={entry.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                  />
                ) : entry.isDirectory ? (
                  <Folder className="h-12 w-12 text-amber-400/90" />
                ) : isAudio ? (
                  <div className="flex flex-col items-center gap-2">
                    <Music className="h-10 w-10 text-violet-400" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayAudio(entry);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-violet-500"
                    >
                      <Play className="h-3 w-3" />
                      <span>試聽</span>
                    </button>
                  </div>
                ) : (
                  <FileIcon className="h-10 w-10 text-slate-500" />
                )}
              </div>

              <div className="mt-2 min-w-0">
                <div className="truncate text-sm font-medium text-slate-200" title={entry.name}>
                  {entry.name}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {entry.isDirectory ? '資料夾' : formatBytes(entry.size)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
