import { describe, expect, it } from 'vitest';
import {
  buildMediaUrl,
  formatAudioTime,
  getNextTrackIndex,
  getThumbnailConfig,
  isAudioExtension,
  isImageExtension
} from '../src/utils/mediaUtils';

describe('Task 5: Media & Thumbnail Utilities', () => {
  it('identifies image and audio extensions case-insensitively', () => {
    expect(isImageExtension('.JPG')).toBe(true);
    expect(isImageExtension('.webp')).toBe(true);
    expect(isImageExtension('.mp3')).toBe(false);

    expect(isAudioExtension('.MP3')).toBe(true);
    expect(isAudioExtension('.flac')).toBe(true);
    expect(isAudioExtension('.png')).toBe(false);
  });

  it('builds safe app-media URLs for Windows and macOS paths with optional thumb size', () => {
    const url1 = buildMediaUrl('C:\\Users\\Joseph\\My Photos\\pic 1.jpg', 240);
    expect(url1).toContain('app-media://local/?');
    const parsed1 = new URL(url1);
    expect(parsed1.searchParams.get('path')).toBe('C:\\Users\\Joseph\\My Photos\\pic 1.jpg');
    expect(parsed1.searchParams.get('thumb')).toBe('240');

    const url2 = buildMediaUrl('/Volumes/SD/音樂/song.mp3');
    const parsed2 = new URL(url2);
    expect(parsed2.searchParams.get('path')).toBe('/Volumes/SD/音樂/song.mp3');
    expect(parsed2.searchParams.get('thumb')).toBeNull();
  });

  it('returns distinct thumbnail configurations for sm, md, lg, xl', () => {
    expect(getThumbnailConfig('sm').px).toBeLessThan(getThumbnailConfig('md').px);
    expect(getThumbnailConfig('md').px).toBeLessThan(getThumbnailConfig('lg').px);
    expect(getThumbnailConfig('lg').px).toBeLessThan(getThumbnailConfig('xl').px);
  });

  it('formats audio duration and computes wrapped playlist indices', () => {
    expect(formatAudioTime(0)).toBe('00:00');
    expect(formatAudioTime(125)).toBe('02:05');
    expect(formatAudioTime(-5)).toBe('00:00');

    expect(getNextTrackIndex(0, 3, 'prev')).toBe(2);
    expect(getNextTrackIndex(2, 3, 'next')).toBe(0);
    expect(getNextTrackIndex(0, 0, 'next')).toBe(-1);
  });
});
