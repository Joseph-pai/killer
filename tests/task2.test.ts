import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { parseMacVolumes, parseWindowsDrivesJson } from '../electron/main/services/driveDetector';
import { cancelScan, readDirectory } from '../electron/main/services/scanner';
import type { FileNode } from '../src/types/ipc';
import { formatBytes, getTypeLabel, sortFileNodes } from '../src/utils/sortAndFormat';

const sampleNodes: FileNode[] = [
  {
    name: 'zebra.txt',
    path: '/tmp/zebra.txt',
    isDirectory: false,
    size: 500,
    mtimeMs: 1000,
    birthtimeMs: 1000,
    extension: '.txt',
    typeLabel: '文件 (TXT)'
  },
  {
    name: 'alpha.jpg',
    path: '/tmp/alpha.jpg',
    isDirectory: false,
    size: 2048,
    mtimeMs: 3000,
    birthtimeMs: 3000,
    extension: '.jpg',
    typeLabel: '圖片 (JPG)'
  },
  {
    name: 'folderB',
    path: '/tmp/folderB',
    isDirectory: true,
    size: 0,
    mtimeMs: 2000,
    birthtimeMs: 2000,
    extension: '',
    typeLabel: '資料夾'
  }
];

describe('Task 2: Sorting & Formatting Utilities', () => {
  it('sorts folders first and then by name ascending/descending', () => {
    const asc = sortFileNodes(sampleNodes, 'name', 'asc', true);
    expect(asc.map((n) => n.name)).toEqual(['folderB', 'alpha.jpg', 'zebra.txt']);

    const desc = sortFileNodes(sampleNodes, 'name', 'desc', true);
    expect(desc.map((n) => n.name)).toEqual(['folderB', 'zebra.txt', 'alpha.jpg']);
  });

  it('sorts by size and mtimeMs correctly', () => {
    const bySizeDesc = sortFileNodes(sampleNodes, 'size', 'desc', false);
    expect(bySizeDesc.map((n) => n.name)).toEqual(['alpha.jpg', 'zebra.txt', 'folderB']);

    const byTimeDesc = sortFileNodes(sampleNodes, 'mtimeMs', 'desc', false);
    expect(byTimeDesc.map((n) => n.name)).toEqual(['alpha.jpg', 'folderB', 'zebra.txt']);
  });

  it('formats bytes and resolves type labels', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(getTypeLabel(true, '')).toBe('資料夾');
    expect(getTypeLabel(false, '.mp3')).toBe('音訊 (MP3)');
    expect(getTypeLabel(false, '.png')).toBe('圖片 (PNG)');
  });
});

describe('Task 2: Cross-Platform Drive Detection Parsers', () => {
  it('parses Windows WMI/CIM logical disk JSON array and single object', () => {
    const jsonArray = JSON.stringify([
      { DeviceID: 'C:', VolumeName: 'System', DriveType: 3, Size: 500000, FreeSpace: 100000 },
      { DeviceID: 'E:', VolumeName: 'SD_CARD', DriveType: 2, Size: 64000, FreeSpace: 32000 }
    ]);
    const drives = parseWindowsDrivesJson(jsonArray);
    expect(drives).toHaveLength(2);
    expect(drives[0]).toMatchObject({ id: 'win-C', mountPath: 'C:\\', type: 'local' });
    expect(drives[1]).toMatchObject({ id: 'win-E', mountPath: 'E:\\', type: 'external', name: 'SD_CARD (E:)' });

    const single = parseWindowsDrivesJson(JSON.stringify({ DeviceID: 'Z:', VolumeName: null, DriveType: 4 }));
    expect(single[0].type).toBe('network');
  });

  it('parses macOS /Volumes and skips root symlinks and hidden volumes', () => {
    const drives = parseMacVolumes(
      [
        { name: 'Macintosh HD', isRootSymlink: true },
        { name: '.timemachine', isRootSymlink: false },
        { name: 'CameraSD', isRootSymlink: false }
      ],
      '/Users/joseph'
    );
    expect(drives.map((d) => d.mountPath)).toEqual(['/Users/joseph', '/', '/Volumes/CameraSD']);
    expect(drives[2].type).toBe('external');
  });
});

describe('Task 2: Async Directory Scanner & Cancellation', () => {
  it('reads files and directories from a temp folder and supports cancellation', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'killer-scan-'));
    try {
      await fs.mkdir(path.join(tmpDir, 'sub'));
      await fs.writeFile(path.join(tmpDir, 'hello.txt'), 'hello world');

      const result = await readDirectory(tmpDir, 'test-scan-1');
      expect(result.error).toBeUndefined();
      expect(result.totalCount).toBe(2);
      expect(result.entries.find((e) => e.name === 'sub')?.isDirectory).toBe(true);
      expect(result.entries.find((e) => e.name === 'hello.txt')?.size).toBe(11);
      expect(cancelScan('non-existent')).toBe(false);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
