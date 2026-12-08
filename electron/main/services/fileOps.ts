import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import type {
  AuditEntry,
  BatchItemResult,
  BatchOpProgress,
  BatchOpResult,
  DeleteMode
} from '../../../src/types/ipc';
import type { AuditLogger } from './auditLogger';
import { isProtectedSystemPath } from './safetyGuard';

async function getEntrySizeSafe(targetPath: string): Promise<number> {
  try {
    const stat = await fs.lstat(targetPath);
    return stat.isDirectory() ? 0 : stat.size;
  } catch {
    return 0;
  }
}

export function collapseNestedPaths(paths: string[]): string[] {
  const unique = Array.from(new Set(paths.map((p) => path.resolve(p))));
  unique.sort((a, b) => a.length - b.length);
  const kept: string[] = [];

  for (const candidate of unique) {
    const hasAncestor = kept.some((ancestor) => {
      const rel = path.relative(ancestor, candidate);
      return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
    });
    if (!hasAncestor) {
      kept.push(candidate);
    }
  }
  return kept;
}

async function moveWithCrossDeviceFallback(src: string, targetPath: string): Promise<void> {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  try {
    await fs.rename(src, targetPath);
  } catch (renameErr) {
    const code = (renameErr as NodeJS.ErrnoException).code;
    if (code === 'EXDEV') {
      await fs.cp(src, targetPath, { recursive: true, preserveTimestamps: true });
      await fs.rm(src, { recursive: true, force: true });
    } else {
      throw renameErr;
    }
  }
}

export async function createDirectory(
  parentPath: string,
  folderName: string,
  auditLogger?: AuditLogger
): Promise<{ ok: boolean; path?: string; error?: string }> {
  const trimmed = folderName.trim();
  if (!trimmed || trimmed === '.' || trimmed === '..' || /[/\\]/.test(trimmed)) {
    return { ok: false, error: '資料夾名稱無效，請勿包含斜線或空白名稱' };
  }

  const targetPath = path.join(parentPath, trimmed);
  try {
    await fs.mkdir(targetPath, { recursive: false });
    if (auditLogger) {
      await auditLogger.appendEntries([
        {
          id: randomUUID(),
          timestamp: Date.now(),
          action: 'create_dir',
          sourcePath: targetPath,
          size: 0,
          success: true
        }
      ]);
    }
    return { ok: true, path: targetPath };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: message };
  }
}

