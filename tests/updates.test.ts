import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { AuditLogger } from '../electron/main/services/auditLogger';
import { matchesDedupFileFilter, runDuplicateScan } from '../electron/main/services/dedupEngine';
import {
  collapseNestedPaths,
  deleteItems,
  restoreAuditEntry
} from '../electron/main/services/fileOps';
import { readDirectory } from '../electron/main/services/scanner';
import { applySmartKeepStrategy, invertCheckedPaths } from '../src/utils/dedupHelpers';

async function writeDatedFile(filePath: string, content: string, mtimeSec: number) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content);
  const t = new Date(mtimeSec * 1000);
  await fs.utimes(filePath, t, t);
}

describe('Updates: Hidden files toggle & Dedup file category filter', () => {
  it('hides dot-files by default in scanner and shows them when showHidden is true', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'killer-hidden-'));
    try {
      await fs.writeFile(path.join(tmpDir, '.hidden.txt'), 'secret');
      await fs.writeFile(path.join(tmpDir, 'visible.txt'), 'hello');

      const defaultRes = await readDirectory(tmpDir, 'scan-hidden-1', undefined, false);
      expect(defaultRes.entries.map((e) => e.name)).toEqual(['visible.txt']);

      const shownRes = await readDirectory(tmpDir, 'scan-hidden-2', undefined, true);
      expect(shownRes.entries.map((e) => e.name).sort()).toEqual(['.hidden.txt', 'visible.txt']);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('filters duplicate scan by document/audio categories and excludes files inside duplicate folders', async () => {
    expect(matchesDedupFileFilter('report.docx', ['documents'])).toBe(true);
    expect(matchesDedupFileFilter('song.mp3', ['documents'])).toBe(false);
    expect(matchesDedupFileFilter('song.mp3', ['audio'])).toBe(true);

    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'killer-dedup-filter-'));
    try {
      // Duplicate folder with inner PDF
      await writeDatedFile(path.join(tmpDir, 'A', 'Meeting', 'doc.pdf'), 'pdf1', 1700000000);
      await writeDatedFile(path.join(tmpDir, 'B', 'Meeting', 'doc.pdf'), 'pdf1', 1700000000);
      // Standalone duplicate docx & mp3
      await writeDatedFile(path.join(tmpDir, 'A', 'notes.docx'), 'docx', 1700000000);
      await writeDatedFile(path.join(tmpDir, 'B', 'notes.docx'), 'docx', 1700000000);
      await writeDatedFile(path.join(tmpDir, 'A', 'track.mp3'), 'mp3data', 1700000000);
      await writeDatedFile(path.join(tmpDir, 'B', 'track.mp3'), 'mp3data', 1700000000);

      const res = await runDuplicateScan({
        sourcePaths: [path.join(tmpDir, 'A'), path.join(tmpDir, 'B')],
        includeFiles: true,
        includeFolders: true,
        fileCategories: ['documents']
      });

      // Should contain 'Meeting' folder and 'notes.docx', NOT 'doc.pdf' (inside Meeting) and NOT 'track.mp3'
      const names = res.groups.map((g) => g.name).sort();
      expect(names).toEqual(['Meeting', 'notes.docx']);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('respects crossSourceOnly and matchParentStructure options', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'killer-cross-'));
    try {
      // Same file in two subfolders of SourceA (should be ignored when crossSourceOnly=true)
      await writeDatedFile(path.join(tmpDir, 'SourceA', 'Jan', 'report.pdf'), 'pdfdata', 1700000000);
      await writeDatedFile(path.join(tmpDir, 'SourceA', 'Feb', 'report.pdf'), 'pdfdata', 1700000000);

      // Same file across SourceA and SourceB with matching parent folder 'Course'
      await writeDatedFile(path.join(tmpDir, 'SourceA', 'Course', 'slide.pdf'), 'slidedata', 1700000000);
      await writeDatedFile(path.join(tmpDir, 'SourceB', 'Course', 'slide.pdf'), 'slidedata', 1700000000);

      // Same file across SourceA and SourceB with DIFFERENT parent folders
      await writeDatedFile(path.join(tmpDir, 'SourceA', 'DirX', 'misc.pdf'), 'miscdata', 1700000000);
      await writeDatedFile(path.join(tmpDir, 'SourceB', 'DirY', 'misc.pdf'), 'miscdata', 1700000000);

      const res = await runDuplicateScan({
        sourcePaths: [path.join(tmpDir, 'SourceA'), path.join(tmpDir, 'SourceB')],
        includeFiles: true,
        includeFolders: false,
        fileCategories: ['documents'],
        crossSourceOnly: true,
        matchParentStructure: true
      });

      expect(res.groups.map((g) => g.name)).toEqual(['slide.pdf']);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('Updates: Nested path collapse, Safe Trash & One-click Restore', () => {
  it('collapses nested paths and supports app_trash + one-click restore', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'killer-restore-'));
    const safeTrashDir = path.join(tmpDir, '.safe-trash');
    const logger = new AuditLogger(path.join(tmpDir, 'audit.json'));

    try {
      const folder = path.join(tmpDir, 'WorkFolder');
      const innerFile = path.join(folder, 'file.pdf');
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(innerFile, 'pdf-content');

      expect(collapseNestedPaths([innerFile, folder])).toEqual([path.resolve(folder)]);

      const delRes = await deleteItems([folder, innerFile], 'app_trash', {
        safeTrashDir,
        auditLogger: logger
      });
      expect(delRes.total).toBe(1);
      expect(delRes.succeeded).toBe(1);
      expect(await fs.access(folder).then(() => true).catch(() => false)).toBe(false);

      const logs = await logger.readLogs();
      expect(logs).toHaveLength(1);

      const restoreRes = await restoreAuditEntry(logs[0].id, logger);
      expect(restoreRes.ok).toBe(true);
      expect(await fs.access(innerFile).then(() => true).catch(() => false)).toBe(true);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('classifies ENOENT trash error as missing rather than unsupported', async () => {
    const res = await deleteItems(['/non/existent/file-xyz.pdf'], 'trash', {
      trashFn: async () => {
        const err = new Error('ENOENT: no such file');
        (err as NodeJS.ErrnoException).code = 'ENOENT';
        throw err;
      }
    });
    expect(res.failed).toBe(1);
    expect(res.results[0].trashUnsupported).toBe(false);
  });
});

describe('Updates: Smart Keep by Source & Invert Selection', () => {
  it('keeps items from preferredSource and inverts selection cleanly', () => {
    const groups = [
      {
        id: 'g1',
        kind: 'file' as const,
        name: 'same.pdf',
        unitSize: 100,
        mtimeMs: 1000,
        items: [
          { path: '/Desktop/same.pdf', name: 'same.pdf', size: 100, mtimeMs: 1000, sourceRoot: '/Desktop' },
          { path: '/Downloads/same.pdf', name: 'same.pdf', size: 100, mtimeMs: 1000, sourceRoot: '/Downloads' }
        ],
        reclaimableBytes: 100
      }
    ];

    const keepDownloads = applySmartKeepStrategy(groups, 'keep_by_source', '/Downloads');
    expect([...keepDownloads]).toEqual(['/Desktop/same.pdf']);

    const inverted = invertCheckedPaths(groups, keepDownloads);
    expect([...inverted]).toEqual(['/Downloads/same.pdf']);
  });
});
