import { ipcMain, type BrowserWindow } from 'electron';
import { listDrives } from '../services/driveDetector';
import { cancelScan, readDirectory } from '../services/scanner';

export function registerFsIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  ipcMain.handle('drives:list', async () => {
    return listDrives();
  });

  ipcMain.handle('fs:readDir', async (_event, dirPath: string, taskId?: string, showHidden = false) => {
    const resolvedTaskId = taskId || `scan-${Date.now()}`;
    return readDirectory(
      dirPath,
      resolvedTaskId,
      (progress) => {
        const win = getMainWindow();
        if (win && !win.isDestroyed()) {
          win.webContents.send('scan:progress', progress);
        }
      },
      showHidden
    );
  });

  ipcMain.handle('fs:cancelScan', (_event, taskId: string) => {
    return cancelScan(taskId);
  });
}
