import React from 'react';
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import type { BatchOpProgress, BatchOpResult } from '../../types/ipc';

interface BatchResultModalProps {
  running: boolean;
  progress: BatchOpProgress | null;
  result: BatchOpResult | null;
  onRetryPermanentDelete?: (paths: string[]) => void;
  onClose: () => void;
}

export const BatchResultModal: React.FC<BatchResultModalProps> = ({
  running,
  progress,
  result,
  onRetryPermanentDelete,
  onClose
}) => {
  const failedItems = result?.results.filter((r) => !r.success) ?? [];
  const trashUnsupportedPaths = failedItems.filter((r) => r.trashUnsupported).map((r) => r.path);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            {running ? (
              <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            )}
            <span>{running ? '正在執行批次作業...' : '批次作業執行結果'}</span>
          </div>
          {!running && (
            <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-800">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-4 space-y-3 text-xs">
          {running && progress && (
            <div className="space-y-2">
              <div className="flex justify-between text-slate-300">
                <span>進度</span>
                <span>
                  {progress.completed} / {progress.total}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-sky-500 transition-all"
                  style={{ width: `${Math.round((progress.completed / Math.max(progress.total, 1)) * 100)}%` }}
                />
              </div>
              <div className="truncate font-mono text-[11px] text-slate-400">{progress.currentPath}</div>
            </div>
          )}

          {!running && result && (
            <>
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-950 p-3 text-center">
                <div>
                  <div className="text-slate-400">總計</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-100">{result.total}</div>
                </div>
                <div>
                  <div className="text-slate-400">成功</div>
                  <div className="mt-0.5 text-sm font-semibold text-emerald-400">{result.succeeded}</div>
                </div>
                <div>
                  <div className="text-slate-400">失敗／跳過</div>
                  <div className="mt-0.5 text-sm font-semibold text-rose-400">{result.failed}</div>
                </div>
              </div>

              {failedItems.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-lg border border-rose-900/60 bg-rose-950/30 p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 font-medium text-rose-300">
                    <AlertTriangle className="h-4 w-4" />
                    <span>失敗／跳過項目清單（已寫入操作紀錄）</span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-rose-200">
                    {failedItems.map((item) => (
                      <li key={item.path} className="break-all">
                        <span className="font-mono">{item.path}</span> — {item.error}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {trashUnsupportedPaths.length > 0 && onRetryPermanentDelete && (
                <div className="rounded-lg border border-amber-800/60 bg-amber-950/30 p-3 text-amber-200">
                  <p className="mb-2 leading-relaxed">
                    有 <strong>{trashUnsupportedPaths.length}</strong> 個項目所在裝置不支援系統垃圾桶。若確定不再需要，可選擇進行「永久刪除」確認。
                  </p>
                  <button
                    type="button"
                    onClick={() => onRetryPermanentDelete(trashUnsupportedPaths)}
                    className="rounded-md bg-rose-600 px-3 py-1 font-medium text-white hover:bg-rose-500"
                  >
                    改以永久刪除確認 ({trashUnsupportedPaths.length} 項)
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {!running && (
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-800 px-4 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              關閉
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
