import React, { useState } from 'react';
import {
  ArrowUp,
  CheckSquare,
  FolderPlus,
  LayoutGrid,
  List,
  MoveRight,
  ShieldCheck,
  Trash2,
  XSquare
} from 'lucide-react';
import type {
  AppMode,
  AuditEntry,
  DedupGroup,
  DedupProgress,
  FileNode,
  ThumbnailSize
} from '../../types/ipc';
import { AuditLogView } from '../audit/AuditLogView';
import { FileList } from '../browser/FileList';
import { ThumbnailGrid } from '../browser/ThumbnailGrid';
import { DedupWorkspace } from '../dedup/DedupWorkspace';

interface MainWorkspaceProps {
  mode: AppMode;
  currentPath: string;
  entries: FileNode[];
  selectedPaths: Set<string>;
  onSelectEntry: (entry: FileNode, event: React.MouseEvent) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onOpenFolder: (folderPath: string) => void;
  onNavigateUp: () => void;
  canNavigateUp: boolean;
  onRequestNewFolder: () => void;
  onRequestMove: () => void;
  onRequestSafeTrash: () => void;
  onRequestDelete: () => void;
  loading: boolean;
  error: string | null;
  thumbnailSize: ThumbnailSize;
  onPlayAudio: (entry: FileNode) => void;
  auditLogs: AuditEntry[];
  onRefreshAuditLogs: () => void;
  onClearAuditLogs: () => void;
  onRestoreAuditEntry: (entryId: string) => void;
  dedupGroups: DedupGroup[];
  dedupCheckedPaths: Set<string>;
  onToggleDedupItem: (path: string) => void;
  onClearDedupChecks: () => void;
  dedupScanning: boolean;
  dedupProgress: DedupProgress | null;
  dedupTotalReclaimBytes: number;
  dedupCheckedBytes: number;
  fullyCheckedGroupIds: Set<string>;
  onMoveDedupChecked: () => void;
  onSafeTrashDedupChecked: () => void;
  onSystemTrashDedupChecked: () => void;
}

export const MainWorkspace: React.FC<MainWorkspaceProps> = ({
  mode,
  currentPath,
  entries,
  selectedPaths,
  onSelectEntry,
  onSelectAll,
  onClearSelection,
  onOpenFolder,
  onNavigateUp,
  canNavigateUp,
  onRequestNewFolder,
  onRequestMove,
  onRequestSafeTrash,
  onRequestDelete,
  loading,
  error,
  thumbnailSize,
  onPlayAudio,
  auditLogs,
  onRefreshAuditLogs,
  onClearAuditLogs,
  onRestoreAuditEntry,
  dedupGroups,
  dedupCheckedPaths,
  onToggleDedupItem,
  onClearDedupChecks,
  dedupScanning,
  dedupProgress,
  dedupTotalReclaimBytes,
  dedupCheckedBytes,
  fullyCheckedGroupIds,
  onMoveDedupChecked,
  onSafeTrashDedupChecked,
  onSystemTrashDedupChecked
}) => {
  const [viewType, setViewType] = useState<'list' | 'grid'>('list');
  const hasSelection = selectedPaths.size > 0;

  return (
    <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-slate-950">
      {/* Sub-toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-900/40 px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-sm text-slate-400">
          {mode === 'browser' && (
            <>
              <button
                type="button"
                onClick={onNavigateUp}
                disabled={!canNavigateUp}
                title="返回上一層資料夾"
                className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" />
                <span>上一層</span>
              </button>
              <span className="truncate font-mono text-xs text-slate-300" title={currentPath}>
                {currentPath || '尚未選取目錄'}
              </span>
              <span className="shrink-0 rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                {entries.length} 項
              </span>
            </>
          )}
          {mode === 'dedup' && <span>比對條件：名稱 ＋ 大小 ＋ 修改日期時間（自動略過系統／暫存目錄）</span>}
          {mode === 'audit' && <span>本機操作紀錄與一鍵復原（Audit Log）</span>}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {mode === 'browser' && (
            <>
              <div className="flex items-center rounded-md border border-slate-700 bg-slate-900 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewType('list')}
                  title="列表檢視"
                  className={`rounded p-1.5 ${viewType === 'list' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewType('grid')}
                  title="縮圖網格檢視"
                  className={`rounded p-1.5 ${viewType === 'grid' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={onSelectAll}
                disabled={entries.length === 0}
                title="全選目前目錄項目"
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
              >
                <CheckSquare className="h-4 w-4" />
                <span>全選</span>
              </button>
              <button
                type="button"
                onClick={onClearSelection}
                disabled={!hasSelection}
                title="取消勾選"
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
              >
                <XSquare className="h-4 w-4" />
                <span>取消勾選</span>
              </button>
              <button
                type="button"
                onClick={onRequestNewFolder}
                disabled={!currentPath}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
              >
                <FolderPlus className="h-4 w-4 text-sky-400" />
                <span>新增資料夾</span>
              </button>
              <button
                type="button"
                onClick={onRequestMove}
                disabled={!hasSelection}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
              >
                <MoveRight className="h-4 w-4 text-sky-400" />
                <span>移動到…</span>
              </button>
              <button
                type="button"
                onClick={onRequestSafeTrash}
                disabled={!hasSelection}
                title="移至安全回收區，可於「清理紀錄與復原」一鍵還原"
                className="inline-flex items-center gap-1 rounded-md border border-amber-700/70 bg-amber-950/60 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-900/60 disabled:opacity-40"
              >
                <ShieldCheck className="h-4 w-4 text-amber-400" />
                <span>安全回收</span>
              </button>
              <button
                type="button"
                onClick={onRequestDelete}
                disabled={!hasSelection}
                className="inline-flex items-center gap-1 rounded-md border border-rose-800/70 bg-rose-950/60 px-2.5 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-900/60 disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4 text-rose-400" />
                <span>移至垃圾桶</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {mode === 'browser' &&
          (viewType === 'list' ? (
            <FileList
              entries={entries}
              selectedPaths={selectedPaths}
              thumbnailSize={thumbnailSize}
              onSelectEntry={onSelectEntry}
              onOpenFolder={onOpenFolder}
              onPlayAudio={onPlayAudio}
              loading={loading}
              error={error}
            />
          ) : (
            <ThumbnailGrid
              entries={entries}
              selectedPaths={selectedPaths}
              thumbnailSize={thumbnailSize}
              onSelectEntry={onSelectEntry}
              onOpenFolder={onOpenFolder}
              onPlayAudio={onPlayAudio}
              loading={loading}
              error={error}
            />
          ))}

        {mode === 'dedup' && (
          <DedupWorkspace
            groups={dedupGroups}
            checkedPaths={dedupCheckedPaths}
            onToggleItem={onToggleDedupItem}
            onClearChecks={onClearDedupChecks}
            scanning={dedupScanning}
            progress={dedupProgress}
            totalReclaimableBytes={dedupTotalReclaimBytes}
            checkedBytes={dedupCheckedBytes}
            fullyCheckedGroupIds={fullyCheckedGroupIds}
            onMoveChecked={onMoveDedupChecked}
            onSafeTrashChecked={onSafeTrashDedupChecked}
            onSystemTrashChecked={onSystemTrashDedupChecked}
          />
        )}

        {mode === 'audit' && (
          <AuditLogView
            logs={auditLogs}
            onRefresh={onRefreshAuditLogs}
            onClear={onClearAuditLogs}
            onRestore={onRestoreAuditEntry}
          />
        )}
      </div>
    </main>
  );
};
