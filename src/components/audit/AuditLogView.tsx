import React from 'react';
import { CheckCircle2, History, RefreshCw, RotateCcw, Trash2, XCircle } from 'lucide-react';
import type { AuditEntry, BatchActionType } from '../../types/ipc';
import { formatBytes, formatDateTime } from '../../utils/sortAndFormat';

interface AuditLogViewProps {
  logs: AuditEntry[];
  onRefresh: () => void;
  onClear: () => void;
  onRestore: (entryId: string) => void;
}

const ACTION_LABELS: Record<BatchActionType, string> = {
  create_dir: '新增資料夾',
  move: '移動',
  trash: '系統垃圾桶',
  app_trash: '安全回收區',
  permanent_delete: '永久刪除',
  restore: '一鍵還原'
};

function formatTargetDisplay(entry: AuditEntry): string {
  if (!entry.targetPath) return '';
  if (entry.action === 'app_trash') {
    return '安全回收區（可點擊右側「一鍵還原」原地復原）';
  }
  return entry.targetPath;
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({ logs, onRefresh, onClear, onRestore }) => {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-3 text-sm">
        <div className="flex items-center gap-2 text-slate-300">
          <History className="h-5 w-5 text-emerald-400" />
          <span>共 {logs.length} 筆本機操作紀錄（移動與安全回收皆支援一鍵還原）</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <RefreshCw className="h-4 w-4" />
            <span>重新載入</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={logs.length === 0}
            className="inline-flex items-center gap-1.5 rounded border border-rose-900/60 bg-rose-950/40 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-900/40 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
            <span>清空紀錄</span>
          </button>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
          尚無清理或移動操作紀錄
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <table className="w-full table-fixed border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-slate-800 bg-slate-900/95 text-xs text-slate-400">
              <tr>
                <th className="w-36 px-4 py-2.5">時間</th>
                <th className="w-28 px-3 py-2.5">動作</th>
                <th className="px-3 py-2.5">來源路徑 → 目標</th>
                <th className="w-24 px-3 py-2.5 text-right">大小</th>
                <th className="w-20 px-3 py-2.5">狀態</th>
                <th className="w-28 px-3 py-2.5 text-right">復原</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {logs.map((entry) => {
                const canRestore =
                  entry.success &&
                  !entry.restored &&
                  Boolean(entry.targetPath) &&
                  (entry.action === 'move' || entry.action === 'app_trash');

                return (
                  <tr key={entry.id} className="hover:bg-slate-900/70">
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-400">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className="truncate px-3 py-2.5 font-medium text-slate-200">
                      {ACTION_LABELS[entry.action]}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="truncate font-mono text-xs text-slate-300" title={entry.sourcePath}>
                        {entry.sourcePath}
                      </div>
                      {entry.targetPath && (
                        <div
                          className="truncate font-mono text-xs text-sky-400"
                          title={entry.targetPath}
                        >
                          → {formatTargetDisplay(entry)}
                        </div>
                      )}
                      {entry.error && (
                        <div className="truncate text-xs text-rose-400" title={entry.error}>
                          {entry.error}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-400">
                      {formatBytes(entry.size)}
                    </td>
                    <td className="px-3 py-2.5">
                      {entry.success ? (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>成功</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-rose-400">
                          <XCircle className="h-4 w-4 shrink-0" />
                          <span>失敗</span>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {canRestore ? (
                        <button
                          type="button"
                          onClick={() => onRestore(entry.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-700/70 bg-emerald-950/60 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-900/60"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>一鍵還原</span>
                        </button>
                      ) : entry.restored ? (
                        <span className="text-xs text-slate-500">已還原</span>
                      ) : (
                        <span className="text-xs text-slate-600">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
