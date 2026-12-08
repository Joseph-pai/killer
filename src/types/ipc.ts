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

export type DeleteMode = 'trash' | 'permanent';

export type BatchActionType = 'create_dir' | 'move' | 'trash' | 'permanent_delete';

export interface BatchItemResult {
  path: string;
  targetPath?: string;
  size: number;
  success: boolean;
  error?: string;
  trashUnsupported?: boolean;
}

export interface BatchOpResult {
  action: BatchActionType;
  total: number;
  succeeded: number;
  failed: number;
  results: BatchItemResult[];
}

export interface BatchOpProgress {
  action: BatchActionType;
  completed: number;
  total: number;
  currentPath: string;
}

export interface AuditEntry {
  id: string;
  timestamp: number;
  action: BatchActionType;
  sourcePath: string;
  targetPath?: string;
  size: number;
  success: boolean;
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
  createDirectory: (parentPath: string, folderName: string) => Promise<{ ok: boolean; path?: string; error?: string }>;
  selectDestinationDir: () => Promise<string | null>;
  moveItems: (sourcePaths: string[], destDir: string) => Promise<BatchOpResult>;
  deleteItems: (targetPaths: string[], mode: DeleteMode) => Promise<BatchOpResult>;
  onBatchProgress: (callback: (progress: BatchOpProgress) => void) => () => void;
  listAuditLogs: () => Promise<AuditEntry[]>;
  clearAuditLogs: () => Promise<void>;
}