export async function moveItems(
  sourcePaths: string[],
  destDir: string,
  options?: {
    auditLogger?: AuditLogger;
    onProgress?: (progress: BatchOpProgress) => void;
    platform?: NodeJS.Platform;
  }
): Promise<BatchOpResult> {
  const effectivePaths = collapseNestedPaths(sourcePaths);
  const results: BatchItemResult[] = [];
  const auditEntries: AuditEntry[] = [];
  const total = effectivePaths.length;

  for (let i = 0; i < effectivePaths.length; i++) {
    const src = effectivePaths[i];
    const size = await getEntrySizeSafe(src);
    const guard = isProtectedSystemPath(src, options?.platform);

    if (guard.protected) {
      const errMsg = guard.reason ?? '受保護的系統路徑';
      results.push({ path: src, size, success: false, error: errMsg });
      auditEntries.push({
        id: randomUUID(),
        timestamp: Date.now(),
        action: 'move',
        sourcePath: src,
        targetPath: destDir,
        size,
        success: false,
        error: errMsg
      });
      options?.onProgress?.({ action: 'move', completed: i + 1, total, currentPath: src });
      continue;
    }

    const baseName = path.basename(src);
    const targetPath = path.join(destDir, baseName);

    const rel = path.relative(src, destDir);
    if (src === destDir || (rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel))) {
      const errMsg = '無法將資料夾移動到自身或其子資料夾中';
      results.push({ path: src, targetPath, size, success: false, error: errMsg });
      auditEntries.push({
        id: randomUUID(),
        timestamp: Date.now(),
        action: 'move',
        sourcePath: src,
        targetPath,
        size,
        success: false,
        error: errMsg
      });
      options?.onProgress?.({ action: 'move', completed: i + 1, total, currentPath: src });
      continue;
    }

    try {
      const exists = await fs.access(targetPath).then(() => true).catch(() => false);
      if (exists) {
        throw new Error(`目標位置已存在同名項目：${baseName}`);
      }

      await moveWithCrossDeviceFallback(src, targetPath);

      results.push({ path: src, targetPath, size, success: true });
      auditEntries.push({
        id: randomUUID(),
        timestamp: Date.now(),
        action: 'move',
        sourcePath: src,
        targetPath,
        size,
        success: true
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      results.push({ path: src, targetPath, size, success: false, error: errMsg });
      auditEntries.push({
        id: randomUUID(),
        timestamp: Date.now(),
        action: 'move',
        sourcePath: src,
        targetPath,
        size,
        success: false,
        error: errMsg
      });
    }

    options?.onProgress?.({ action: 'move', completed: i + 1, total, currentPath: src });
  }

  if (options?.auditLogger) {
    await options.auditLogger.appendEntries(auditEntries);
  }

  const succeeded = results.filter((r) => r.success).length;
  return {
    action: 'move',
    total,
    succeeded,
    failed: total - succeeded,
    results
  };
}

export async function deleteItems(
  targetPaths: string[],
  mode: DeleteMode,
  options?: {
    trashFn?: (targetPath: string) => Promise<void>;
    safeTrashDir?: string;
    auditLogger?: AuditLogger;
    onProgress?: (progress: BatchOpProgress) => void;
    platform?: NodeJS.Platform;
  }
): Promise<BatchOpResult> {
  const action =
    mode === 'trash' ? 'trash' : mode === 'app_trash' ? 'app_trash' : 'permanent_delete';
  const effectivePaths = collapseNestedPaths(targetPaths);
  const results: BatchItemResult[] = [];
  const auditEntries: AuditEntry[] = [];
  const total = effectivePaths.length;

  for (let i = 0; i < effectivePaths.length; i++) {
    const target = effectivePaths[i];
    const size = await getEntrySizeSafe(target);
    const guard = isProtectedSystemPath(target, options?.platform);

    if (guard.protected) {
      const errMsg = guard.reason ?? '受保護的系統路徑';
      results.push({ path: target, size, success: false, error: errMsg });
      auditEntries.push({
        id: randomUUID(),
        timestamp: Date.now(),
        action,
        sourcePath: target,
        size,
        success: false,
        error: errMsg
      });
      options?.onProgress?.({ action, completed: i + 1, total, currentPath: target });
      continue;
    }

    try {
      let recordedTargetPath: string | undefined;

      if (mode === 'trash') {
        if (!options?.trashFn) {
          throw new Error('系統垃圾桶功能未提供');
        }
        await options.trashFn(target);
        recordedTargetPath = '系統垃圾桶';
      } else if (mode === 'app_trash') {
        if (!options?.safeTrashDir) {
          throw new Error('安全回收區目錄未設定');
        }
        const quarantinePath = path.join(
          options.safeTrashDir,
          `${randomUUID()}__${path.basename(target)}`
        );
        await moveWithCrossDeviceFallback(target, quarantinePath);
        recordedTargetPath = quarantinePath;
      } else {
        await fs.rm(target, { recursive: true, force: true });
        recordedTargetPath = '永久刪除';
      }

      results.push({ path: target, targetPath: recordedTargetPath, size, success: true });
      auditEntries.push({
        id: randomUUID(),
        timestamp: Date.now(),
        action,
        sourcePath: target,
        targetPath: recordedTargetPath,
        size,
        success: true
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      const isMissing =
        (err as NodeJS.ErrnoException)?.code === 'ENOENT' ||
        errMsg.includes('ENOENT') ||
        errMsg.includes('不存在') ||
        errMsg.toLowerCase().includes('does not exist');
      const trashUnsupported = mode === 'trash' && !isMissing;

      results.push({
        path: target,
        size,
        success: false,
        error: isMissing
          ? `檔案或資料夾已不存在（可能已隨母資料夾一併移除）：${errMsg}`
          : trashUnsupported
            ? `無法移至垃圾桶（此裝置可能不支援）：${errMsg}`
            : errMsg,
        trashUnsupported
      });
      auditEntries.push({
        id: randomUUID(),
        timestamp: Date.now(),
        action,
        sourcePath: target,
        size,
        success: false,
        error: errMsg
      });
    }

    options?.onProgress?.({ action, completed: i + 1, total, currentPath: target });
  }

  if (options?.auditLogger) {
    await options.auditLogger.appendEntries(auditEntries);
  }

  const succeeded = results.filter((r) => r.success).length;
  return {
    action,
    total,
    succeeded,
    failed: total - succeeded,
    results
  };
}

export async function restoreAuditEntry(
  entryId: string,
  auditLogger: AuditLogger
): Promise<{ ok: boolean; error?: string }> {
  const logs = await auditLogger.readLogs();
  const entry = logs.find((item) => item.id === entryId);

  if (!entry) {
    return { ok: false, error: '找不到對應的操作紀錄' };
  }
  if (entry.restored) {
    return { ok: false, error: '此項目已經還原過' };
  }
  if (!entry.success || !entry.targetPath || (entry.action !== 'move' && entry.action !== 'app_trash')) {
    return { ok: false, error: '此操作類型不支援自動一鍵還原' };
  }

  const backupExists = await fs.access(entry.targetPath).then(() => true).catch(() => false);
  if (!backupExists) {
    return { ok: false, error: `備份或目標檔案已不存在：${entry.targetPath}` };
  }

  const destOccupied = await fs.access(entry.sourcePath).then(() => true).catch(() => false);
  if (destOccupied) {
    return { ok: false, error: `原路徑已存在同名項目，無法直接覆蓋還原：${entry.sourcePath}` };
  }

  try {
    await moveWithCrossDeviceFallback(entry.targetPath, entry.sourcePath);
    await auditLogger.markRestored(entry.id);
    await auditLogger.appendEntries([
      {
        id: randomUUID(),
        timestamp: Date.now(),
        action: 'restore',
        sourcePath: entry.targetPath,
        targetPath: entry.sourcePath,
        size: entry.size,
        success: true
      }
    ]);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
