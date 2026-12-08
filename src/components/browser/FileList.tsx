import React from 'react';
import { File as FileIcon, Folder, Image as ImageIcon, Music } from 'lucide-react';
import type { FileNode } from '../../types/ipc';
import { isAudioExtension } from '../../utils/mediaUtils';
import { formatBytes, formatDateTime } from '../../utils/sortAndFormat';

interface FileListProps {
  entries: FileNode[];
  selectedPaths: Set<string>;
  onSelectEntry: (entry: FileNode, event: React.MouseEvent) => void;
  onOpenFolder: (folderPath: string) => void;
  onPlayAudio?: (entry: FileNode) => void;
  loading: boolean;
  error: string | null;
}

function renderEntryIcon(entry: FileNode) {
  if (entry.isDirectory) {
    return <Folder className="h-4 w-4 shrink-0 text-amber-400" />;
  }
  if (entry.typeLabel.startsWith('圖片')) {
    return <ImageIcon className="h-4 w-4 shrink-0 text-emerald-400" />;
  }
  if (entry.typeLabel.startsWith('音訊')) {
    return <Music className="h-4 w-4 shrink-0 text-violet-400" />;
  }
  return <FileIcon className="h-4 w-4 shrink-0 text-slate-400" />;
}

export const FileList: React.FC<FileListProps> = ({
  entries,
  selectedPaths,
  onSelectEntry,
  onOpenFolder,
  onPlayAudio,
  loading,
  error
}) => {
  if (error) {
    return (
      <div className="m-4 rounded-lg border border-rose-800/60 bg-rose-950/30 p-4 text-xs text-rose-300">
        無法讀取目錄：{error}
      </div>
    );
  }

  if (loading && entries.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-xs text-slate-400">
        正在掃描目錄內容...
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-xs text-slate-500">
        此資料夾為空
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="sticky top-0 z-10 border-b border-slate-800 bg-slate-900/95 text-[11px] font-medium text-slate-400 backdrop-blur">
          <tr>
            <th className="px-4 py-2">名稱</th>
            <th className="w-28 px-3 py-2 text-right">大小</th>
            <th className="w-40 px-3 py-2">修改日期時間</th>
            <th className="w-32 px-3 py-2">類型</th>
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
                <td className="flex items-center gap-2 px-4 py-2">
                  {renderEntryIcon(entry)}
                  <span className="truncate font-medium">{entry.name}</span>
                </td>
                <td className="px-3 py-2 text-right font-mono text-[11px] text-slate-400">
                  {entry.isDirectory ? '-' : formatBytes(entry.size)}
                </td>
                <td className="px-3 py-2 font-mono text-[11px] text-slate-400">
                  {formatDateTime(entry.mtimeMs)}
                </td>
                <td className="px-3 py-2 text-[11px] text-slate-400">{entry.typeLabel}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
