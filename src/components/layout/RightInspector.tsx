import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  FileText,
  FolderCheck,
  Image as ImageIcon,
  Info,
  Music,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import type { AppMode, FileNode, SmartKeepStrategy, ThumbnailSize } from '../../types/ipc';
import { buildMediaUrl, isAudioExtension, isImageExtension } from '../../utils/mediaUtils';
import { formatBytes, formatDateTime } from '../../utils/sortAndFormat';

interface RightInspectorProps {
  width: number;
  mode: AppMode;
  selectedEntries: FileNode[];
  thumbnailSize: ThumbnailSize;
  dedupGroupCount?: number;
  dedupSources?: string[];
  activeSmartKeepLabel?: string | null;
  onApplySmartKeep?: (strategy: SmartKeepStrategy, preferredSource?: string) => void;
  onInvertDedupChecks?: () => void;
  onClearDedupChecks?: () => void;
  onPlayAudio?: (entry: FileNode) => void;
}

const PREVIEW_HEIGHT_BY_SIZE: Record<ThumbnailSize, string> = {
  sm: 'h-36',
  md: 'h-48',
  lg: 'h-64',
  xl: 'h-80'
};

export const RightInspector: React.FC<RightInspectorProps> = ({
  width,
  mode,
  selectedEntries,
  thumbnailSize,
  dedupGroupCount = 0,
  dedupSources = [],
  activeSmartKeepLabel = null,
  onApplySmartKeep,
  onInvertDedupChecks,
  onClearDedupChecks,
  onPlayAudio
}) => {
  const [imageScale, setImageScale] = useState<number>(1);
  const primary = selectedEntries.length === 1 ? selectedEntries[0] : null;
  const totalBytes = selectedEntries.reduce((sum, item) => sum + (item.isDirectory ? 0 : item.size), 0);
  const primaryIsImage = Boolean(primary && !primary.isDirectory && isImageExtension(primary.extension));
  const primaryIsAudio = Boolean(primary && !primary.isDirectory && isAudioExtension(primary.extension));

  useEffect(() => {
    setImageScale(1);
  }, [primary?.path]);

  const ruleBtnClass = (label: string) =>
    `w-full rounded-md border px-3 py-2 text-left text-xs font-medium transition disabled:opacity-40 ${
      activeSmartKeepLabel === label
        ? 'border-sky-500 bg-sky-600/20 text-sky-200'
        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-500'
    }`;

  return (
    <aside
      style={{ width: `${width}px` }}
      className="flex shrink-0 flex-col border-l border-slate-800 bg-slate-900/60"
    >
      <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          預覽與操作面板
        </span>
        <Info className="h-4 w-4 text-slate-400" />
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm">
        {mode !== 'dedup' && primaryIsImage && primary && (
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium text-slate-200">
                <ImageIcon className="h-5 w-5 text-emerald-400" />
                <span>圖片預覽</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setImageScale((s) => Math.max(0.5, Number((s - 0.25).toFixed(2))))}
                  title="縮小預覽"
                  className="rounded p-1 text-slate-300 hover:bg-slate-800"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[40px] text-center font-mono text-xs text-slate-400">
                  {Math.round(imageScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setImageScale((s) => Math.min(3, Number((s + 0.25).toFixed(2))))}
                  title="放大預覽"
                  className="rounded p-1 text-slate-300 hover:bg-slate-800"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setImageScale(1)}
                  title="重設縮放"
                  className="rounded p-1 text-slate-300 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div
              className={`flex items-center justify-center overflow-auto rounded-md bg-black/60 ${PREVIEW_HEIGHT_BY_SIZE[thumbnailSize]}`}
            >
              <img
                src={buildMediaUrl(primary.path)}
                alt={primary.name}
                style={{ transform: `scale(${imageScale})`, transformOrigin: 'center center' }}
                className="max-h-full w-auto object-contain transition-transform duration-150"
              />
            </div>
          </div>
        )}

        {mode !== 'dedup' && primaryIsAudio && primary && onPlayAudio && (
          <div className="rounded-lg border border-violet-900/60 bg-violet-950/30 p-3">
            <div className="mb-2 flex items-center gap-2 font-medium text-violet-200">
              <Music className="h-5 w-5 text-violet-400" />
              <span>音訊檔案試聽</span>
            </div>
            <button
              type="button"
              onClick={() => onPlayAudio(primary)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-violet-500"
            >
              <Play className="h-4 w-4" />
              <span>載入並播放此曲目</span>
            </button>
          </div>
        )}

        {mode !== 'dedup' && (
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="mb-2 flex items-center gap-2 font-medium text-slate-200">
              <FileText className="h-5 w-5 text-sky-400" />
              <span>項目詳細資訊 (Metadata)</span>
            </div>

            {selectedEntries.length === 0 && (
              <p className="text-xs leading-relaxed text-slate-500">
                選取檔案或資料夾後，將顯示完整路徑、檔案大小、建立／修改時間與檔案類型。
              </p>
            )}

            {primary && (
              <dl className="space-y-2 text-xs">
                <div>
                  <dt className="text-slate-500">名稱</dt>
                  <dd className="mt-0.5 break-all font-medium text-slate-200">{primary.name}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">完整路徑</dt>
                  <dd className="mt-0.5 break-all font-mono text-xs text-slate-300">{primary.path}</dd>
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
              <div className="space-y-1 text-xs text-slate-300">
                <div>
                  已選取 <strong>{selectedEntries.length}</strong> 個項目
                </div>
                <div>總計大小（不含資料夾）：{formatBytes(totalBytes)}</div>
              </div>
            )}
          </div>
        )}

        {mode === 'dedup' && (
          <div className="space-y-3 rounded-lg border border-amber-900/50 bg-amber-950/20 p-3.5">
            <div className="flex items-center gap-2 font-medium text-amber-300">
              <Sparkles className="h-5 w-5" />
              <span>智慧保留一份規則</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              自動為每組保留 1 份，並勾選其餘複本以供移動或安全回收。
            </p>

            {dedupSources.length > 1 && (
              <div className="space-y-1.5 border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-sky-300">
                  <FolderCheck className="h-4 w-4" />
                  <span>優先保留指定來源目錄</span>
                </div>
                {dedupSources.map((src) => {
                  const label = `keep_source:${src}`;
                  return (
                    <button
                      key={src}
                      type="button"
                      disabled={dedupGroupCount === 0}
                      onClick={() => onApplySmartKeep?.('keep_by_source', src)}
                      className={ruleBtnClass(label)}
                      title={src}
                    >
                      <span className="block truncate">保留位於：{src}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-1.5">
              <button
                type="button"
                disabled={dedupGroupCount === 0}
                onClick={() => onApplySmartKeep?.('keep_shortest_path')}
                className={ruleBtnClass('keep_shortest_path')}
              >
                保留路徑最短（較淺層目錄）
              </button>
              <button
                type="button"
                disabled={dedupGroupCount === 0}
                onClick={() => onApplySmartKeep?.('keep_longest_path')}
                className={ruleBtnClass('keep_longest_path')}
              >
                保留路徑最長（較深層目錄）
              </button>
              <button
                type="button"
                disabled={dedupGroupCount === 0}
                onClick={() => onInvertDedupChecks?.()}
                className="flex w-full items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-left text-xs font-medium text-amber-300 hover:border-amber-500 disabled:opacity-40"
              >
                <ArrowLeftRight className="h-4 w-4" />
                <span>反轉目前勾選（交換保留與刪除）</span>
              </button>
              <button
                type="button"
                disabled={dedupGroupCount === 0}
                onClick={() => onClearDedupChecks?.()}
                className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-left text-xs text-slate-400 hover:text-slate-200 disabled:opacity-40"
              >
                清除所有勾選
              </button>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
          <div className="mb-2 flex items-center gap-2 font-medium text-slate-200">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <span>安全操作防護</span>
          </div>
          <ul className="space-y-1 text-xs text-slate-400">
            <li>• 支援「安全回收區」一鍵原地復原</li>
            <li>• 刪除預設移至系統垃圾桶／資源回收筒</li>
            <li>• 重複群組「至少保留一份」防呆鎖定</li>
            <li>• 系統關鍵目錄自動防呆鎖定</li>
          </ul>
        </div>
      </div>
    </aside>
  );
};
