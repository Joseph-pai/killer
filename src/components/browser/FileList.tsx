import React from 'react';
import { File as FileIcon, Folder, Image as ImageIcon, Music } from 'lucide-react';
import type { FileNode, ThumbnailSize } from '../../types/ipc';
import { buildMediaUrl, isAudioExtension, isImageExtension } from '../../utils/mediaUtils';
import { formatBytes, formatDateTime } from '../../utils/sortAndFormat';

interface FileListProps {
  entries: FileNode[];
  selectedPaths: Set<string>;
  thumbnailSize: ThumbnailSize;
  onSelectEntry: (entry: FileNode, event: React.MouseEvent) => void;
  onOpenFolder: (folderPath: string) => void;
  onPlayAudio?: (entry: FileNode) => void;
  loading: boolean;
  error: string | null;
}

const LIST_THUMB_CLASSES: Record<ThumbnailSize, { box: string; px: number }> = {
  sm: { box: 'h-6 w-6', px: 96 },
  md: { box: 'h-9 w-9', px: 128 },
  lg: { box: 'h-12 w-12', px: 160 },
  xl: { box: 'h-16 w-16', px: 200 }
};

function renderEntryIcon(entry: FileNode, thumbnailSize: ThumbnailSize) {
  if (entry.isDirectory) {
    return <Folder className="h-5 w-5 shrink-0 text-amber-400" />;
  }
  if (isImageExtension(entry.extension)) {
    const cfg = LIST_THUMB_CLASSES[thumbnailSize];
    return (
      <img
        src={buildMediaUrl(entry.path, cfg.px)}
        alt=""
        loading="lazy"
        className={`${cfg.box} shrink-0 rounded border border-slate-700 bg-slate-900 object-cover`}
      />
    );
  }
  if (entry.typeLabel.startsWith('圖片')) {
    return <ImageIcon className="h-5 w-5 shrink-0 text-emerald-400" />;
  }
  if (entry.typeLabel.startsWith('音訊')) {
    return <Music className="h-5 w-5 shrink-0 text-violet-400" />;
  }
  return <FileIcon className="h-5 w-5 shrink-0 text-slate-400" />;
}

export const FileList: React.FC<FileListProps> = ({
  entries,
  selectedPaths,
  thumbnailSize,
  onSelectEntry,
  onOpenFolder,
  onPlayAudio,
  loading,
  error
}) => {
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
    <div className="h-full overflow-y-auto">
      <table className="w-full table-fixed border-collapse text-left text-sm">
        <thead className="sticky top-0 z-10 border-b border-slate-800 bg-slate-900/95 text-xs font-medium text-slate-400 backdrop-blur">
          <tr>
            <th className="px-4 py-2.5">名稱</th>
            <th className="w-28 px-3 py-2.5 text-right">大小</th>
            <th className="w-44 px-3 py-2.5">修改日期時間</th>
            <th className="w-36 px-3 py-2.5">類型</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/50">
          {entries.map((entry) => {
            const isSelected = selectedPaths.has(entry.path);
            return (
              <tr
                key={entry.path}
                onClick={(e) => onSelectEntry(entry, e)}
                onDoubleClick={() => {
                  if (entry.isDirectory) {
                    onOpenFolder(entry.path);
                  } else if (isAudioExtension(entry.extension) && onPlayAudio) {
                    onPlayAudio(entry);
                  }
                }}
                className={`cursor-pointer select-none transition ${
                  isSelected
                    ? 'bg-sky-600/20 text-sky-100'
                    : 'text-slate-300 hover:bg-slate-900/80'
                }`}
              >
                <td className="px-4 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {renderEntryIcon(entry, thumbnailSize)}
                    <span className="truncate font-medium">{entry.name}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-400">
                  {entry.isDirectory ? '-' : formatBytes(entry.size)}
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-slate-400">
                  {formatDateTime(entry.mtimeMs)}
                </td>
                <td className="truncate px-3 py-2.5 text-xs text-slate-400">{entry.typeLabel}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
