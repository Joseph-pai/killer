import React from 'react';
import { CopyCheck, FolderPlus, FolderTree, History, MoveRight, Trash2 } from 'lucide-react';
import type { AppInfo, AppMode, SortField, SortOrder, ThumbnailSize } from '../../types/ipc';

interface MainWorkspaceProps {
  mode: AppMode;
  sortField: SortField;
  sortOrder: SortOrder;
  thumbnailSize: ThumbnailSize;
  appInfo: AppInfo | null;
}

export const MainWorkspace: React.FC<MainWorkspaceProps> = ({
  mode,
  sortField,
  sortOrder,
  thumbnailSize,
  appInfo
}) => {
  return (
    <main className="flex flex-1 flex-col overflow-hidden bg-slate-950">
      {/* Sub-toolbar */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-slate-800/80 bg-slate-900/40 px-4">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          {mode === 'browser' && <span>目前路徑：尚未選取目錄</span>}
          {mode === 'dedup' && <span>比對條件：名稱 ＋ 大小 ＋ 修改日期時間</span>}
          {mode === 'audit' && <span>本機操作紀錄（Audit Log）</span>}
        </div>

        <div className="flex items-center gap-2">
          {mode === 'browser' && (
            <>
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/60 px-2.5 py-1 text-xs text-slate-400 opacity-60"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>新增資料夾</span>
              </button>
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/60 px-2.5 py-1 text-xs text-slate-400 opacity-60"
              >
                <MoveRight className="h-3.5 w-3.5" />
                <span>移動到…</span>
              </button>
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1 rounded-md border border-rose-900/60 bg-rose-950/40 px-2.5 py-1 text-xs text-rose-300/70 opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>移至垃圾桶</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 items-center justify-center overflow-y-auto p-6">
        {mode === 'browser' && (
          <div className="max-w-lg rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center">
            <FolderTree className="mx-auto mb-3 h-10 w-10 text-sky-400" />
            <h2 className="text-base font-semibold text-slate-100">檔案瀏覽與整理工作區</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              已完成三欄式桌面介面骨架與 Electron IPC 通訊建立。目前排序設定為{' '}
              <code className="rounded bg-slate-800 px-1.5 py-0.5 text-sky-300">
                {sortField} ({sortOrder})
              </code>
              ，縮圖大小為{' '}
              <code className="rounded bg-slate-800 px-1.5 py-0.5 text-sky-300">{thumbnailSize}</code>。
            </p>
            {appInfo && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-800/60 bg-emerald-950/40 px-3 py-1 text-[11px] text-emerald-300">
                <span>IPC 連線正常</span>
                <span>•</span>
                <span>{appInfo.platform}</span>
                <span>•</span>
                <span>Electron {appInfo.electronVersion}</span>
              </div>
            )}
          </div>
        )}

        {mode === 'dedup' && (
          <div className="max-w-lg rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center">
            <CopyCheck className="mx-auto mb-3 h-10 w-10 text-amber-400" />
            <h2 className="text-base font-semibold text-slate-100">重複檔案與完全一致資料夾比對</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Task 4 將在此呈現重複群組卡片／表格、可釋放空間統計與批次清理操作。
            </p>
          </div>
        )}

        {mode === 'audit' && (
          <div className="max-w-lg rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center">
            <History className="mx-auto mb-3 h-10 w-10 text-emerald-400" />
            <h2 className="text-base font-semibold text-slate-100">清理紀錄與復原</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Task 3 將在此顯示每次移動、垃圾桶刪除與系統防呆攔截紀錄。
            </p>
          </div>
        )}
      </div>
    </main>
  );
};
