import type { FileNode, SortField, SortOrder } from '../types/ipc';

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.heic', '.svg', '.tiff']);
const AUDIO_EXTENSIONS = new Set(['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg', '.wma', '.aiff']);
const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.mkv', '.avi', '.webm', '.wmv']);
const ARCHIVE_EXTENSIONS = new Set(['.zip', '.rar', '.7z', '.tar', '.gz', '.bz2']);
const DOC_EXTENSIONS = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.md', '.csv']);

export function getTypeLabel(isDirectory: boolean, extension: string): string {
  if (isDirectory) return '資料夾';
  const ext = extension.toLowerCase();
  if (IMAGE_EXTENSIONS.has(ext)) return `圖片 (${ext.slice(1).toUpperCase()})`;
  if (AUDIO_EXTENSIONS.has(ext)) return `音訊 (${ext.slice(1).toUpperCase()})`;
  if (VIDEO_EXTENSIONS.has(ext)) return `影片 (${ext.slice(1).toUpperCase()})`;
  if (ARCHIVE_EXTENSIONS.has(ext)) return `壓縮檔 (${ext.slice(1).toUpperCase()})`;
  if (DOC_EXTENSIONS.has(ext)) return `文件 (${ext.slice(1).toUpperCase()})`;
  return ext ? `${ext.slice(1).toUpperCase()} 檔案` : '檔案';
}

export function sortFileNodes(
  nodes: FileNode[],
  field: SortField,
  order: SortOrder,
  foldersFirst = true
): FileNode[] {
  const dir = order === 'asc' ? 1 : -1;
  return [...nodes].sort((a, b) => {
    if (foldersFirst && a.isDirectory !== b.isDirectory) {
      return a.isDirectory ? -1 : 1;
    }

    let cmp = 0;
    switch (field) {
      case 'name':
        cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
        break;
      case 'size':
        cmp = a.size - b.size;
        break;
      case 'mtimeMs':
        cmp = a.mtimeMs - b.mtimeMs;
        break;
      case 'type':
        cmp = a.typeLabel.localeCompare(b.typeLabel, undefined, { numeric: true, sensitivity: 'base' });
        break;
    }

    if (cmp === 0) {
      cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    }

    return cmp * dir;
  });
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function formatDateTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '-';
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
