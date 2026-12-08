import React, { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, XCircle } from 'lucide-react';
import type { FileNode } from '../../types/ipc';
import { buildMediaUrl, formatAudioTime } from '../../utils/mediaUtils';
import { formatBytes } from '../../utils/sortAndFormat';

interface BottomBarProps {
  selectedCount: number;
  estimatedReclaimBytes: number;
  scanProgressLabel?: string;
  isScanning?: boolean;
  onCancelScan?: () => void;
  currentTrack: FileNode | null;
  hasPlaylist: boolean;
  onPrevTrack: () => void;
  onNextTrack: () => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  selectedCount,
  estimatedReclaimBytes,
  scanProgressLabel = '待命中',
  isScanning = false,
  onCancelScan,
  currentTrack,
  hasPlaylist,
  onPrevTrack,
  onNextTrack
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    audio.src = buildMediaUrl(currentTrack.path);
    audio.volume = muted ? 0 : volume;
    setCurrentTime(0);
    setDuration(0);

    void audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [currentTrack]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      void audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (audioRef.current) {
      audioRef.current.currentTime = nextTime;
    }
  };

  return (
    <footer className="flex h-14 shrink-0 items-center justify-between gap-4 border-t border-slate-800 bg-slate-900/95 px-4">
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration || 0);
        }}
        onEnded={() => {
          setIsPlaying(false);
          onNextTrack();
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Left / Center: Built-in Audio Preview Player */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!hasPlaylist}
            onClick={onPrevTrack}
            title="上一首"
            className="rounded p-1.5 text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
          >
            <SkipBack className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!currentTrack}
            onClick={togglePlay}
            title="播放 / 暫停"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-600 text-white transition hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            type="button"
            disabled={!hasPlaylist}
            onClick={onNextTrack}
            title="下一首"
            className="rounded p-1.5 text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Music className={`h-4 w-4 shrink-0 ${currentTrack ? 'text-violet-400' : 'text-slate-500'}`} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span
                className="truncate text-xs text-slate-200"
                title={currentTrack ? currentTrack.path : undefined}
              >
                {currentTrack ? `${currentTrack.name}` : '尚未載入音訊試聽曲目（雙擊音訊檔即可試聽）'}
              </span>
              {currentTrack && (
                <span className="shrink-0 font-mono text-[10px] text-slate-400">
                  {formatAudioTime(currentTime)} / {formatAudioTime(duration)}
                </span>
              )}
            </div>
            <input
              aria-label="播放進度"
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={currentTrack ? currentTime : 0}
              disabled={!currentTrack}
              onChange={handleSeek}
              className="mt-0.5 h-1 w-full cursor-pointer accent-sky-500 disabled:cursor-default disabled:opacity-40"
            />
          </div>
        </div>

        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            title={muted ? '取消靜音' : '靜音'}
            className="text-slate-400 hover:text-slate-200"
          >
            {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            aria-label="音量調整"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => {
              setMuted(false);
              setVolume(Number(e.target.value));
            }}
            className="h-1 w-16 cursor-pointer accent-sky-500"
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
