export type AppMode = 'browser' | 'dedup' | 'audit';

export type SortField = 'name' | 'size' | 'mtimeMs' | 'type';

export type SortOrder = 'asc' | 'desc';

export type ThumbnailSize = 'sm' | 'md' | 'lg' | 'xl';

export type DriveType = 'local' | 'external' | 'network' | 'unknown';

export interface DriveInfo {
  id: string;
  name: string;
  mountPath: string;
  type: DriveType;
  totalBytes?: number;
  freeBytes?: number;
}

export interface FileNode {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  mtimeMs: number;
  birthtimeMs: number;
  extension: string;
  typeLabel: string;
}

export interface ScanProgress {
  taskId: string;
  currentPath: string;
  scannedCount: number;
  done: boolean;
  cancelled?: boolean;
  error?: string;
}

export interface ReadDirResult {
  path: string;
  entries: FileNode[];
  totalCount: number;
  cancelled?: boolean;
  error?: string;
}

export interface AppInfo {
  platform: NodeJS.Platform;
  appVersion: string;
  electronVersion: string;
}

export interface ElectronAPI {
  getAppInfo: () => Promise<AppInfo>;
  ping: () => Promise<string>;
  listDrives: () => Promise<DriveInfo[]>;
  readDirectory: (dirPath: string, taskId?: string) => Promise<ReadDirResult>;
  cancelScan: (taskId: string) => Promise<boolean>;
  onScanProgress: (callback: (progress: ScanProgress) => void) => () => void;
}
