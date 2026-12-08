import React from 'react';
import { ArrowUp, CheckSquare, CopyCheck, FolderPlus, MoveRight, Trash2 } from 'lucide-react';
import type { AppMode, AuditEntry, FileNode } from '../../types/ipc';
import { AuditLogView } from '../audit/AuditLogView';
import { FileList } from '../browser/FileList';

interface MainWorkspaceProps {
  mode: AppMode;
  currentPath: string;
  entries: FileNode[];
  selectedPaths: Set<string>;
  onSelectEntry: (entry: FileNode, event: React.MouseEvent) => void;
  onSelectAll: () => void;
  onOpenFolder: (folderPath: string) => void;
  onNavigateUp: () => void;
  canNavigateUp: boolean;
  onRequestNewFolder: () => void;
  onRequestMove: () => void;
  onRequestDelete: () => void;
  loading: boolean;
  error: string | null;
  auditLogs: AuditEntry[];
  onRefreshAuditLogs: () => void;
  onClearAuditLogs: () => void;
}

export const MainWorkspace: React.FC<MainWorkspaceProps> = ({
  mode,
  currentPath,
  entries,
  selectedPaths,
  onSelectEntry,
  onSelectAll,
  onOpenFolder,
  onNavigateUp,
  canNavigateUp,
  onRequestNewFolder,
  onRequestMove,
  onRequestDelete,
  loading,
  error,
  auditLogs,
  onRefreshAuditLogs,
  onClearAuditLogs
}) => {
  const hasSelection = selectedPaths.size > 0;

  return (
    <main className="flex flex-1 flex-col overflow-hidden bg-slate-950">
      {/* Sub-toolbar */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-900/40 px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-xs text-slate-400">
          {mode === 'browser' && (
            <>
              <button
                type="button"
                onClick={onNavigateUp}
                disabled={!canNavigateUp}
                title="返回上一層資料夾"
                className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
              >
                <ArrowUp className="h-3 w-3" />
                <span>上一層</span>
              </button>
              <span className="truncate font-mono text-[11px] text-slate-300" title={currentPath}>
                {currentPath || '尚未選取目錄'}
              </span>
              <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                {entries.length} 項
              </span>
            </>
          )}
          {mode === 'dedup' && <span>比對條件：名稱 ＋ 大小 ＋ 修改日期時間</span>}
          {mode === 'audit' && <span>本機操作紀錄（Audit Log）</span>}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {mode === 'browser' && (
            <>
              <button
                type="button"
                onClick={onSelectAll}
                disabled={entries.length === 0}
                title="全選目前目錄項目"
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 text-xs text-slate-300 transition hover:bg-slate-700 disabled:opacity-40"
              >
                <CheckSquare className="h-3.5 w-3.5" />
                <span>全選</span>
              </button>
              <button
                type="button"
                onClick={onRequestNewFolder}
                disabled={!currentPath}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
              >
                <FolderPlus className="h-3.5 w-3.5 text-sky-400" />
                <span>新增資料夾</span>
              </button>
              <button
                type="button"
                onClick={onRequestMove}
                disabled={!hasSelection}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
              >
                <MoveRight className="h-3.5 w-3.5 text-sky-400" />
                <span>移動到…</span>
              </button>
              <button
                type="button"
                onClick={onRequestDelete}
                disabled={!hasSelection}
                className="inline-flex items-center gap-1 rounded-md border border-rose-800/70 bg-rose-950/60 px-2.5 py-1 text-xs text-rose-200 transition hover:bg-rose-900/60 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                <span>移至垃圾桶</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {mode === 'browser' && (
          <FileList
            entries={entries}
            selectedPaths={selectedPaths}
            onSelectEntry={onSelectEntry}
            onOpenFolder={onOpenFolder}
            loading={loading}
            error={error}
          />
        )}

        {mode === 'dedup' && (
          <div className="flex h-full items-center justify-center p-6">
            <div className="max-w-lg rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center">
              <CopyCheck className="mx-auto mb-3 h-10 w-10 text-amber-400" />
              <h2 className="text-base font-semibold text-slate-100">重複檔案與完全一致資料夾比對</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Task 4 將在此呈現重複群組卡片／表格、可釋放空間統計與批次清理操作。
              </p>
            </div>
          </div>
        )}

        {mode === 'audit' && (
          <AuditLogView
            logs={auditLogs}
            onRefresh={onRefreshAuditLogs}
            onClear={onClearAuditLogs}
          />
        )}
      </div>
    </main>
  );
};
