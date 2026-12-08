import React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { AppMode, DedupFileCategory, DriveInfo, SortField, SortOrder } from '../../types/ipc';
import { TreeView } from '../browser/TreeView';
import { DedupSourcePanel } from '../dedup/DedupSourcePanel';

interface LeftSidebarProps {
  width: number;
  mode: AppMode;
  drives: DriveInfo[];
  currentPath: string;
  onSelectPath: (path: string) => void;
  sortField: SortField;
  sortOrder: SortOrder;
  showHidden: boolean;
  dedupSources: string[];
  onAddDedupSource: (path: string) => void;
  onRemoveDedupSource: (path: string) => void;
  onPickDedupFolder: () => void;
  dedupIncludeFiles: boolean;
  dedupIncludeFolders: boolean;
  onToggleDedupIncludeFiles: () => void;
  onToggleDedupIncludeFolders: () => void;
  dedupCrossSourceOnly: boolean;
  dedupMatchParentStructure: boolean;
  onToggleDedupCrossSourceOnly: () => void;
  onToggleDedupMatchParentStructure: () => void;
  dedupFileCategories: DedupFileCategory[];
  onToggleDedupFileCategory: (cat: DedupFileCategory) => void;
  dedupCustomExtensionsText: string;
  onChangeDedupCustomExtensionsText: (val: string) => void;
  dedupScanning: boolean;
  onStartDedupScan: () => void;
  onCancelDedupScan: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  width,
  mode,
  drives,
  currentPath,
  onSelectPath,
  sortField,
  sortOrder,
  showHidden,
  dedupSources,
  onAddDedupSource,
  onRemoveDedupSource,
  onPickDedupFolder,
  dedupIncludeFiles,
  dedupIncludeFolders,
  onToggleDedupIncludeFiles,
  onToggleDedupIncludeFolders,
  dedupCrossSourceOnly,
  dedupMatchParentStructure,
  onToggleDedupCrossSourceOnly,
  onToggleDedupMatchParentStructure,
  dedupFileCategories,
  onToggleDedupFileCategory,
  dedupCustomExtensionsText,
  onChangeDedupCustomExtensionsText,
  dedupScanning,
  onStartDedupScan,
  onCancelDedupScan
}) => {
  return (
    <aside
      style={{ width: `${width}px` }}
      className="flex shrink-0 flex-col border-r border-slate-800 bg-slate-900/60"
    >
      <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          {mode === 'browser' && '根狀圖／樹狀目錄'}
          {mode === 'dedup' && '比對來源清單'}
          {mode === 'audit' && '紀錄篩選與摘要'}
        </span>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
          {mode === 'browser' ? 'Tree View' : mode === 'dedup' ? 'Sources' : 'Audit'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5">
        {mode === 'browser' && (
          <TreeView
            drives={drives}
            currentPath={currentPath}
            onSelectPath={onSelectPath}
            sortField={sortField}
            sortOrder={sortOrder}
            showHidden={showHidden}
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
            crossSourceOnly={dedupCrossSourceOnly}
            matchParentStructure={dedupMatchParentStructure}
            onToggleCrossSourceOnly={onToggleDedupCrossSourceOnly}
            onToggleMatchParentStructure={onToggleDedupMatchParentStructure}
            fileCategories={dedupFileCategories}
            onToggleFileCategory={onToggleDedupFileCategory}
            customExtensionsText={dedupCustomExtensionsText}
            onChangeCustomExtensionsText={onChangeDedupCustomExtensionsText}
            scanning={dedupScanning}
            onStartScan={onStartDedupScan}
            onCancelScan={onCancelDedupScan}
          />
        )}

        {mode === 'audit' && (
          <div className="space-y-2 p-1 text-sm text-slate-400">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="mb-1.5 flex items-center gap-2 font-medium text-slate-200">
                <ShieldAlert className="h-5 w-5 text-emerald-400" />
                <span>安全操作稽核與復原</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                記錄所有新增、移動、安全回收與系統垃圾桶刪除；凡「移動」與「安全回收區」操作皆支援一鍵還原至原位置。
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
