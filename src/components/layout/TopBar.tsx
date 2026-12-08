import React from 'react';
import {
  ArrowDownAZ,
  ArrowUpAZ,
  CopyCheck,
  FolderTree,
  HardDrive,
  History,
  Image as ImageIcon,
  RefreshCw
} from 'lucide-react';
import type { AppMode, DriveInfo, SortField, SortOrder, ThumbnailSize } from '../../types/ipc';

interface TopBarProps {
  drives: DriveInfo[];
  selectedDriveId: string;
  onSelectDrive: (driveId: string) => void;
  onRefreshDrives: () => void;
  mode: AppMode;
  onChangeMode: (mode: AppMode) => void;
  sortField: SortField;
  sortOrder: SortOrder;
  onChangeSortField: (field: SortField) => void;
  onToggleSortOrder: () => void;
  thumbnailSize: ThumbnailSize;
  onChangeThumbnailSize: (size: ThumbnailSize) => void;
}

const THUMBNAIL_OPTIONS: { value: ThumbnailSize; label: string }[] = [
  { value: 'sm', label: '小' },
  { value: 'md', label: '中' },
  { value: 'lg', label: '大' },
  { value: 'xl', label: '特大' }
];

const MODE_TABS: { id: AppMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'browser', label: '檔案瀏覽與整理', icon: FolderTree },
  { id: 'dedup', label: '重複檔案／資料夾比對', icon: CopyCheck },
  { id: 'audit', label: '清理紀錄與復原', icon: History }
];

export const TopBar: React.FC<TopBarProps> = ({
  drives,
  selectedDriveId,
  onSelectDrive,
  onRefreshDrives,
  mode,
  onChangeMode,
  sortField,
  sortOrder,
  onChangeSortField,
  onToggleSortOrder,
  thumbnailSize,
  onChangeThumbnailSize
}) => {
  const thumbIndex = THUMBNAIL_OPTIONS.findIndex((o) => o.value === thumbnailSize);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/95 px-4">
      {/* Left: Drive selector & refresh */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950 px-2.5 py-1.5">
          <HardDrive className="h-4 w-4 text-sky-400" />
          <select
            aria-label="磁碟與掛載點選擇"
            value={selectedDriveId}
            onChange={(e) => onSelectDrive(e.target.value)}
            className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none"
          >
            {drives.length === 0 ? (
              <option value="" className="bg-slate-900">
                等待偵測磁碟 (Task 2)...
              </option>
            ) : (
              drives.map((drive) => (
                <option key={drive.id} value={drive.id} className="bg-slate-900">
                  {drive.name} ({drive.mountPath})
                </option>
              ))
            )}
          </select>
        </div>

        <button
          type="button"
          onClick={onRefreshDrives}
          title="重新整理磁碟與掛載點"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>重新整理</span>
        </button>
      </div>

      {/* Center: Mode switcher */}
      <nav aria-label="工作模式切換" className="flex items-center rounded-lg border border-slate-800 bg-slate-950 p-1">
        {MODE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeMode(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Sort & thumbnail size */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950 px-2 py-1">
          <span className="text-[11px] text-slate-400">排序</span>
          <select
            aria-label="排序欄位"
            value={sortField}
            onChange={(e) => onChangeSortField(e.target.value as SortField)}
            className="bg-transparent text-xs text-slate-200 focus:outline-none"
          >
            <option value="name" className="bg-slate-900">
              名稱
            </option>
            <option value="size" className="bg-slate-900">
              大小
            </option>
            <option value="mtimeMs" className="bg-slate-900">
              修改日期時間
            </option>
            <option value="type" className="bg-slate-900">
              類型
            </option>
          </select>
          <button
            type="button"
            onClick={onToggleSortOrder}
            title={sortOrder === 'asc' ? '目前升冪，點擊切換降冪' : '目前降冪，點擊切換升冪'}
            className="rounded p-1 text-slate-300 hover:bg-slate-800"
          >
            {sortOrder === 'asc' ? (
              <ArrowUpAZ className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownAZ className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950 px-2.5 py-1">
          <ImageIcon className="h-3.5 w-3.5 text-slate-400" />
          <input
            aria-label="圖片縮圖大小"
            type="range"
            min={0}
            max={THUMBNAIL_OPTIONS.length - 1}
            step={1}
            value={thumbIndex >= 0 ? thumbIndex : 1}
            onChange={(e) => {
              const idx = Number(e.target.value);
              const opt = THUMBNAIL_OPTIONS[idx];
              if (opt) onChangeThumbnailSize(opt.value);
            }}
            className="h-1.5 w-20 cursor-pointer accent-sky-500"
          />
          <span className="w-7 text-right text-[11px] text-slate-300">
            {THUMBNAIL_OPTIONS[thumbIndex]?.label ?? '中'}
          </span>
        </div>
      </div>
    </header>
  );
};
