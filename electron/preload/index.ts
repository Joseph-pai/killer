import { contextBridge, ipcRenderer } from 'electron';
import type { ElectronAPI } from '../../src/types/ipc';

const electronAPI: ElectronAPI = {
  getAppInfo: () => ipcRenderer.invoke('app:getInfo'),
  ping: () => ipcRenderer.invoke('app:ping')
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
