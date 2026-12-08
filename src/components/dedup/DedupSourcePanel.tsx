import React from 'react';
import { FolderPlus, HardDrive, Play, Square, Trash2, Usb } from 'lucide-react';
import type { DedupFileCategory, DriveInfo } from '../../types/ipc';

interface DedupSourcePanelProps {
  drives: DriveInfo[];
  sourcePaths: string[];
  onAddSource: (path: string) => void;
  onRemoveSource: (path: string) => void;
  onPickFolder: () => void;
  includeFiles: boolean;
  includeFolders: boolean;
  onToggleIncludeFiles: () => void;
  onToggleIncludeFolders: () => void;
  crossSourceOnly: boolean;
  matchParentStructure: boolean;
  onToggleCrossSourceOnly: () => void;
  onToggleMatchParentStructure: () => void;
  fileCategories: DedupFileCategory[];
  onToggleFileCategory: (cat: DedupFileCategory) => void;
  customExtensionsText: string;
  onChangeCustomExtensionsText: (val: string) => void;
  scanning: boolean;
  onStartScan: () => void;
  onCancelScan: () => void;
}

const FILE_CATEGORY_OPTIONS: { id: DedupFileCategory; label: string; hint: string }[] = [
  { id: 'documents', label: '文書文件', hint: 'pdf, docx, xlsx, pptx, txt' },
  { id: 'images', label: '照片／圖片', hint: 'jpg, png, heic, webp, raw' },
  { id: 'audio', label: '音樂／音訊', hint: 'mp3, wav, flac, m4a' },
  { id: 'video', label: '影片檔案', hint: 'mp4, mov, mkv, avi' },
  { id: 'all_non_system', label: '全部非系統檔案', hint: '自動略過系統／暫存檔' },
  { id: 'custom', label: '自訂副檔名', hint: '例如 .psd, .zip' }
];

export const DedupSourcePanel: React.FC<DedupSourcePanelProps> = ({
  drives,
  sourcePaths,
  onAddSource,
  onRemoveSource,
  onPickFolder,
  includeFiles,
  includeFolders,
  onToggleIncludeFiles,
  onToggleIncludeFolders,
  crossSourceOnly,
  matchParentStructure,
  onToggleCrossSourceOnly,
  onToggleMatchParentStructure,
  fileCategories,
  onToggleFileCategory,
  customExtensionsText,
  onChangeCustomExtensionsText,
  scanning,
  onStartScan,
  onCancelScan
}) => {
  return (
    <div className="flex flex-col gap-3 p-1 text-sm">
      <button
        type="button"
        onClick={onPickFolder}
        disabled={scanning}
        className="flex items-center justify-center gap-2 rounded-lg border border-sky-700/70 bg-sky-950/50 px-3 py-2.5 font-medium text-sky-200 transition hover:bg-sky-900/50 disabled:opacity-50"
      >
        <FolderPlus className="h-4 w-4 text-sky-400" />
        <span>加入比對資料夾…</span>
      </button>

      {/* Quick add from detected drives */}
      {drives.length > 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
          <div className="mb-2 text-xs font-medium text-slate-400">快速加入已偵測裝置</div>
          <div className="flex flex-wrap gap-1.5">
            {drives.map((drive) => {
              const added = sourcePaths.includes(drive.mountPath);
              return (
                <button
                  key={drive.id}
                  type="button"
                  disabled={added || scanning}
                  onClick={() => onAddSource(drive.mountPath)}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 transition hover:border-sky-600 disabled:opacity-40"
                >
                  {drive.type === 'external' ? (
                    <Usb className="h-3.5 w-3.5 text-amber-400" />
                  ) : (
                    <HardDrive className="h-3.5 w-3.5 text-sky-400" />
                  )}
                  <span className="max-w-[150px] truncate">{drive.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected sources */}
      <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
        <div className="mb-2 text-xs font-medium text-slate-400">
          已選比對來源 ({sourcePaths.length})
        </div>

        {sourcePaths.length === 0 ? (
          <p className="text-xs leading-relaxed text-slate-500">
            請加入一個或多個資料夾／外接硬碟路徑以進行重複比對。
          </p>
        ) : (
          <ul className="space-y-1.5">
            {sourcePaths.map((p) => (
              <li
                key={p}
                className="flex items-center justify-between gap-2 rounded bg-slate-900 px-2.5 py-1.5"
              >
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-200" title={p}>
                  {p}
                </span>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => onRemoveSource(p)}
                  title="移除來源"
                  className="shrink-0 text-slate-500 hover:text-rose-400 disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Options */}
      <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
        <div className="font-semibold text-slate-300">比對範圍</div>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={includeFolders}
            onChange={onToggleIncludeFolders}
            disabled={scanning}
            className="h-4 w-4 accent-sky-500"
          />
          <span>完全一致的重複資料夾</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={includeFiles}
            onChange={onToggleIncludeFiles}
            disabled={scanning}
            className="h-4 w-4 accent-sky-500"
          />
          <span>重複檔案（名稱＋大小＋時間）</span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 pt-1">
          <input
            type="checkbox"
            checked={crossSourceOnly}
            onChange={onToggleCrossSourceOnly}
            disabled={scanning}
            className="mt-0.5 h-4 w-4 accent-sky-500"
          />
          <div>
            <div>僅跨不同來源比對</div>
            <div className="text-[11px] text-slate-500">同一來源內的子目錄不互相比對</div>
          </div>
        </label>
        <label className="flex cursor-pointer items-start gap-2">
          <input
            type="checkbox"
            checked={matchParentStructure}
            onChange={onToggleMatchParentStructure}
            disabled={scanning}
            className="mt-0.5 h-4 w-4 accent-sky-500"
          />
          <div>
            <div>上層資料夾名稱須一致</div>
            <div className="text-[11px] text-slate-500">避免不同業務資料夾的同名檔誤判</div>
          </div>
        </label>
      </div>

      {/* File type filter */}
      {includeFiles && (
        <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
          <div className="font-semibold text-slate-300">優先比對的文件類型</div>
          <div className="space-y-1.5">
            {FILE_CATEGORY_OPTIONS.map((opt) => (
              <label key={opt.id} className="flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  checked={fileCategories.includes(opt.id)}
                  onChange={() => onToggleFileCategory(opt.id)}
                  disabled={scanning}
                  className="mt-0.5 h-4 w-4 accent-sky-500"
                />
                <div>
                  <div className="font-medium text-slate-200">{opt.label}</div>
                  <div className="text-[11px] text-slate-500">{opt.hint}</div>
                </div>
              </label>
            ))}
          </div>
          {fileCategories.includes('custom') && (
            <input
              type="text"
              value={customExtensionsText}
              onChange={(e) => onChangeCustomExtensionsText(e.target.value)}
              disabled={scanning}
              placeholder="輸入副檔名，逗號分隔如 .psd, .zip"
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          )}
        </div>
      )}

      {/* Start / Cancel */}
      {scanning ? (
        <button
          type="button"
          onClick={onCancelScan}
          className="flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-3 py-2.5 font-medium text-white transition hover:bg-rose-500"
        >
          <Square className="h-4 w-4" />
          <span>停止比對掃描</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={sourcePaths.length === 0 || (!includeFiles && !includeFolders)}
          onClick={onStartScan}
          className="flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-2.5 font-medium text-white transition hover:bg-sky-500 disabled:opacity-40"
        >
          <Play className="h-4 w-4" />
          <span>開始重複比對</span>
        </button>
      )}
    </div>
  );
};
