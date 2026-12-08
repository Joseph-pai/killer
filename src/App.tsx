import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomBar } from './components/layout/BottomBar';
import { LeftSidebar } from './components/layout/LeftSidebar';
import { MainWorkspace } from './components/layout/MainWorkspace';
import { RightInspector } from './components/layout/RightInspector';
import { TopBar } from './components/layout/TopBar';
import { BatchResultModal } from './components/modals/BatchResultModal';
import { ConfirmActionModal } from './components/modals/ConfirmActionModal';
import { NewFolderModal } from './components/modals/NewFolderModal';
import { useMultiSelect } from './hooks/useMultiSelect';
import type {
  AppMode,
  AuditEntry,
  BatchOpProgress,
  BatchOpResult,
  DeleteMode,
  DriveInfo,
  FileNode,
  SortField,
  SortOrder,
  ThumbnailSize
} from './types/ipc';
import { validateOperationTargets } from './utils/pathGuard';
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
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [thumbnailSize, setThumbnailSize] = useState<ThumbnailSize>('md');
  const [loadingDir, setLoadingDir] = useState<boolean>(false);
  const [dirError, setDirError] = useState<string | null>(null);
  const [scanLabel, setScanLabel] = useState<string>('待命中');
  const activeTaskIdRef = useRef<string | null>(null);

  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    actionType: 'move' | 'delete';
    deleteMode?: DeleteMode;
    targetPaths: string[];
    totalBytes: number;
    destDir?: string;
  } | null>(null);
  const [batchModal, setBatchModal] = useState<{
    running: boolean;
    progress: BatchOpProgress | null;
    result: BatchOpResult | null;
  } | null>(null);

  const sortedEntries = useMemo(() => {
    return sortFileNodes(rawEntries, sortField, sortOrder, true);
  }, [rawEntries, sortField, sortOrder]);

  const orderedIds = useMemo(() => sortedEntries.map((e) => e.path), [sortedEntries]);
  const { selectedIds, handleSelect, clearSelection, selectAll } = useMultiSelect(orderedIds);

  const loadDirectory = useCallback(
    async (dirPath: string) => {
      if (!dirPath || !window.electronAPI?.readDirectory) return;

      if (activeTaskIdRef.current && window.electronAPI.cancelScan) {
        await window.electronAPI.cancelScan(activeTaskIdRef.current).catch(() => undefined);
      }

      const taskId = `scan-${Date.now()}`;
      activeTaskIdRef.current = taskId;
      setCurrentPath(dirPath);
      clearSelection();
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
    },
    [clearSelection]
  );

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
      // Ignore outside Electron
    }
  }, [currentPath, loadDirectory]);

  const refreshAuditLogs = useCallback(async () => {
    if (!window.electronAPI?.listAuditLogs) return;
    const logs = await window.electronAPI.listAuditLogs();
    setAuditLogs(logs);
  }, []);

  useEffect(() => {
    void refreshDrives();
    void refreshAuditLogs();
  }, [refreshDrives, refreshAuditLogs]);

  useEffect(() => {
    if (!window.electronAPI?.onScanProgress) return;
    return window.electronAPI.onScanProgress((progress) => {
      if (activeTaskIdRef.current === progress.taskId && !progress.done) {
        setScanLabel(`掃描中 (${progress.scannedCount} 項)...`);
      }
    });
  }, []);

  useEffect(() => {
    if (!window.electronAPI?.onBatchProgress) return;
    return window.electronAPI.onBatchProgress((progress) => {
      setBatchModal((prev) => (prev ? { ...prev, progress } : prev));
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

  const selectedEntries = useMemo(() => {
    return sortedEntries.filter((e) => selectedIds.has(e.path));
  }, [sortedEntries, selectedIds]);

  const selectedBytes = useMemo(() => {
    return selectedEntries.reduce((sum, e) => sum + (e.isDirectory ? 0 : e.size), 0);
  }, [selectedEntries]);

  const handleSelectEntry = (entry: FileNode, event: React.MouseEvent) => {
    handleSelect(entry.path, {
      shiftKey: event.shiftKey,
      metaKey: event.metaKey,
      ctrlKey: event.ctrlKey
    });
  };

  const handleRequestMove = async () => {
    if (selectedEntries.length === 0 || !window.electronAPI?.selectDestinationDir) return;
    const destDir = await window.electronAPI.selectDestinationDir();
    if (!destDir) return;
    setPendingAction({
      actionType: 'move',
      targetPaths: selectedEntries.map((e) => e.path),
      totalBytes: selectedBytes,
      destDir
    });
  };

  const handleRequestDelete = () => {
    if (selectedEntries.length === 0) return;
    setPendingAction({
      actionType: 'delete',
      deleteMode: 'trash',
      targetPaths: selectedEntries.map((e) => e.path),
      totalBytes: selectedBytes
    });
  };

  const executePendingAction = async () => {
    if (!pendingAction || !window.electronAPI) return;
    const actionSnapshot = pendingAction;
    setPendingAction(null);
    setBatchModal({
      running: true,
      progress: {
        action: actionSnapshot.actionType === 'move' ? 'move' : actionSnapshot.deleteMode === 'permanent' ? 'permanent_delete' : 'trash',
        completed: 0,
        total: actionSnapshot.targetPaths.length,
        currentPath: actionSnapshot.targetPaths[0] ?? ''
      },
      result: null
    });

    try {
      const result =
        actionSnapshot.actionType === 'move' && actionSnapshot.destDir
          ? await window.electronAPI.moveItems(actionSnapshot.targetPaths, actionSnapshot.destDir)
          : await window.electronAPI.deleteItems(
              actionSnapshot.targetPaths,
              actionSnapshot.deleteMode ?? 'trash'
            );

      setBatchModal({ running: false, progress: null, result });
      await refreshAuditLogs();
      if (currentPath) {
        await loadDirectory(currentPath);
      }
    } catch (err) {
      setBatchModal({
        running: false,
        progress: null,
        result: {
          action: actionSnapshot.actionType === 'move' ? 'move' : 'trash',
          total: actionSnapshot.targetPaths.length,
          succeeded: 0,
          failed: actionSnapshot.targetPaths.length,
          results: actionSnapshot.targetPaths.map((p) => ({
            path: p,
            size: 0,
            success: false,
            error: err instanceof Error ? err.message : '作業失敗'
          }))
        }
      });
    }
  };

  const pendingValidation = useMemo(() => {
    if (!pendingAction) return { allowed: true, blocked: [], hasExternalPaths: false };
    return validateOperationTargets(pendingAction.targetPaths, drives);
  }, [pendingAction, drives]);

  const parentPath = getParentPath(currentPath);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <TopBar
        drives={drives}
        selectedDriveId={selectedDriveId}
        onSelectDrive={handleSelectDrive}
        onRefreshDrives={() => void refreshDrives()}
        mode={mode}
        onChangeMode={(nextMode) => {
          setMode(nextMode);
          if (nextMode === 'audit') void refreshAuditLogs();
        }}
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
          selectedPaths={selectedIds}
          onSelectEntry={handleSelectEntry}
          onSelectAll={selectAll}
          onOpenFolder={(p) => void loadDirectory(p)}
          onNavigateUp={() => {
            if (parentPath) void loadDirectory(parentPath);
          }}
          canNavigateUp={Boolean(parentPath)}
          onRequestNewFolder={() => setShowNewFolderModal(true)}
          onRequestMove={() => void handleRequestMove()}
          onRequestDelete={handleRequestDelete}
          loading={loadingDir}
          error={dirError}
          auditLogs={auditLogs}
          onRefreshAuditLogs={() => void refreshAuditLogs()}
          onClearAuditLogs={() => {
            void window.electronAPI?.clearAuditLogs().then(() => setAuditLogs([]));
          }}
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

      {showNewFolderModal && currentPath && (
        <NewFolderModal
          parentPath={currentPath}
          onClose={() => setShowNewFolderModal(false)}
          onConfirm={async (folderName) => {
            const res = await window.electronAPI.createDirectory(currentPath, folderName);
            if (!res.ok) {
              throw new Error(res.error ?? '建立資料夾失敗');
            }
            await refreshAuditLogs();
            await loadDirectory(currentPath);
          }}
        />
      )}

      {pendingAction && (
        <ConfirmActionModal
          actionType={pendingAction.actionType}
          deleteMode={pendingAction.deleteMode}
          targetPaths={pendingAction.targetPaths}
          totalBytes={pendingAction.totalBytes}
          destDir={pendingAction.destDir}
          hasExternalPaths={pendingValidation.hasExternalPaths}
          blockedPaths={pendingValidation.blocked}
          onConfirm={() => void executePendingAction()}
          onClose={() => setPendingAction(null)}
        />
      )}

      {batchModal && (
        <BatchResultModal
          running={batchModal.running}
          progress={batchModal.progress}
          result={batchModal.result}
          onRetryPermanentDelete={(paths) => {
            setBatchModal(null);
            setPendingAction({
              actionType: 'delete',
              deleteMode: 'permanent',
              targetPaths: paths,
              totalBytes: 0
            });
          }}
          onClose={() => setBatchModal(null)}
        />
      )}
    </div>
  );
}

export default App;
