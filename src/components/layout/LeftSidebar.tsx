import React from 'react';
import { Folder, HardDrive, Layers, ShieldAlert } from 'lucide-react';
import type { AppMode } from '../../types/ipc';

interface LeftSidebarProps {
  mode: AppMode;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({ mode }) => {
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

      <div className="flex-1 overflow-y-auto p-3">
        {mode === 'browser' && (
          <div className="space-y-2 text-xs text-slate-400">
            <div className="flex items-center gap-2 rounded-md bg-slate-800/60 px-2.5 py-2 text-slate-200">
              <HardDrive className="h-4 w-4 text-sky-400" />
              <span>本機與外接儲存裝置</span>
            </div>
            <div className="ml-3 border-l border-slate-800 pl-3 text-[11px] text-slate-500">
              <div className="flex items-center gap-1.5 py-1">
                <Folder className="h-3.5 w-3.5 text-amber-400/80" />
                <span>Task 2 將掛載真實目錄樹與展開控制</span>
              </div>
            </div>
          </div>
        )}

        {mode === 'dedup' && (
          <div className="space-y-3 text-xs text-slate-400">
            <div className="rounded-lg border border-dashed border-slate-700 bg-slate-950/50 p-3">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-slate-200">
                <Layers className="h-4 w-4 text-sky-400" />
                <span>已選比對來源</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500">
                Task 4 將支援勾選本機資料夾、外接硬碟或記憶卡路徑加入比對清單。
              </p>
            </div>
          </div>
        )}

        {mode === 'audit' && (
          <div className="space-y-2 text-xs text-slate-400">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-slate-200">
                <ShieldAlert className="h-4 w-4 text-emerald-400" />
                <span>安全操作稽核</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500">
                Task 3 將記錄所有移動、垃圾桶刪除與異常跳過清單，提供完整追蹤。
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
