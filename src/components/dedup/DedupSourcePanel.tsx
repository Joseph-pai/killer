import React from 'react';
import { FolderPlus, HardDrive, Play, Square, Trash2, Usb } from 'lucide-react';
import type { DriveInfo } from '../../types/ipc';

interface DedupSourcePanelProps {
  drives: DriveInfo[];
  sourcePaths: string[];
  onAddSource: (path: string) => void;
  onRemoveSource: (path: string) => void;
  onPickFolder: () => void;
  includeFiles: boolean;
  includeFolders: boolean;
  onToggleIncludeFiles: () => void;
  onToggleIncludeFolders: () => void;
  scanning: boolean;
  onStartScan: () => void;
  onCancelScan: () => void;
}

export const DedupSourcePanel: React.FC<DedupSourcePanelProps> = ({
  drives,
  sourcePaths,
  onAddSource,
  onRemoveSource,
  onPickFolder,
  includeFiles,
  includeFolders,
  onToggleIncludeFiles,
  onToggleIncludeFolders,
  scanning,
  onStartScan,
  onCancelScan
}) => {
  return (
    <div className="flex flex-col gap-3 p-1 text-xs">
      <button
        type="button"
        onClick={onPickFolder}
        disabled={scanning}
        className="flex items-center justify-center gap-1.5 rounded-lg border border-sky-700/70 bg-sky-950/50 px-3 py-2 font-medium text-sky-200 transition hover:bg-sky-900/50 disabled:opacity-50"
      >
        <FolderPlus className="h-4 w-4 text-sky-400" />
        <span>加入比對資料夾…</span>
      </button>

      {/* Quick add from detected drives */}
      {drives.length > 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-2.5">
          <div className="mb-1.5 text-[11px] font-medium text-slate-400">快速加入已偵測裝置</div>
          <div className="flex flex-wrap gap-1.5">
            {drives.map((drive) => {
              const added = sourcePaths.includes(drive.mountPath);
              return (
                <button
                  key={drive.id}
                  type="button"
                  disabled={added || scanning}
                  onClick={() => onAddSource(drive.mountPath)}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 transition hover:border-sky-600 disabled:opacity-40"
                >
                  {drive.type === 'external' ? (
                    <Usb className="h-3 w-3 text-amber-400" />
                  ) : (
                    <HardDrive className="h-3 w-3 text-sky-400" />
                  )}
                  <span className="max-w-[140px] truncate">{drive.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected sources */}
      <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
        <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
          <span>已選比對來源 ({sourcePaths.length})</span>
        </div>

        {sourcePaths.length === 0 ? (
          <p className="text-[11px] leading-relaxed text-slate-500">
            請加入一個或多個資料夾／外接硬碟路徑以進行重複比對。
          </p>
        ) : (
          <ul className="space-y-1.5">
            {sourcePaths.map((p) => (
              <li
                key={p}
                className="flex items-center justify-between gap-2 rounded bg-slate-900 px-2 py-1.5"
              >
                <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-slate-200" title={p}>
                  {p}
                </span>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => onRemoveSource(p)}
                  title="移除來源"
                  className="shrink-0 text-slate-500 hover:text-rose-400 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Options */}
      <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-[11px] text-slate-300">
        <div className="font-medium text-slate-400">比對範圍</div>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={includeFolders}
            onChange={onToggleIncludeFolders}
            disabled={scanning}
            className="accent-sky-500"
          />
          <span>完全一致的重複資料夾</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={includeFiles}
            onChange={onToggleIncludeFiles}
            disabled={scanning}
            className="accent-sky-500"
          />
          <span>重複檔案（名稱＋大小＋時間）</span>
        </label>
      </div>

      {/* Start / Cancel */}
      {scanning ? (
        <button
          type="button"
          onClick={onCancelScan}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 font-medium text-white transition hover:bg-rose-500"
        >
          <Square className="h-3.5 w-3.5" />
          <span>停止比對掃描</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={sourcePaths.length === 0 || (!includeFiles && !includeFolders)}
          onClick={onStartScan}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 font-medium text-white transition hover:bg-sky-500 disabled:opacity-40"
        >
          <Play className="h-3.5 w-3.5" />
          <span>開始重複比對</span>
        </button>
      )}
    </div>
  );
};
