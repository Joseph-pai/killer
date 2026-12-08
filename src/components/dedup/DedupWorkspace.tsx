import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CopyCheck,
  File as FileIcon,
  Folder,
  MoveRight,
  ShieldCheck,
  Trash2,
  XSquare
} from 'lucide-react';
import type { DedupGroup, DedupProgress } from '../../types/ipc';
import { formatBytes, formatDateTime } from '../../utils/sortAndFormat';

interface DedupWorkspaceProps {
  groups: DedupGroup[];
  checkedPaths: Set<string>;
  onToggleItem: (path: string) => void;
  onClearChecks: () => void;
  scanning: boolean;
  progress: DedupProgress | null;
  totalReclaimableBytes: number;
  checkedBytes: number;
  fullyCheckedGroupIds: Set<string>;
  onMoveChecked: () => void;
  onSafeTrashChecked: () => void;
  onSystemTrashChecked: () => void;
}

const PAGE_SIZE = 100;

export const DedupWorkspace: React.FC<DedupWorkspaceProps> = ({
  groups,
  checkedPaths,
  onToggleItem,
  onClearChecks,
  scanning,
  progress,
  totalReclaimableBytes,
  checkedBytes,
  fullyCheckedGroupIds,
  onMoveChecked,
  onSafeTrashChecked,
  onSystemTrashChecked
}) => {
  const [filter, setFilter] = useState<'all' | 'folder' | 'file'>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [groups, filter]);

  const filteredGroups = groups.filter((g) => filter === 'all' || g.kind === filter);
  const visibleGroups = filteredGroups.slice(0, visibleLimit);
  const folderGroupCount = groups.filter((g) => g.kind === 'folder').length;
  const fileGroupCount = groups.filter((g) => g.kind === 'file').length;
  const hasFullWipeoutRisk = fullyCheckedGroupIds.size > 0;

  if (scanning) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-sm text-slate-300">
        <CopyCheck className="h-12 w-12 animate-pulse text-sky-400" />
        <div className="text-base font-semibold">正在掃描與比對符合類型的檔案及資料夾...</div>
        {progress && (
          <div className="max-w-lg text-center text-slate-400">
            <div>
              已掃描 {progress.scannedFolders} 個資料夾、{progress.scannedFiles} 個檔案
            </div>
            <div className="mt-1 truncate font-mono text-xs text-slate-500">{progress.currentPath}</div>
          </div>
        )}
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="max-w-lg rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center">
          <CopyCheck className="mx-auto mb-3 h-12 w-12 text-amber-400" />
          <h2 className="text-lg font-semibold text-slate-100">重複檔案與完全一致資料夾比對</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            請於左側選擇來源資料夾與要比對的文件類型（例如文書文件、照片、音訊、影片），點擊「開始重複比對」即可列出重複項目。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Top summary & batch actions */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/50 px-4 py-3 text-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-md px-3 py-1.5 font-medium ${
              filter === 'all' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            全部 ({groups.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('folder')}
            className={`rounded-md px-3 py-1.5 font-medium ${
              filter === 'folder' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            重複資料夾 ({folderGroupCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('file')}
            className={`rounded-md px-3 py-1.5 font-medium ${
              filter === 'file' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            重複檔案 ({fileGroupCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">
            總可釋放：<strong className="text-slate-200">{formatBytes(totalReclaimableBytes)}</strong>｜已勾選：
            <strong className="text-emerald-400">
              {checkedPaths.size} 項 ({formatBytes(checkedBytes)})
            </strong>
          </span>

          <button
            type="button"
            disabled={checkedPaths.size === 0}
            onClick={onClearChecks}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            <XSquare className="h-4 w-4 text-slate-400" />
            <span>取消勾選</span>
          </button>

          <button
            type="button"
            disabled={checkedPaths.size === 0}
            onClick={onMoveChecked}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            <MoveRight className="h-4 w-4 text-sky-400" />
            <span>移動到…</span>
          </button>

          <button
            type="button"
            disabled={checkedPaths.size === 0}
            onClick={onSafeTrashChecked}
            title="移至本機安全回收區，可於「清理紀錄與復原」一鍵原地還原"
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-700/70 bg-amber-950/60 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-900/60 disabled:opacity-40"
          >
            <ShieldCheck className="h-4 w-4 text-amber-400" />
            <span>安全回收（可復原）</span>
          </button>

          <button
            type="button"
            disabled={checkedPaths.size === 0}
            onClick={onSystemTrashChecked}
            className="inline-flex items-center gap-1.5 rounded-md border border-rose-800/70 bg-rose-950/60 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/60 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4 text-rose-400" />
            <span>移至系統垃圾桶</span>
          </button>
        </div>
      </div>

      {hasFullWipeoutRisk && (
        <div className="flex shrink-0 items-center gap-2 border-b border-rose-800/70 bg-rose-950/50 px-4 py-2.5 text-sm text-rose-200">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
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
              className={`rounded-xl border p-4 text-sm transition ${
                isAllChecked
                  ? 'border-rose-700/80 bg-rose-950/20'
                  : 'border-slate-800 bg-slate-900/60'
              }`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  {group.kind === 'folder' ? (
                    <Folder className="h-5 w-5 text-amber-400" />
                  ) : (
                    <FileIcon className="h-5 w-5 text-sky-400" />
                  )}
                  <span className="font-semibold text-slate-100">{group.name}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                    {group.kind === 'folder' ? `完全一致資料夾 (${group.fileCount ?? 0} 檔)` : '重複檔案'}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span>共 {group.items.length} 份</span>
                  <span>單份 {formatBytes(group.unitSize)}</span>
                  <span className="font-medium text-emerald-400">可釋放 {formatBytes(group.reclaimableBytes)}</span>
                </div>
              </div>

              {isAllChecked && (
                <div className="mb-2.5 flex items-center gap-2 rounded bg-rose-950/60 px-3 py-1.5 text-xs text-rose-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>警告：此群組所有複本皆被勾選，執行刪除將導致無任何保留副本！</span>
                </div>
              )}

              <ul className="space-y-1.5">
                {group.items.map((item) => {
                  const checked = checkedPaths.has(item.path);
                  return (
                    <li key={item.path}>
                      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-800/70 bg-slate-950/70 px-3 py-2 hover:border-slate-700">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleItem(item.path)}
                            className="h-4 w-4 accent-rose-500"
                          />
                          <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-200" title={item.path}>
                            {item.path}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-xs text-slate-400">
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

        {filteredGroups.length > visibleLimit && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
            >
              顯示更多（剩餘 {filteredGroups.length - visibleLimit} 組）
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
