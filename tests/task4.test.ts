import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runDuplicateScan } from '../electron/main/services/dedupEngine';
import {
  applySmartKeepStrategy,
  calculateCheckedBytes,
  findFullyCheckedGroups
} from '../src/utils/dedupHelpers';

async function setFileWithTime(filePath: string, content: string, mtimeSec: number) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content);
  const t = new Date(mtimeSec * 1000);
  await fs.utimes(filePath, t, t);
}

describe('Task 4: Duplicate File & Folder Engine', () => {
  it('detects duplicate files by name, size, and mtimeMs with tolerance', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'killer-dedup-files-'));
    try {
      await setFileWithTime(path.join(tmpDir, 'dirA', 'photo.jpg'), '123456', 1700000000);
      await setFileWithTime(path.join(tmpDir, 'dirB', 'photo.jpg'), '123456', 1700000001); // +1s within 2s tolerance
      await setFileWithTime(path.join(tmpDir, 'dirC', 'photo.jpg'), '123456', 1700000500); // different mtime -> not duplicate
      await setFileWithTime(path.join(tmpDir, 'dirD', 'photo.jpg'), '1234567', 1700000000); // different size -> not duplicate

      const res = await runDuplicateScan({
        sourcePaths: [tmpDir],
        includeFiles: true,
        includeFolders: false,
        mtimeToleranceMs: 2000
      });

      expect(res.groups).toHaveLength(1);
      expect(res.groups[0].kind).toBe('file');
      expect(res.groups[0].items).toHaveLength(2);
      expect(res.groups[0].reclaimableBytes).toBe(6);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('detects completely identical nested folders and ignores same-name folders with different content', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'killer-dedup-folders-'));
    try {
      // Identical folders: drive1/Trip2026 & drive2/Trip2026
      await setFileWithTime(path.join(tmpDir, 'drive1', 'Trip2026', 'sub', 'a.txt'), 'hello', 1700000000);
      await setFileWithTime(path.join(tmpDir, 'drive1', 'Trip2026', 'b.txt'), 'world!', 1700000000);

      await setFileWithTime(path.join(tmpDir, 'drive2', 'Trip2026', 'sub', 'a.txt'), 'hello', 1700000000);
      await setFileWithTime(path.join(tmpDir, 'drive2', 'Trip2026', 'b.txt'), 'world!', 1700000000);

      // Same name but different inner file size: drive3/Trip2026
      await setFileWithTime(path.join(tmpDir, 'drive3', 'Trip2026', 'sub', 'a.txt'), 'hello', 1700000000);
      await setFileWithTime(path.join(tmpDir, 'drive3', 'Trip2026', 'b.txt'), 'DIFFERENT_SIZE', 1700000000);

      const res = await runDuplicateScan({
        sourcePaths: [path.join(tmpDir, 'drive1'), path.join(tmpDir, 'drive2'), path.join(tmpDir, 'drive3')],
        includeFiles: false,
        includeFolders: true,
        mtimeToleranceMs: 2000
      });

      const tripGroup = res.groups.find((g) => g.name === 'Trip2026');
      expect(tripGroup).toBeDefined();
      expect(tripGroup!.kind).toBe('folder');
      expect(tripGroup!.items.map((i) => path.dirname(i.path)).sort()).toEqual([
        path.join(tmpDir, 'drive1'),
        path.join(tmpDir, 'drive2')
      ]);
      expect(tripGroup!.reclaimableBytes).toBe(11);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('Task 4: Smart Keep & Anti-Wipeout Guard', () => {
  it('applies smart keep strategies and detects fully checked groups', () => {
    const groups = [
      {
        id: 'g1',
        kind: 'file' as const,
        name: 'dup.jpg',
        unitSize: 1000,
        mtimeMs: 2000,
        items: [
          { path: '/a/dup.jpg', name: 'dup.jpg', size: 1000, mtimeMs: 1000, sourceRoot: '/a' },
          { path: '/long/path/dup.jpg', name: 'dup.jpg', size: 1000, mtimeMs: 3000, sourceRoot: '/long' }
        ],
        reclaimableBytes: 1000
      }
    ];

    const keepShortest = applySmartKeepStrategy(groups, 'keep_shortest_path');
    expect([...keepShortest]).toEqual(['/long/path/dup.jpg']);
    expect(findFullyCheckedGroups(groups, keepShortest)).toHaveLength(0);
    expect(calculateCheckedBytes(groups, keepShortest)).toBe(1000);

    const keepLongest = applySmartKeepStrategy(groups, 'keep_longest_path');
    expect([...keepLongest]).toEqual(['/a/dup.jpg']);

    const allChecked = new Set(['/a/dup.jpg', '/long/path/dup.jpg']);
    expect(findFullyCheckedGroups(groups, allChecked)).toHaveLength(1);
  });
});
