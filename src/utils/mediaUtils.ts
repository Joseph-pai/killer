import type { ThumbnailSize } from '../types/ipc';

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg', '.ico']);
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg', '.aiff']);

export function isImageExtension(ext: string): boolean {
  return IMAGE_EXTS.has(ext.toLowerCase());
}

export function isAudioExtension(ext: string): boolean {
  return AUDIO_EXTS.has(ext.toLowerCase());
}

export function buildMediaUrl(filePath: string, thumbSizePx?: number): string {
  const params = new URLSearchParams({ path: filePath });
  if (thumbSizePx && thumbSizePx > 0) {
    params.set('thumb', String(thumbSizePx));
  }
  return `app-media://local/?${params.toString()}`;
}

export function getThumbnailConfig(size: ThumbnailSize): {
  gridClass: string;
  imgHeightClass: string;
  px: number;
} {
  switch (size) {
    case 'sm':
      return { gridClass: 'grid-cols-3 sm:grid-cols-5 md:grid-cols-7', imgHeightClass: 'h-20', px: 160 };
    case 'md':
      return { gridClass: 'grid-cols-2 sm:grid-cols-4 md:grid-cols-5', imgHeightClass: 'h-28', px: 240 };
    case 'lg':
      return { gridClass: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4', imgHeightClass: 'h-36', px: 320 };
    case 'xl':
      return { gridClass: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3', imgHeightClass: 'h-48', px: 480 };
  }
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getNextTrackIndex(
  currentIndex: number,
  totalTracks: number,
  direction: 'prev' | 'next'
): number {
  if (totalTracks <= 0) return -1;
  if (currentIndex < 0 || currentIndex >= totalTracks) return 0;
  if (direction === 'next') {
    return (currentIndex + 1) % totalTracks;
  }
  return (currentIndex - 1 + totalTracks) % totalTracks;
}
