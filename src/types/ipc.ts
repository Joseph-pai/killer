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

export type DeleteMode = 'trash' | 'app_trash' | 'permanent';

export type BatchActionType = 'create_dir' | 'move' | 'trash' | 'app_trash' | 'permanent_delete' | 'restore';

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
  restored?: boolean;
}

export type DedupTargetType = 'file' | 'folder';

export type DedupFileCategory = 'all_non_system' | 'documents' | 'images' | 'audio' | 'video' | 'custom';

export type SmartKeepStrategy =
  | 'keep_shortest_path'
  | 'keep_longest_path'
  | 'keep_by_source';

export interface DedupItem {
  path: string;
  name: string;
  size: number;
  mtimeMs: number;
  sourceRoot: string;
}

export interface DedupGroup {
  id: string;
  kind: DedupTargetType;
  name: string;
  unitSize: number;
  mtimeMs: number;
  fileCount?: number;
  items: DedupItem[];
  reclaimableBytes: number;
}

export interface DedupScanOptions {
  sourcePaths: string[];
  includeFiles: boolean;
  includeFolders: boolean;
  mtimeToleranceMs?: number;
  fileCategories?: DedupFileCategory[];
  customExtensions?: string[];
  includeHidden?: boolean;
  crossSourceOnly?: boolean;
  matchParentStructure?: boolean;
}

export interface DedupProgress {
  taskId: string;
  currentPath: string;
  scannedFiles: number;
  scannedFolders: number;
  done: boolean;
  cancelled?: boolean;
}

export interface DedupScanResult {
  groups: DedupGroup[];
  totalScannedFiles: number;
  totalScannedFolders: number;
  totalReclaimableBytes: number;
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
  readDirectory: (dirPath: string, taskId?: string, showHidden?: boolean) => Promise<ReadDirResult>;
  cancelScan: (taskId: string) => Promise<boolean>;
  onScanProgress: (callback: (progress: ScanProgress) => void) => () => void;
  createDirectory: (parentPath: string, folderName: string) => Promise<{ ok: boolean; path?: string; error?: string }>;
  selectDestinationDir: () => Promise<string | null>;
  moveItems: (sourcePaths: string[], destDir: string) => Promise<BatchOpResult>;
  deleteItems: (targetPaths: string[], mode: DeleteMode) => Promise<BatchOpResult>;
  onBatchProgress: (callback: (progress: BatchOpProgress) => void) => () => void;
  listAuditLogs: () => Promise<AuditEntry[]>;
  clearAuditLogs: () => Promise<void>;
  restoreAuditEntry: (entryId: string) => Promise<{ ok: boolean; error?: string }>;
  scanDuplicates: (options: DedupScanOptions, taskId?: string) => Promise<DedupScanResult>;
  cancelDedupScan: (taskId: string) => Promise<boolean>;
  onDedupProgress: (callback: (progress: DedupProgress) => void) => () => void;
}
