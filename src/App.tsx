import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomBar } from './components/layout/BottomBar';
import { LeftSidebar } from './components/layout/LeftSidebar';
import { MainWorkspace } from './components/layout/MainWorkspace';
import { RightInspector } from './components/layout/RightInspector';
import { TopBar } from './components/layout/TopBar';
import type {
  AppMode,
  DriveInfo,
  FileNode,
  SortField,
  SortOrder,
  ThumbnailSize
} from './types/ipc';
import { sortFileNodes } from './utils/sortAndFormat';

function getParentPath(targetPath: string): string | null {
  if (!targetPath || targetPath === '/') return null;
  if (/^[A-Za-z]:\\?$/.test(targetPath)) return null;
  const sep = targetPath.includes('\\') ? '\\' : '/';
  const normalized = targetPath.endsWith(sep) ? targetPath.slice(0, -1) : targetPath;
  const idx = normalized.lastIndexOf(sep);
  if (idx < 0) return null;
  if (idx === 0) return '/';
  const parent = normalized.slice(0, idx);
  if (/^[A-Za-z]:$/.test(parent)) return `${parent}\\`;
  return parent;
}

export function App() {
  const [mode, setMode] = useState<AppMode>('browser');
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [selectedDriveId, setSelectedDriveId] = useState<string>('');
  const [currentPath, setCurrentPath] = useState<string>('');
  const [rawEntries, setRawEntries] = useState<FileNode[]>([]);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [thumbnailSize, setThumbnailSize] = useState<ThumbnailSize>('md');
  const [loadingDir, setLoadingDir] = useState<boolean>(false);
  const [dirError, setDirError] = useState<string | null>(null);
  const [scanLabel, setScanLabel] = useState<string>('待命中');
  const activeTaskIdRef = useRef<string | null>(null);

  const loadDirectory = useCallback(async (dirPath: string) => {
    if (!dirPath || !window.electronAPI?.readDirectory) return;

    if (activeTaskIdRef.current && window.electronAPI.cancelScan) {
      await window.electronAPI.cancelScan(activeTaskIdRef.current).catch(() => undefined);
    }

    const taskId = `scan-${Date.now()}`;
    activeTaskIdRef.current = taskId;
    setCurrentPath(dirPath);
    setSelectedPaths(new Set());
    setLoadingDir(true);
    setDirError(null);
    setScanLabel('掃描中...');

    try {
      const res = await window.electronAPI.readDirectory(dirPath, taskId);
      if (activeTaskIdRef.current !== taskId) return;

      if (res.error) {
        setDirError(res.error);
        setRawEntries([]);
        setScanLabel('掃描失敗');
      } else if (res.cancelled) {
        setRawEntries(res.entries);
        setScanLabel(`已取消（已載入 ${res.entries.length} 項）`);
      } else {
        setRawEntries(res.entries);
        setScanLabel(`完成（${res.totalCount} 項）`);
      }
    } catch (err) {
      if (activeTaskIdRef.current !== taskId) return;
      setDirError(err instanceof Error ? err.message : '無法讀取目錄');
      setRawEntries([]);
      setScanLabel('掃描失敗');
    } finally {
      if (activeTaskIdRef.current === taskId) {
        setLoadingDir(false);
        activeTaskIdRef.current = null;
      }
    }
  }, []);

  const refreshDrives = useCallback(async () => {
    if (!window.electronAPI?.listDrives) return;
    try {
      const list = await window.electronAPI.listDrives();
      setDrives(list);
      if (list.length > 0 && !currentPath) {
        setSelectedDriveId(list[0].id);
        void loadDirectory(list[0].mountPath);
      }
    } catch {
      // Ignore if outside Electron
    }
  }, [currentPath, loadDirectory]);

  useEffect(() => {
    void refreshDrives();
  }, [refreshDrives]);

  useEffect(() => {
    if (!window.electronAPI?.onScanProgress) return;
    return window.electronAPI.onScanProgress((progress) => {
      if (activeTaskIdRef.current === progress.taskId && !progress.done) {
        setScanLabel(`掃描中 (${progress.scannedCount} 項)...`);
      }
    });
  }, []);

  const handleSelectDrive = (driveId: string) => {
    setSelectedDriveId(driveId);
    const drive = drives.find((d) => d.id === driveId);
    if (drive) {
      void loadDirectory(drive.mountPath);
    }
  };

  const handleCancelScan = () => {
    if (activeTaskIdRef.current && window.electronAPI?.cancelScan) {
      void window.electronAPI.cancelScan(activeTaskIdRef.current);
    }
  };

  const sortedEntries = useMemo(() => {
    return sortFileNodes(rawEntries, sortField, sortOrder, true);
  }, [rawEntries, sortField, sortOrder]);

  const selectedEntries = useMemo(() => {
    return sortedEntries.filter((e) => selectedPaths.has(e.path));
  }, [sortedEntries, selectedPaths]);

  const selectedBytes = useMemo(() => {
    return selectedEntries.reduce((sum, e) => sum + (e.isDirectory ? 0 : e.size), 0);
  }, [selectedEntries]);

  const handleSelectEntry = (entry: FileNode, _event: React.MouseEvent) => {
    setSelectedPaths(new Set([entry.path]));
  };

  const parentPath = getParentPath(currentPath);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <TopBar
        drives={drives}
        selectedDriveId={selectedDriveId}
        onSelectDrive={handleSelectDrive}
        onRefreshDrives={() => void refreshDrives()}
        mode={mode}
        onChangeMode={setMode}
        sortField={sortField}
        sortOrder={sortOrder}
        onChangeSortField={setSortField}
        onToggleSortOrder={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
        thumbnailSize={thumbnailSize}
        onChangeThumbnailSize={setThumbnailSize}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <LeftSidebar
          mode={mode}
          drives={drives}
          currentPath={currentPath}
          onSelectPath={(p) => void loadDirectory(p)}
          sortField={sortField}
          sortOrder={sortOrder}
        />
        <MainWorkspace
          mode={mode}
          currentPath={currentPath}
          entries={sortedEntries}
          selectedPaths={selectedPaths}
          onSelectEntry={handleSelectEntry}
          onOpenFolder={(p) => void loadDirectory(p)}
          onNavigateUp={() => {
            if (parentPath) void loadDirectory(parentPath);
          }}
          canNavigateUp={Boolean(parentPath)}
          loading={loadingDir}
          error={dirError}
        />
        <RightInspector mode={mode} selectedEntries={selectedEntries} />
      </div>

      <BottomBar
        selectedCount={selectedEntries.length}
        estimatedReclaimBytes={selectedBytes}
        scanProgressLabel={scanLabel}
        isScanning={loadingDir}
        onCancelScan={handleCancelScan}
      />
    </div>
  );
}

export default App;
