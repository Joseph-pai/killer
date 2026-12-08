import React from 'react';
import { CheckCircle2, History, RefreshCw, Trash2, XCircle } from 'lucide-react';
import type { AuditEntry, BatchActionType } from '../../types/ipc';
import { formatBytes, formatDateTime } from '../../utils/sortAndFormat';

interface AuditLogViewProps {
  logs: AuditEntry[];
  onRefresh: () => void;
  onClear: () => void;
}

const ACTION_LABELS: Record<BatchActionType, string> = {
  create_dir: '新增資料夾',
  move: '移動',
  trash: '移至垃圾桶',
  permanent_delete: '永久刪除'
};

export const AuditLogView: React.FC<AuditLogViewProps> = ({ logs, onRefresh, onClear }) => {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <History className="h-4 w-4 text-emerald-400" />
          <span>共 {logs.length} 筆本機操作紀錄</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-slate-200 hover:bg-slate-700"
          >
            <RefreshCw className="h-3 w-3" />
            <span>重新載入</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={logs.length === 0}
            className="inline-flex items-center gap-1 rounded border border-rose-900/60 bg-rose-950/40 px-2.5 py-1 text-rose-300 hover:bg-rose-900/40 disabled:opacity-40"
          >
            <Trash2 className="h-3 w-3" />
            <span>清空紀錄</span>
          </button>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-xs text-slate-500">
          尚無清理或移動操作紀錄
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-slate-800 bg-slate-900/95 text-[11px] text-slate-400">
              <tr>
                <th className="w-36 px-4 py-2">時間</th>
                <th className="w-24 px-3 py-2">動作</th>
                <th className="px-3 py-2">來源路徑 → 目標</th>
                <th className="w-24 px-3 py-2 text-right">大小</th>
                <th className="w-20 px-3 py-2">狀態</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {logs.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-900/70">
                  <td className="px-4 py-2 font-mono text-[11px] text-slate-400">
                    {formatDateTime(entry.timestamp)}
                  </td>
                  <td className="px-3 py-2 text-slate-200">{ACTION_LABELS[entry.action]}</td>
                  <td className="px-3 py-2">
                    <div className="truncate font-mono text-[11px] text-slate-300" title={entry.sourcePath}>
                      {entry.sourcePath}
                    </div>
                    {entry.targetPath && (
                      <div className="truncate font-mono text-[10px] text-sky-400" title={entry.targetPath}>
                        → {entry.targetPath}
                      </div>
                    )}
                    {entry.error && <div className="text-[10px] text-rose-400">{entry.error}</div>}
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-[11px] text-slate-400">
                    {formatBytes(entry.size)}
                  </td>
                  <td className="px-3 py-2">
                    {entry.success ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        成功
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-rose-400">
                        <XCircle className="h-3.5 w-3.5" />
                        失敗
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
