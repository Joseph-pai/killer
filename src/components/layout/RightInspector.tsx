import React from 'react';
import { FileText, Info, ShieldCheck, Sparkles } from 'lucide-react';
import type { AppMode, FileNode, SmartKeepStrategy } from '../../types/ipc';
import { formatBytes, formatDateTime } from '../../utils/sortAndFormat';

interface RightInspectorProps {
  mode: AppMode;
  selectedEntries: FileNode[];
  dedupGroupCount?: number;
  onApplySmartKeep?: (strategy: SmartKeepStrategy) => void;
  onClearDedupChecks?: () => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  mode,
  selectedEntries,
  dedupGroupCount = 0,
  onApplySmartKeep,
  onClearDedupChecks
}) => {
  const primary = selectedEntries.length === 1 ? selectedEntries[0] : null;
  const totalBytes = selectedEntries.reduce((sum, item) => sum + (item.isDirectory ? 0 : item.size), 0);

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-slate-800 bg-slate-900/60">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          預覽與操作面板
        </span>
        <Info className="h-3.5 w-3.5 text-slate-500" />
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {mode !== 'dedup' && (
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center gap-1.5 font-medium text-slate-200">
              <FileText className="h-4 w-4 text-sky-400" />
              <span>項目詳細資訊 (Metadata)</span>
            </div>

            {selectedEntries.length === 0 && (
              <p className="text-[11px] leading-relaxed text-slate-500">
                選取檔案或資料夾後，將顯示完整路徑、檔案大小、建立／修改時間與檔案類型。
              </p>
            )}

            {primary && (
              <dl className="space-y-2 text-[11px]">
                <div>
                  <dt className="text-slate-500">名稱</dt>
                  <dd className="mt-0.5 break-all font-medium text-slate-200">{primary.name}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">完整路徑</dt>
                  <dd className="mt-0.5 break-all font-mono text-[10px] text-slate-300">{primary.path}</dd>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <dt className="text-slate-500">類型</dt>
                    <dd className="mt-0.5 text-slate-300">{primary.typeLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">大小</dt>
                    <dd className="mt-0.5 font-mono text-slate-300">
                      {primary.isDirectory ? '資料夾' : formatBytes(primary.size)}
                    </dd>
                  </div>
                </div>
                <div>
                  <dt className="text-slate-500">修改時間</dt>
                  <dd className="mt-0.5 font-mono text-slate-300">{formatDateTime(primary.mtimeMs)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">建立時間</dt>
                  <dd className="mt-0.5 font-mono text-slate-300">{formatDateTime(primary.birthtimeMs)}</dd>
                </div>
              </dl>
            )}

            {selectedEntries.length > 1 && (
              <div className="space-y-1 text-[11px] text-slate-300">
                <div>
                  已選取 <strong>{selectedEntries.length}</strong> 個項目
                </div>
                <div>總計大小（不含資料夾）：{formatBytes(totalBytes)}</div>
              </div>
            )}
          </div>
        )}

        {mode === 'dedup' && (
          <div className="space-y-3 rounded-lg border border-amber-900/50 bg-amber-950/20 p-3">
            <div className="flex items-center gap-1.5 font-medium text-amber-300">
              <Sparkles className="h-4 w-4" />
              <span>智慧保留一份規則</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              自動為每個重複群組保留 1 份原始檔案或資料夾，並勾選其餘複本以供清理。
            </p>
            <div className="space-y-1.5">
              <button
                type="button"
                disabled={dedupGroupCount === 0}
                onClick={() => onApplySmartKeep?.('keep_oldest')}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-left text-[11px] text-slate-200 hover:border-sky-500 disabled:opacity-40"
              >
                保留最舊修改時間（勾選較新複本）
              </button>
              <button
                type="button"
                disabled={dedupGroupCount === 0}
                onClick={() => onApplySmartKeep?.('keep_newest')}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-left text-[11px] text-slate-200 hover:border-sky-500 disabled:opacity-40"
              >
                保留最新修改時間（勾選較舊複本）
              </button>
              <button
                type="button"
                disabled={dedupGroupCount === 0}
                onClick={() => onApplySmartKeep?.('keep_shortest_path')}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-left text-[11px] text-slate-200 hover:border-sky-500 disabled:opacity-40"
              >
                保留路徑最短（較淺層目錄）
              </button>
              <button
                type="button"
                disabled={dedupGroupCount === 0}
                onClick={() => onClearDedupChecks?.()}
                className="w-full rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-left text-[11px] text-slate-400 hover:text-slate-200 disabled:opacity-40"
              >
                清除所有勾選
              </button>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 font-medium text-slate-200">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>安全操作防護</span>
          </div>
          <ul className="space-y-1 text-[11px] text-slate-400">
            <li>• 刪除預設移至系統垃圾桶／資源回收筒</li>
            <li>• 外接硬碟不支援垃圾桶時將二次確認</li>
            <li>• 重複群組「至少保留一份」防呆鎖定</li>
            <li>• 系統關鍵目錄自動防呆鎖定</li>
          </ul>
        </div>
      </div>
    </aside>
  );
};
