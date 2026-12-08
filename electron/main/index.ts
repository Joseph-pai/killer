import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import type { AppInfo } from '../../src/types/ipc';
import { registerDedupIpcHandlers } from './ipc/dedupIpc';
import { registerFileOpsIpcHandlers } from './ipc/fileOpsIpc';
import { registerFsIpcHandlers } from './ipc/fsIpc';
import {
  registerMediaProtocolHandler,
  registerMediaSchemePrivileges
} from './services/mediaProtocol';

registerMediaSchemePrivileges();

let mainWindow: BrowserWindow | null = null;

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 720,
    backgroundColor: '#020617',
    title: 'Killer — 跨平台檔案整理與重複清理工具',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    void mainWindow.loadURL(devServerUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../../../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerBaseIpcHandlers(): void {
  ipcMain.handle('app:getInfo', (): AppInfo => {
    return {
      platform: process.platform,
      appVersion: app.getVersion(),
      electronVersion: process.versions.electron
    };
  });

  ipcMain.handle('app:ping', (): string => {
    return 'pong';
  });
}

app.whenReady().then(() => {
  registerMediaProtocolHandler();
  registerBaseIpcHandlers();
  registerFsIpcHandlers(() => mainWindow);
  registerFileOpsIpcHandlers(() => mainWindow);
  registerDedupIpcHandlers(() => mainWindow);
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
