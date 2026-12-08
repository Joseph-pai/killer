import { createHash } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import type {
  DedupFileCategory,
  DedupGroup,
  DedupItem,
  DedupProgress,
  DedupScanOptions,
  DedupScanResult
} from '../../../src/types/ipc';

interface ScannedFileRecord {
  path: string;
  name: string;
  size: number;
  mtimeMs: number;
  sourceRoot: string;
}

interface ScannedFolderRecord {
  path: string;
  name: string;
  totalSize: number;
  fileCount: number;
  mtimeMs: number;
  signature: string;
  sourceRoot: string;
  parentPath: string;
}

const activeDedupScans = new Map<string, AbortController>();

const SYSTEM_EXCLUDED_DIRS = new Set([
  'node_modules',
  '.git',
  '__pycache__',
  'library',
  'appdata',
  '$recycle.bin',
  'system volume information',
  '.trash',
  '.trashes',
  '.spotlight-v100',
  '.fseventsd',
  '.temporaryitems'
]);

const SYSTEM_JUNK_EXTENSIONS = new Set([
  '.tmp',
  '.temp',
  '.cache',
  '.lock',
  '.pyc',
  '.pyo',
  '.o',
  '.obj',
  '.class',
  '.dll',
  '.so',
  '.dylib',
  '.sys',
  '.lnk'
]);

const CATEGORY_EXTENSIONS: Record<Exclude<DedupFileCategory, 'all_non_system' | 'custom'>, Set<string>> = {
  documents: new Set([
    '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
    '.txt', '.md', '.csv', '.rtf', '.pages', '.numbers', '.key', '.odt', '.ods'
  ]),
  images: new Set([
    '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.heic',
    '.svg', '.raw', '.cr2', '.nef', '.arw', '.tiff', '.tif'
  ]),
  audio: new Set(['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg', '.wma', '.aiff']),
  video: new Set(['.mp4', '.mov', '.mkv', '.avi', '.webm', '.wmv', '.m4v', '.flv'])
};

export function matchesDedupFileFilter(
  fileName: string,
  categories?: DedupFileCategory[],
  customExtensions?: string[]
): boolean {
  const ext = path.extname(fileName).toLowerCase();
  const activeCats: DedupFileCategory[] =
    categories && categories.length > 0 ? categories : ['all_non_system'];

  if (activeCats.includes('all_non_system')) {
    return !SYSTEM_JUNK_EXTENSIONS.has(ext);
  }

  for (const cat of activeCats) {
    if (cat === 'custom') {
      const normalized = (customExtensions ?? [])
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
        .map((e) => (e.startsWith('.') ? e : `.${e}`));
      if (normalized.includes(ext)) return true;
    } else if (cat !== 'all_non_system') {
      if (CATEGORY_EXTENSIONS[cat].has(ext)) return true;
    }
  }

  return false;
}

function quantizeMtime(mtimeMs: number, toleranceMs: number): number {
  if (toleranceMs <= 0) return Math.round(mtimeMs);
  return Math.round(mtimeMs / toleranceMs);
}

function clusterFilesByMtime(files: ScannedFileRecord[], toleranceMs: number): ScannedFileRecord[][] {
  if (files.length < 2) return [];
  const sorted = [...files].sort((a, b) => a.mtimeMs - b.mtimeMs);
  const clusters: ScannedFileRecord[][] = [];
  let current: ScannedFileRecord[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const prev = current[0];
    const item = sorted[i];
    if (Math.abs(item.mtimeMs - prev.mtimeMs) <= toleranceMs) {
      current.push(item);
    } else {
      if (current.length >= 2) clusters.push(current);
      current = [item];
    }
  }
  if (current.length >= 2) clusters.push(current);
  return clusters;
}

