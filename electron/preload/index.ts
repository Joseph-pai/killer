import { contextBridge, ipcRenderer } from 'electron';
import type {
  BatchOpProgress,
  DedupProgress,
  DedupScanOptions,
  DeleteMode,
  ElectronAPI,
  ScanProgress
} from '../../src/types/ipc';

const electronAPI: ElectronAPI = {
  getAppInfo: () => ipcRenderer.invoke('app:getInfo'),
  ping: () => ipcRenderer.invoke('app:ping'),
  listDrives: () => ipcRenderer.invoke('drives:list'),
  readDirectory: (dirPath: string, taskId?: string, showHidden?: boolean) =>
    ipcRenderer.invoke('fs:readDir', dirPath, taskId, showHidden),
  cancelScan: (taskId: string) => ipcRenderer.invoke('fs:cancelScan', taskId),
  onScanProgress: (callback: (progress: ScanProgress) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: ScanProgress) => {
      callback(progress);
    };
    ipcRenderer.on('scan:progress', listener);
    return () => {
      ipcRenderer.removeListener('scan:progress', listener);
    };
  },
  createDirectory: (parentPath: string, folderName: string) =>
    ipcRenderer.invoke('fs:createDir', parentPath, folderName),
  selectDestinationDir: () => ipcRenderer.invoke('fs:selectDestinationDir'),
  moveItems: (sourcePaths: string[], destDir: string) =>
    ipcRenderer.invoke('fs:moveItems', sourcePaths, destDir),
  deleteItems: (targetPaths: string[], mode: DeleteMode) =>
    ipcRenderer.invoke('fs:deleteItems', targetPaths, mode),
  onBatchProgress: (callback: (progress: BatchOpProgress) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: BatchOpProgress) => {
      callback(progress);
    };
    ipcRenderer.on('op:progress', listener);
    return () => {
      ipcRenderer.removeListener('op:progress', listener);
    };
  },
  listAuditLogs: () => ipcRenderer.invoke('audit:list'),
  clearAuditLogs: () => ipcRenderer.invoke('audit:clear'),
  restoreAuditEntry: (entryId: string) => ipcRenderer.invoke('audit:restore', entryId),
  scanDuplicates: (options: DedupScanOptions, taskId?: string) =>
    ipcRenderer.invoke('dedup:scan', options, taskId),
  cancelDedupScan: (taskId: string) => ipcRenderer.invoke('dedup:cancel', taskId),
  onDedupProgress: (callback: (progress: DedupProgress) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: DedupProgress) => {
      callback(progress);
    };
    ipcRenderer.on('dedup:progress', listener);
    return () => {
      ipcRenderer.removeListener('dedup:progress', listener);
    };
  }
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
