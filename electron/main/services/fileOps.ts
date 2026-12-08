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
  const results: BatchItemResult[] = [];
  const auditEntries: AuditEntry[] = [];
  const total = sourcePaths.length;

  for (let i = 0; i < sourcePaths.length; i++) {
    const src = sourcePaths[i];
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

    // Prevent moving a folder into itself or its own subdirectory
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
    auditLogger?: AuditLogger;
    onProgress?: (progress: BatchOpProgress) => void;
    platform?: NodeJS.Platform;
  }
): Promise<BatchOpResult> {
  const action = mode === 'trash' ? 'trash' : 'permanent_delete';
  const results: BatchItemResult[] = [];
  const auditEntries: AuditEntry[] = [];
  const total = targetPaths.length;

  for (let i = 0; i < targetPaths.length; i++) {
    const target = targetPaths[i];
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
      if (mode === 'trash') {
        if (!options?.trashFn) {
          throw new Error('系統垃圾桶功能未提供');
        }
        await options.trashFn(target);
      } else {
        await fs.rm(target, { recursive: true, force: true });
      }

      results.push({ path: target, size, success: true });
      auditEntries.push({
        id: randomUUID(),
        timestamp: Date.now(),
        action,
        sourcePath: target,
        targetPath: mode === 'trash' ? '系統垃圾桶' : '永久刪除',
        size,
        success: true
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      const trashUnsupported = mode === 'trash';
      results.push({
        path: target,
        size,
        success: false,
        error: trashUnsupported ? `無法移至垃圾桶（此裝置可能不支援）：${errMsg}` : errMsg,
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
