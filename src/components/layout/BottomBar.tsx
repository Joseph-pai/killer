import React from 'react';
import { Music, Pause, Play, SkipBack, SkipForward, Volume2, XCircle } from 'lucide-react';
import { formatBytes } from '../../utils/sortAndFormat';

interface BottomBarProps {
  selectedCount: number;
  estimatedReclaimBytes: number;
  scanProgressLabel?: string;
  isScanning?: boolean;
  onCancelScan?: () => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  selectedCount,
  estimatedReclaimBytes,
  scanProgressLabel = '待命中',
  isScanning = false,
  onCancelScan
}) => {
  return (
    <footer className="flex h-14 shrink-0 items-center justify-between gap-4 border-t border-slate-800 bg-slate-900/95 px-4">
      {/* Left / Center: Built-in Audio Preview Player */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled
            title="上一首"
            className="rounded p-1.5 text-slate-400 opacity-50 hover:bg-slate-800"
          >
            <SkipBack className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled
            title="播放 / 暫停"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300 opacity-60"
          >
            {false ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            type="button"
            disabled
            title="下一首"
            className="rounded p-1.5 text-slate-400 opacity-50 hover:bg-slate-800"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Music className="h-4 w-4 shrink-0 text-slate-500" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs text-slate-300">尚未載入音訊試聽曲目 (Task 5)</div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div className="h-full w-0 bg-sky-500" />
            </div>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 sm:flex">
          <Volume2 className="h-4 w-4 text-slate-400" />
          <input
            aria-label="音量調整"
            type="range"
            min={0}
            max={100}
            defaultValue={80}
            disabled
            className="h-1 w-16 accent-sky-500 opacity-50"
          />
        </div>
      </div>

      {/* Right: Scan Progress & Selection Summary */}
      <div className="flex shrink-0 items-center gap-4 border-l border-slate-800 pl-4 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className={isScanning ? 'text-sky-400' : 'text-slate-400'}>狀態：{scanProgressLabel}</span>
          <button
            type="button"
            disabled={!isScanning}
            onClick={onCancelScan}
            title="取消掃描"
            className="inline-flex items-center gap-1 rounded border border-slate-700 px-1.5 py-0.5 text-[11px] text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
          >
            <XCircle className="h-3 w-3" />
            <span>取消</span>
          </button>
        </div>
        <div className="text-slate-300">
          已選 <strong className="text-sky-400">{selectedCount}</strong> 項｜合計{' '}
          <strong className="text-emerald-400">{formatBytes(estimatedReclaimBytes)}</strong>
        </div>
      </div>
    </footer>
  );
};
