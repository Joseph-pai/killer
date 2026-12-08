import React from 'react';
import { Layers, ShieldAlert } from 'lucide-react';
import type { AppMode, DriveInfo, SortField, SortOrder } from '../../types/ipc';
import { TreeView } from '../browser/TreeView';

interface LeftSidebarProps {
  mode: AppMode;
  drives: DriveInfo[];
  currentPath: string;
  onSelectPath: (path: string) => void;
  sortField: SortField;
  sortOrder: SortOrder;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  mode,
  drives,
  currentPath,
  onSelectPath,
  sortField,
  sortOrder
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
          <div className="space-y-3 p-1 text-xs text-slate-400">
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
          <div className="space-y-2 p-1 text-xs text-slate-400">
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
