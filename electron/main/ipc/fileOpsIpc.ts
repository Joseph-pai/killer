import { app, dialog, ipcMain, shell, type BrowserWindow } from 'electron';
import path from 'path';
import type { BatchActionType, DeleteMode } from '../../../src/types/ipc';
import { AuditLogger } from '../services/auditLogger';
import { createDirectory, deleteItems, moveItems, restoreAuditEntry } from '../services/fileOps';

export function registerFileOpsIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  const userDataDir = app.getPath('userData');
  const auditLogger = new AuditLogger(path.join(userDataDir, 'audit-log.json'));
  const safeTrashDir = path.join(userDataDir, 'safe-trash');

  const emitProgress = (progress: {
    action: BatchActionType;
    completed: number;
    total: number;
    currentPath: string;
  }) => {
    const win = getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send('op:progress', progress);
    }
  };

  ipcMain.handle('fs:createDir', async (_event, parentPath: string, folderName: string) => {
    return createDirectory(parentPath, folderName, auditLogger);
  });

  ipcMain.handle('fs:selectDestinationDir', async () => {
    const win = getMainWindow();
    const result = await dialog.showOpenDialog(win ?? undefined!, {
      title: '選擇目標資料夾',
      properties: ['openDirectory', 'createDirectory']
    });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle('fs:moveItems', async (_event, sourcePaths: string[], destDir: string) => {
    return moveItems(sourcePaths, destDir, {
      auditLogger,
      onProgress: emitProgress
    });
  });

  ipcMain.handle('fs:deleteItems', async (_event, targetPaths: string[], mode: DeleteMode) => {
    return deleteItems(targetPaths, mode, {
      trashFn: (target) => shell.trashItem(target),
      safeTrashDir,
      auditLogger,
      onProgress: emitProgress
    });
  });

  ipcMain.handle('audit:list', async () => {
    return auditLogger.readLogs();
  });

  ipcMain.handle('audit:clear', async () => {
    await auditLogger.clearLogs();
  });

  ipcMain.handle('audit:restore', async (_event, entryId: string) => {
    return restoreAuditEntry(entryId, auditLogger);
  });
}
