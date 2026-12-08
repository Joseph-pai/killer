import React, { useState } from 'react';
import { AlertTriangle, CopyCheck, File as FileIcon, Folder, MoveRight, Trash2 } from 'lucide-react';
import type { DedupGroup, DedupProgress } from '../../types/ipc';
import { formatBytes, formatDateTime } from '../../utils/sortAndFormat';

interface DedupWorkspaceProps {
  groups: DedupGroup[];
  checkedPaths: Set<string>;
  onToggleItem: (path: string) => void;
  scanning: boolean;
  progress: DedupProgress | null;
  totalReclaimableBytes: number;
  checkedBytes: number;
  fullyCheckedGroupIds: Set<string>;
  onMoveChecked: () => void;
  onDeleteChecked: () => void;
}

export const DedupWorkspace: React.FC<DedupWorkspaceProps> = ({
  groups,
  checkedPaths,
  onToggleItem,
  scanning,
  progress,
  totalReclaimableBytes,
  checkedBytes,
  fullyCheckedGroupIds,
  onMoveChecked,
  onDeleteChecked
}) => {
  const [filter, setFilter] = useState<'all' | 'folder' | 'file'>('all');

  const visibleGroups = groups.filter((g) => filter === 'all' || g.kind === filter);
  const folderGroupCount = groups.filter((g) => g.kind === 'folder').length;
  const fileGroupCount = groups.filter((g) => g.kind === 'file').length;
  const hasFullWipeoutRisk = fullyCheckedGroupIds.size > 0;

  if (scanning) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-xs text-slate-300">
        <CopyCheck className="h-10 w-10 animate-pulse text-sky-400" />
        <div className="text-sm font-semibold">正在深度掃描與比對檔案及資料夾...</div>
        {progress && (
          <div className="max-w-md text-center text-slate-400">
            <div>
              已掃描 {progress.scannedFolders} 個資料夾、{progress.scannedFiles} 個檔案
            </div>
            <div className="mt-1 truncate font-mono text-[11px] text-slate-500">{progress.currentPath}</div>
          </div>
        )}
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="max-w-lg rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center">
          <CopyCheck className="mx-auto mb-3 h-10 w-10 text-amber-400" />
          <h2 className="text-base font-semibold text-slate-100">重複檔案與完全一致資料夾比對</h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            請於左側「比對來源清單」加入一個或多個資料夾／外接硬碟，點擊「開始重複比對」即可列出名稱、大小、修改時間一致的重複項目。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Top summary & batch actions */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/50 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-md px-2.5 py-1 ${
              filter === 'all' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            全部 ({groups.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('folder')}
            className={`rounded-md px-2.5 py-1 ${
              filter === 'folder' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            重複資料夾 ({folderGroupCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('file')}
            className={`rounded-md px-2.5 py-1 ${
              filter === 'file' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            重複檔案 ({fileGroupCount})
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-slate-400">
            總可釋放：<strong className="text-slate-200">{formatBytes(totalReclaimableBytes)}</strong>｜已勾選：
            <strong className="text-emerald-400">
              {checkedPaths.size} 項 ({formatBytes(checkedBytes)})
            </strong>
          </span>

          <button
            type="button"
            disabled={checkedPaths.size === 0}
            onClick={onMoveChecked}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            <MoveRight className="h-3.5 w-3.5 text-sky-400" />
            <span>勾選移動到…</span>
          </button>
          <button
            type="button"
            disabled={checkedPaths.size === 0}
            onClick={onDeleteChecked}
            className="inline-flex items-center gap-1 rounded-md border border-rose-800/70 bg-rose-950/60 px-2.5 py-1 text-rose-200 hover:bg-rose-900/60 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-400" />
            <span>勾選移至垃圾桶</span>
          </button>
        </div>
      </div>

      {hasFullWipeoutRisk && (
        <div className="flex shrink-0 items-center gap-2 border-b border-rose-800/70 bg-rose-950/50 px-4 py-2 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>
            <strong>防呆警告：</strong>有 {fullyCheckedGroupIds.size} 個重複群組已勾選「全部項目」，建議每個群組至少保留 1 份原始檔案或資料夾！
          </span>
        </div>
      )}

      {/* Group Cards */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {visibleGroups.map((group) => {
          const isAllChecked = fullyCheckedGroupIds.has(group.id);
          return (
            <div
              key={group.id}
              className={`rounded-xl border p-3.5 text-xs transition ${
                isAllChecked
                  ? 'border-rose-700/80 bg-rose-950/20'
                  : 'border-slate-800 bg-slate-900/60'
              }`}
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                <div className="flex items-center gap-2">
                  {group.kind === 'folder' ? (
                    <Folder className="h-4 w-4 text-amber-400" />
                  ) : (
                    <FileIcon className="h-4 w-4 text-sky-400" />
                  )}
                  <span className="font-semibold text-slate-100">{group.name}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                    {group.kind === 'folder' ? `完全一致資料夾 (${group.fileCount ?? 0} 檔)` : '重複檔案'}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <span>共 {group.items.length} 份</span>
                  <span>單份 {formatBytes(group.unitSize)}</span>
                  <span className="text-emerald-400">可釋放 {formatBytes(group.reclaimableBytes)}</span>
                </div>
              </div>

              {isAllChecked && (
                <div className="mb-2 flex items-center gap-1.5 rounded bg-rose-950/60 px-2.5 py-1 text-[11px] text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>警告：此群組所有複本皆被勾選，執行刪除將導致無任何保留副本！</span>
                </div>
              )}

              <ul className="space-y-1.5">
                {group.items.map((item) => {
                  const checked = checkedPaths.has(item.path);
                  return (
                    <li key={item.path}>
                      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-800/70 bg-slate-950/70 px-3 py-1.5 hover:border-slate-700">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleItem(item.path)}
                            className="accent-rose-500"
                          />
                          <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-200" title={item.path}>
                            {item.path}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-slate-400">
                          {formatDateTime(item.mtimeMs)}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
};