function isInsideAnyFolder(filePath: string, folderSet: Set<string>): boolean {
  if (folderSet.size === 0) return false;
  let current = path.dirname(filePath);
  while (true) {
    if (folderSet.has(current)) return true;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return false;
}

function resolveMostSpecificSource(itemPath: string, sortedSourcesDesc: string[]): string {
  for (const src of sortedSourcesDesc) {
    if (itemPath === src || itemPath.startsWith(src + path.sep) || itemPath.startsWith(`${src}/`) || itemPath.startsWith(`${src}\\`)) {
      return src;
    }
  }
  return sortedSourcesDesc[sortedSourcesDesc.length - 1] ?? '';
}

export async function runDuplicateScan(
  options: DedupScanOptions,
  taskId = `dedup-${Date.now()}`,
  onProgress?: (progress: DedupProgress) => void
): Promise<DedupScanResult> {
  const controller = new AbortController();
  activeDedupScans.set(taskId, controller);

  const toleranceMs = options.mtimeToleranceMs ?? 2000;
  const includeHidden = options.includeHidden ?? false;
  const uniqueSources = Array.from(new Set(options.sourcePaths.map((p) => path.resolve(p))));
  const sortedSourcesDesc = [...uniqueSources].sort((a, b) => b.length - a.length);
  const crossSourceOnly = Boolean(options.crossSourceOnly && uniqueSources.length >= 2);
  const matchParentStructure = Boolean(options.matchParentStructure);

  const allFiles: ScannedFileRecord[] = [];
  const allFolders: ScannedFolderRecord[] = [];
  let scannedFiles = 0;
  let scannedFolders = 0;

  async function walkDir(
    dirPath: string,
    parentPath: string,
    sourceRoot: string,
    isRootSource: boolean
  ): Promise<{ signature: string; totalSize: number; fileCount: number; maxMtimeMs: number }> {
    if (controller.signal.aborted) {
      return { signature: '', totalSize: 0, fileCount: 0, maxMtimeMs: 0 };
    }

    scannedFolders += 1;
    if (scannedFolders % 10 === 0) {
      onProgress?.({
        taskId,
        currentPath: dirPath,
        scannedFiles,
        scannedFolders,
        done: false
      });
      await new Promise<void>((resolve) => setImmediate(resolve));
    }

    const childSignatures: string[] = [];
    let totalSize = 0;
    let fileCount = 0;
    let maxMtimeMs = 0;

    let dirents;
    try {
      dirents = await fs.readdir(dirPath, { withFileTypes: true });
    } catch {
      return { signature: `ERR:${path.basename(dirPath)}`, totalSize: 0, fileCount: 0, maxMtimeMs: 0 };
    }

    for (const dirent of dirents) {
      if (controller.signal.aborted) break;
      const nameLower = dirent.name.toLowerCase();
      if (dirent.name === '.DS_Store' || nameLower === 'thumbs.db') continue;
      if (!includeHidden && dirent.name.startsWith('.')) continue;

      const fullPath = path.join(dirPath, dirent.name);
      let stat;
      try {
        stat = await fs.lstat(fullPath);
      } catch {
        continue;
      }

      if (stat.isSymbolicLink()) continue;

      if (stat.isDirectory()) {
        if (SYSTEM_EXCLUDED_DIRS.has(nameLower)) continue;
        const sub = await walkDir(fullPath, dirPath, sourceRoot, false);
        totalSize += sub.totalSize;
        fileCount += sub.fileCount;
        if (sub.maxMtimeMs > maxMtimeMs) maxMtimeMs = sub.maxMtimeMs;
        if (options.includeFolders) {
          childSignatures.push(`D:${dirent.name}:${sub.signature}`);
        }
      } else if (stat.isFile()) {
        scannedFiles += 1;
        if (scannedFiles % 200 === 0) {
          onProgress?.({
            taskId,
            currentPath: fullPath,
            scannedFiles,
            scannedFolders,
            done: false
          });
          await new Promise<void>((resolve) => setImmediate(resolve));
        }

        totalSize += stat.size;
        fileCount += 1;
        if (stat.mtimeMs > maxMtimeMs) maxMtimeMs = stat.mtimeMs;

        const matchesFilter = matchesDedupFileFilter(
          dirent.name,
          options.fileCategories,
          options.customExtensions
        );

        if (options.includeFiles && matchesFilter) {
          allFiles.push({
            path: fullPath,
            name: dirent.name,
            size: stat.size,
            mtimeMs: stat.mtimeMs,
            sourceRoot
          });
        }

        if (options.includeFolders) {
          const qTime = quantizeMtime(stat.mtimeMs, toleranceMs);
          childSignatures.push(`F:${dirent.name}:${stat.size}:${qTime}`);
        }
      }
    }

    let hash = '';
    if (options.includeFolders) {
      childSignatures.sort();
      hash = createHash('sha256').update(childSignatures.join('|')).digest('hex');

      if (!isRootSource && fileCount > 0) {
        allFolders.push({
          path: dirPath,
          name: path.basename(dirPath),
          totalSize,
          fileCount,
          mtimeMs: maxMtimeMs,
          signature: hash,
          sourceRoot,
          parentPath
        });
      }
    }

    return { signature: hash, totalSize, fileCount, maxMtimeMs };
  }

  try {
    for (const src of uniqueSources) {
      if (controller.signal.aborted) break;
      await walkDir(src, path.dirname(src), src, false);
    }

    if (controller.signal.aborted) {
      onProgress?.({
        taskId,
        currentPath: '',
        scannedFiles,
        scannedFolders,
        done: true,
        cancelled: true
      });
      return {
        groups: [],
        totalScannedFiles: scannedFiles,
        totalScannedFolders: scannedFolders,
        totalReclaimableBytes: 0,
        cancelled: true
      };
    }

    const groups: DedupGroup[] = [];
    const reportedDupFolderPaths = new Set<string>();

    // 1. Group identical folders
    if (options.includeFolders) {
      const folderBuckets = new Map<string, ScannedFolderRecord[]>();
      for (const folder of allFolders) {
        const key = `${folder.name}::${folder.signature}`;
        const list = folderBuckets.get(key) ?? [];
        list.push(folder);
        folderBuckets.set(key, list);
      }

      const dupFolderPaths = new Set<string>();
      const rawFolderGroups: ScannedFolderRecord[][] = [];
      for (const list of folderBuckets.values()) {
        const byPath = new Map<string, ScannedFolderRecord>();
        for (const item of list) byPath.set(item.path, item);
        const uniqueList = Array.from(byPath.values());
        if (uniqueList.length >= 2) {
          rawFolderGroups.push(uniqueList);
          for (const item of uniqueList) dupFolderPaths.add(item.path);
        }
      }

      for (const list of rawFolderGroups) {
        const allParentsAreDup = list.every((item) => dupFolderPaths.has(item.parentPath));
        if (allParentsAreDup) continue;

        const first = list[0];
        const items: DedupItem[] = list.map((f) => {
          reportedDupFolderPaths.add(f.path);
          return {
            path: f.path,
            name: f.name,
            size: f.totalSize,
            mtimeMs: f.mtimeMs,
            sourceRoot: resolveMostSpecificSource(f.path, sortedSourcesDesc)
          };
        });

        if (crossSourceOnly && new Set(items.map((i) => i.sourceRoot)).size < 2) {
          continue;
        }

        groups.push({
          id: `folder-${first.name}-${first.signature.slice(0, 10)}`,
          kind: 'folder',
          name: first.name,
          unitSize: first.totalSize,
          mtimeMs: first.mtimeMs,
          fileCount: first.fileCount,
          items,
          reclaimableBytes: first.totalSize * (items.length - 1)
        });
      }
    }

    // 2. Group duplicate files (excluding files already inside reported duplicate folders!)
    if (options.includeFiles) {
      const fileBuckets = new Map<string, ScannedFileRecord[]>();
      for (const file of allFiles) {
        if (isInsideAnyFolder(file.path, reportedDupFolderPaths)) continue;
        const parentKey = matchParentStructure ? `::${path.basename(path.dirname(file.path))}` : '';
        const key = `${file.name}::${file.size}${parentKey}`;
        const list = fileBuckets.get(key) ?? [];
        list.push(file);
        fileBuckets.set(key, list);
      }

      let fileGroupCounter = 0;
      for (const list of fileBuckets.values()) {
        const byPath = new Map<string, ScannedFileRecord>();
        for (const item of list) byPath.set(item.path, item);
        const clusters = clusterFilesByMtime(Array.from(byPath.values()), toleranceMs);

        for (const cluster of clusters) {
          const items: DedupItem[] = cluster.map((f) => ({
            path: f.path,
            name: f.name,
            size: f.size,
            mtimeMs: f.mtimeMs,
            sourceRoot: resolveMostSpecificSource(f.path, sortedSourcesDesc)
          }));

          if (crossSourceOnly && new Set(items.map((i) => i.sourceRoot)).size < 2) {
            continue;
          }

          fileGroupCounter += 1;
          const first = cluster[0];

          groups.push({
            id: `file-${fileGroupCounter}-${first.name}`,
            kind: 'file',
            name: first.name,
            unitSize: first.size,
            mtimeMs: first.mtimeMs,
            items,
            reclaimableBytes: first.size * (items.length - 1)
          });
        }
      }
    }

    groups.sort((a, b) => b.reclaimableBytes - a.reclaimableBytes);
    const totalReclaimableBytes = groups.reduce((sum, g) => sum + g.reclaimableBytes, 0);

    onProgress?.({
      taskId,
      currentPath: '',
      scannedFiles,
      scannedFolders,
      done: true
    });

    return {
      groups,
      totalScannedFiles: scannedFiles,
      totalScannedFolders: scannedFolders,
      totalReclaimableBytes
    };
  } catch (err) {
    return {
      groups: [],
      totalScannedFiles: scannedFiles,
      totalScannedFolders: scannedFolders,
      totalReclaimableBytes: 0,
      error: err instanceof Error ? err.message : String(err)
    };
  } finally {
    activeDedupScans.delete(taskId);
  }
}

export function cancelDedupScan(taskId: string): boolean {
  const controller = activeDedupScans.get(taskId);
  if (!controller) return false;
  controller.abort();
  return true;
}
