import type { DriveInfo } from '../types/ipc';

const MAC_PROTECTED_PATHS = new Set([
  '/',
  '/System',
  '/Applications',
  '/Library',
  '/Users',
  '/bin',
  '/sbin',
  '/usr',
  '/etc',
  '/var',
  '/private',
  '/Volumes'
]);

const WIN_PROTECTED_PATHS = new Set([
  'c:\\windows',
  'c:\\program files',
  'c:\\program files (x86)',
  'c:\\users',
  'c:\\programdata'
]);

function normalizeForCompare(p: string, platform: string): string {
  if (platform === 'win32') {
    const cleaned = p.replace(/\//g, '\\').replace(/\\+$/, '');
    return cleaned.length === 2 && cleaned[1] === ':' ? `${cleaned}\\`.toLowerCase() : cleaned.toLowerCase();
  }
  const cleaned = p.replace(/\/+/g, '/');
  return cleaned.length > 1 && cleaned.endsWith('/') ? cleaned.slice(0, -1) : cleaned;
}

export function isProtectedSystemPath(
  targetPath: string,
  platform: string = typeof process !== 'undefined' ? process.platform : 'darwin'
): { protected: boolean; reason?: string } {
  const norm = normalizeForCompare(targetPath, platform);

  if (platform === 'win32') {
    if (/^[a-z]:\\$/i.test(norm)) {
      return { protected: true, reason: '禁止直接刪除或移動磁碟根目錄' };
    }
    if (WIN_PROTECTED_PATHS.has(norm)) {
      return { protected: true, reason: '禁止操作 Windows 系統關鍵目錄' };
    }
    return { protected: false };
  }

  if (MAC_PROTECTED_PATHS.has(norm)) {
    return { protected: true, reason: '禁止直接刪除或移動系統關鍵目錄' };
  }

  if (/^\/Volumes\/[^/]+$/.test(norm)) {
    return { protected: true, reason: '禁止直接刪除或移動外接裝置掛載根目錄' };
  }

  return { protected: false };
}

export function isExternalStoragePath(targetPath: string, drives: DriveInfo[]): boolean {
  const lower = targetPath.toLowerCase();
  for (const drive of drives) {
    if (drive.type === 'external') {
      const mount = drive.mountPath.toLowerCase();
      if (
        lower === mount ||
        lower.startsWith(mount.endsWith('/') || mount.endsWith('\\') ? mount : `${mount}/`) ||
        lower.startsWith(`${mount}\\`)
      ) {
        return true;
      }
    }
  }
  return targetPath.startsWith('/Volumes/');
}

export function validateOperationTargets(
  paths: string[],
  drives: DriveInfo[],
  platform?: string
): {
  allowed: boolean;
  blocked: { path: string; reason: string }[];
  hasExternalPaths: boolean;
} {
  const blocked: { path: string; reason: string }[] = [];
  let hasExternalPaths = false;

  for (const p of paths) {
    const check = isProtectedSystemPath(p, platform);
    if (check.protected) {
      blocked.push({ path: p, reason: check.reason ?? '受保護的系統路徑' });
    }
    if (isExternalStoragePath(p, drives)) {
      hasExternalPaths = true;
    }
  }

  return {
    allowed: blocked.length === 0,
    blocked,
    hasExternalPaths
  };
}
