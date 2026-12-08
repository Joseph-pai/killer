import React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { AppMode, DriveInfo, SortField, SortOrder } from '../../types/ipc';
import { TreeView } from '../browser/TreeView';
import { DedupSourcePanel } from '../dedup/DedupSourcePanel';

interface LeftSidebarProps {
  mode: AppMode;
  drives: DriveInfo[];
  currentPath: string;
  onSelectPath: (path: string) => void;
  sortField: SortField;
  sortOrder: SortOrder;
  dedupSources: string[];
  onAddDedupSource: (path: string) => void;
  onRemoveDedupSource: (path: string) => void;
  onPickDedupFolder: () => void;
  dedupIncludeFiles: boolean;
  dedupIncludeFolders: boolean;
  onToggleDedupIncludeFiles: () => void;
  onToggleDedupIncludeFolders: () => void;
  dedupScanning: boolean;
  onStartDedupScan: () => void;
  onCancelDedupScan: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  mode,
  drives,
  currentPath,
  onSelectPath,
  sortField,
  sortOrder,
  dedupSources,
  onAddDedupSource,
  onRemoveDedupSource,
  onPickDedupFolder,
  dedupIncludeFiles,
  dedupIncludeFolders,
  onToggleDedupIncludeFiles,
  onToggleDedupIncludeFolders,
  dedupScanning,
  onStartDedupScan,
  onCancelDedupScan
}) => {
  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-slate-800 bg-slate-900/60">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {mode === 'browser' && '根狀圖／樹狀目錄'}
          {mode === 'dedup' && '比對來源清單'}
          {mode === 'audit' && '紀錄篩選與摘要'}
        </span>
        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
          {mode === 'browser' ? 'Tree View' : mode === 'dedup' ? 'Sources' : 'Audit'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {mode === 'browser' && (
          <TreeView
            drives={drives}
            currentPath={currentPath}
            onSelectPath={onSelectPath}
            sortField={sortField}
            sortOrder={sortOrder}
          />
        )}

        {mode === 'dedup' && (
          <DedupSourcePanel
            drives={drives}
            sourcePaths={dedupSources}
            onAddSource={onAddDedupSource}
            onRemoveSource={onRemoveDedupSource}
            onPickFolder={onPickDedupFolder}
            includeFiles={dedupIncludeFiles}
            includeFolders={dedupIncludeFolders}
            onToggleIncludeFiles={onToggleDedupIncludeFiles}
            onToggleIncludeFolders={onToggleDedupIncludeFolders}
            scanning={dedupScanning}
            onStartScan={onStartDedupScan}
            onCancelScan={onCancelDedupScan}
          />
        )}

        {mode === 'audit' && (
          <div className="space-y-2 p-1 text-xs text-slate-400">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-slate-200">
                <ShieldAlert className="h-4 w-4 text-emerald-400" />
                <span>安全操作稽核</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500">
                記錄所有新增、移動、垃圾桶刪除與失敗跳過清單，確保本機與外接硬碟操作皆可追蹤。
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
