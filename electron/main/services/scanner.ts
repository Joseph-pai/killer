import fs from 'fs/promises';
import path from 'path';
import type { FileNode, ReadDirResult, ScanProgress } from '../../../src/types/ipc';
import { getTypeLabel } from '../../../src/utils/sortAndFormat';

const activeScans = new Map<string, AbortController>();
const BATCH_NOTIFY_SIZE = 50;

export async function readDirectory(
  dirPath: string,
  taskId = `scan-${Date.now()}`,
  onProgress?: (progress: ScanProgress) => void,
  showHidden = false
): Promise<ReadDirResult> {
  const controller = new AbortController();
  activeScans.set(taskId, controller);

  const entries: FileNode[] = [];
  let scannedCount = 0;

  try {
    const dir = await fs.opendir(dirPath);

    try {
      for await (const dirent of dir) {
        if (controller.signal.aborted) {
          onProgress?.({
            taskId,
            currentPath: dirPath,
            scannedCount,
            done: true,
            cancelled: true
          });
          return {
            path: dirPath,
            entries,
            totalCount: entries.length,
            cancelled: true
          };
        }

        if (!showHidden && dirent.name.startsWith('.')) {
          continue;
        }

        const fullPath = path.join(dirPath, dirent.name);
        let size = 0;
        let mtimeMs = 0;
        let birthtimeMs = 0;
        let isDirectory = dirent.isDirectory();

        try {
          const stat = await fs.lstat(fullPath);
          isDirectory = stat.isDirectory();
          size = isDirectory ? 0 : stat.size;
          mtimeMs = stat.mtimeMs;
          birthtimeMs = stat.birthtimeMs;
        } catch {
          // Skip unreadable stat metadata gracefully
        }

        const extension = isDirectory ? '' : path.extname(dirent.name).toLowerCase();
        entries.push({
          name: dirent.name,
          path: fullPath,
          isDirectory,
          size,
          mtimeMs,
          birthtimeMs,
          extension,
          typeLabel: getTypeLabel(isDirectory, extension)
        });

        scannedCount += 1;
        if (scannedCount % BATCH_NOTIFY_SIZE === 0) {
          onProgress?.({
            taskId,
            currentPath: dirPath,
            scannedCount,
            done: false
          });
          await new Promise<void>((resolve) => setImmediate(resolve));
        }
      }
    } finally {
      await dir.close().catch(() => undefined);
    }

    onProgress?.({
      taskId,
      currentPath: dirPath,
      scannedCount,
      done: true
    });

    return {
      path: dirPath,
      entries,
      totalCount: entries.length
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    onProgress?.({
      taskId,
      currentPath: dirPath,
      scannedCount,
      done: true,
      error: message
    });
    return {
      path: dirPath,
      entries,
      totalCount: entries.length,
      error: message
    };
  } finally {
    activeScans.delete(taskId);
  }
}

export function cancelScan(taskId: string): boolean {
  const controller = activeScans.get(taskId);
  if (!controller) return false;
  controller.abort();
  return true;
}
