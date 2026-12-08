import { ipcMain, type BrowserWindow } from 'electron';
import type { DedupScanOptions } from '../../../src/types/ipc';
import { cancelDedupScan, runDuplicateScan } from '../services/dedupEngine';

export function registerDedupIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  ipcMain.handle('dedup:scan', async (_event, options: DedupScanOptions, taskId?: string) => {
    const resolvedTaskId = taskId || `dedup-${Date.now()}`;
    return runDuplicateScan(options, resolvedTaskId, (progress) => {
      const win = getMainWindow();
      if (win && !win.isDestroyed()) {
        win.webContents.send('dedup:progress', progress);
      }
    });
  });

  ipcMain.handle('dedup:cancel', (_event, taskId: string) => {
    return cancelDedupScan(taskId);
  });
}
