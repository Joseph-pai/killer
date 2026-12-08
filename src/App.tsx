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
  DedupFileCategory,
  DedupGroup,
  DedupProgress,
  DeleteMode,
  DriveInfo,
  FileNode,
  SmartKeepStrategy,
  SortField,
  SortOrder,
  ThumbnailSize
} from './types/ipc';
import {
  applySmartKeepStrategy,
  calculateCheckedBytes,
  findFullyCheckedGroups,
  invertCheckedPaths
} from './utils/dedupHelpers';
import { getNextTrackIndex, isAudioExtension } from './utils/mediaUtils';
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

function readSavedWidth(key: string, fallback: number, min: number, max: number): number {
  try {
    const raw = localStorage.getItem(key);
    const num = raw ? Number(raw) : fallback;
    if (Number.isFinite(num) && num >= min && num <= max) return num;
  } catch {
    // Ignore storage errors
  }
  return fallback;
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
  const [showHidden, setShowHidden] = useState<boolean>(false);
  const [loadingDir, setLoadingDir] = useState<boolean>(false);
  const [dirError, setDirError] = useState<string | null>(null);
  const [scanLabel, setScanLabel] = useState<string>('待命中');
  const activeTaskIdRef = useRef<string | null>(null);

  // Resizable 3-column widths
  const [leftWidth, setLeftWidth] = useState<number>(() =>
    readSavedWidth('killer:leftWidth', 300, 220, 520)
  );
  const [rightWidth, setRightWidth] = useState<number>(() =>
    readSavedWidth('killer:rightWidth', 330, 240, 560)
  );
  const draggingSideRef = useRef<'left' | 'right' | null>(null);

  // Task 3: Audit & Modals
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    actionType: 'move' | 'delete';
    deleteMode?: DeleteMode;
    targetPaths: string[];
    totalBytes: number;
    destDir?: string;
    fullWipeoutGroupCount?: number;
  } | null>(null);
  const [batchModal, setBatchModal] = useState<{
    running: boolean;
    progress: BatchOpProgress | null;
    result: BatchOpResult | null;
  } | null>(null);

  // Task 4: Dedup State
  const [dedupSources, setDedupSources] = useState<string[]>([]);
  const [dedupIncludeFiles, setDedupIncludeFiles] = useState(true);
  const [dedupIncludeFolders, setDedupIncludeFolders] = useState(true);
  const [dedupCrossSourceOnly, setDedupCrossSourceOnly] = useState(true);
  const [dedupMatchParentStructure, setDedupMatchParentStructure] = useState(false);
  const [dedupFileCategories, setDedupFileCategories] = useState<DedupFileCategory[]>([
    'documents',
    'images',
    'audio',
    'video'
  ]);
  const [dedupCustomExtensionsText, setDedupCustomExtensionsText] = useState<string>('');
  const [dedupScanning, setDedupScanning] = useState(false);
  const [dedupProgress, setDedupProgress] = useState<DedupProgress | null>(null);
  const [dedupGroups, setDedupGroups] = useState<DedupGroup[]>([]);
  const [dedupTotalReclaimBytes, setDedupTotalReclaimBytes] = useState(0);
  const [dedupCheckedPaths, setDedupCheckedPaths] = useState<Set<string>>(new Set());
  const [activeSmartKeepLabel, setActiveSmartKeepLabel] = useState<string | null>(null);
  const activeDedupTaskRef = useRef<string | null>(null);

  // Task 5: Audio Playlist State
  const [audioPlaylist, setAudioPlaylist] = useState<FileNode[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(-1);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (draggingSideRef.current === 'left') {
        const next = Math.min(Math.max(e.clientX, 220), 520);
        setLeftWidth(next);
        try {
          localStorage.setItem('killer:leftWidth', String(next));
        } catch {
          // ignore
        }
      } else if (draggingSideRef.current === 'right') {
        const next = Math.min(Math.max(window.innerWidth - e.clientX, 240), 560);
        setRightWidth(next);
        try {
          localStorage.setItem('killer:rightWidth', String(next));
        } catch {
          // ignore
        }
      }
    };

    const handleMouseUp = () => {
      draggingSideRef.current = null;
      document.body.style.cursor = '';
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const sortedEntries = useMemo(() => {
    return sortFileNodes(rawEntries, sortField, sortOrder, true);
  }, [rawEntries, sortField, sortOrder]);

  const orderedIds = useMemo(() => sortedEntries.map((e) => e.path), [sortedEntries]);
  const { selectedIds, handleSelect, clearSelection, selectAll } = useMultiSelect(orderedIds);

  const loadDirectory = useCallback(
    async (dirPath: string, hiddenOverride?: boolean) => {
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
        const res = await window.electronAPI.readDirectory(
          dirPath,
          taskId,
          hiddenOverride ?? showHidden
        );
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
    [clearSelection, showHidden]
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

  useEffect(() => {
    if (!window.electronAPI?.onDedupProgress) return;
    return window.electronAPI.onDedupProgress((progress) => {
      if (activeDedupTaskRef.current === progress.taskId) {
        setDedupProgress(progress);
        if (!progress.done) {
          setScanLabel(`比對中 (${progress.scannedFiles} 檔 / ${progress.scannedFolders} 夾)...`);
        }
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

  const handleToggleShowHidden = () => {
    const next = !showHidden;
    setShowHidden(next);
    if (currentPath) {
      void loadDirectory(currentPath, next);
    }
  };

  const handleCancelScan = () => {
    if (dedupScanning && activeDedupTaskRef.current && window.electronAPI?.cancelDedupScan) {
      void window.electronAPI.cancelDedupScan(activeDedupTaskRef.current);
      return;
    }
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

  const handleToggleDedupFileCategory = (cat: DedupFileCategory) => {
    setDedupFileCategories((prev) => {
      if (cat === 'all_non_system') {
        return prev.includes('all_non_system') ? ['documents'] : ['all_non_system'];
      }
      const withoutAll = prev.filter((c) => c !== 'all_non_system');
      if (withoutAll.includes(cat)) {
        const next = withoutAll.filter((c) => c !== cat);
        return next.length > 0 ? next : ['documents'];
      }
      return [...withoutAll, cat];
    });
  };

  // Dedup handlers
  const handlePickDedupFolder = async () => {
    if (!window.electronAPI?.selectDestinationDir) return;
    const picked = await window.electronAPI.selectDestinationDir();
    if (picked) {
      setDedupSources((prev) => (prev.includes(picked) ? prev : [...prev, picked]));
    }
  };

  const handleStartDedupScan = useCallback(async () => {
    if (dedupSources.length === 0 || !window.electronAPI?.scanDuplicates) return;
    const taskId = `dedup-${Date.now()}`;
    activeDedupTaskRef.current = taskId;
    setDedupScanning(true);
    setDedupProgress(null);
    setDedupGroups([]);
    setDedupCheckedPaths(new Set());
    setActiveSmartKeepLabel(null);
    setDedupTotalReclaimBytes(0);
    setScanLabel('比對掃描中...');

    const customExtensions = dedupCustomExtensionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await window.electronAPI.scanDuplicates(
        {
          sourcePaths: dedupSources,
          includeFiles: dedupIncludeFiles,
          includeFolders: dedupIncludeFolders,
          mtimeToleranceMs: 2000,
          fileCategories: dedupFileCategories,
          customExtensions,
          includeHidden: showHidden,
          crossSourceOnly: dedupCrossSourceOnly,
          matchParentStructure: dedupMatchParentStructure
        },
        taskId
      );
      if (activeDedupTaskRef.current !== taskId) return;
      setDedupGroups(res.groups);
      setDedupTotalReclaimBytes(res.totalReclaimableBytes);
      setScanLabel(
        res.cancelled ? '比對已取消' : `比對完成（發現 ${res.groups.length} 組重複）`
      );
    } finally {
      if (activeDedupTaskRef.current === taskId) {
        setDedupScanning(false);
        activeDedupTaskRef.current = null;
      }
    }
  }, [
    dedupSources,
    dedupIncludeFiles,
    dedupIncludeFolders,
    dedupCrossSourceOnly,
    dedupMatchParentStructure,
    dedupFileCategories,
    dedupCustomExtensionsText,
    showHidden
  ]);

  const dedupCheckedBytes = useMemo(
    () => calculateCheckedBytes(dedupGroups, dedupCheckedPaths),
    [dedupGroups, dedupCheckedPaths]
  );

  const fullyCheckedGroupIds = useMemo(() => {
    const list = findFullyCheckedGroups(dedupGroups, dedupCheckedPaths);
    return new Set(list.map((g) => g.id));
  }, [dedupGroups, dedupCheckedPaths]);

  const handleToggleDedupItem = (itemPath: string) => {
    setActiveSmartKeepLabel(null);
    setDedupCheckedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(itemPath)) next.delete(itemPath);
      else next.add(itemPath);
      return next;
    });
  };

  const handleApplySmartKeep = (strategy: SmartKeepStrategy, preferredSource?: string) => {
    const label = preferredSource ? `keep_source:${preferredSource}` : strategy;
    setActiveSmartKeepLabel(label);
    setDedupCheckedPaths(applySmartKeepStrategy(dedupGroups, strategy, preferredSource));
  };

  const handleInvertDedupChecks = () => {
    setActiveSmartKeepLabel(null);
    setDedupCheckedPaths((prev) => invertCheckedPaths(dedupGroups, prev));
  };

  const handlePlayAudio = (entry: FileNode) => {
    const tracksInDir = sortedEntries.filter((e) => !e.isDirectory && isAudioExtension(e.extension));
    const list = tracksInDir.length > 0 ? tracksInDir : [entry];
    const idx = list.findIndex((t) => t.path === entry.path);
    setAudioPlaylist(list);
    setCurrentTrackIndex(idx >= 0 ? idx : 0);
  };

  const handleStepTrack = (direction: 'prev' | 'next') => {
    const nextIdx = getNextTrackIndex(currentTrackIndex, audioPlaylist.length, direction);
    if (nextIdx >= 0) {
      setCurrentTrackIndex(nextIdx);
    }
  };

  const currentTrack = currentTrackIndex >= 0 ? (audioPlaylist[currentTrackIndex] ?? null) : null;

  const handleRequestMove = async (overridePaths?: string[], overrideBytes?: number) => {
    const paths = overridePaths ?? selectedEntries.map((e) => e.path);
    if (paths.length === 0 || !window.electronAPI?.selectDestinationDir) return;
    const destDir = await window.electronAPI.selectDestinationDir();
    if (!destDir) return;
    setPendingAction({
      actionType: 'move',
      targetPaths: paths,
      totalBytes: overrideBytes ?? selectedBytes,
      destDir
    });
  };

  const handleRequestDelete = (
    overridePaths?: string[],
    overrideBytes?: number,
    fullWipeoutGroupCount = 0,
    deleteMode: DeleteMode = 'trash'
  ) => {
    const paths = overridePaths ?? selectedEntries.map((e) => e.path);
    if (paths.length === 0) return;
    setPendingAction({
      actionType: 'delete',
      deleteMode,
      targetPaths: paths,
      totalBytes: overrideBytes ?? selectedBytes,
      fullWipeoutGroupCount
    });
  };

  const executePendingAction = async () => {
    if (!pendingAction || !window.electronAPI) return;
    const actionSnapshot = pendingAction;
    setPendingAction(null);
    setBatchModal({
      running: true,
      progress: {
        action:
          actionSnapshot.actionType === 'move'
            ? 'move'
            : actionSnapshot.deleteMode === 'app_trash'
              ? 'app_trash'
              : actionSnapshot.deleteMode === 'permanent'
                ? 'permanent_delete'
                : 'trash',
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
      if (mode === 'browser' && currentPath) {
        await loadDirectory(currentPath);
      } else if (mode === 'dedup' && result.succeeded > 0) {
        const removedSet = new Set(result.results.filter((r) => r.success).map((r) => r.path));
        setDedupGroups((prev) =>
          prev
            .map((g) => ({
              ...g,
              items: g.items.filter((it) => !removedSet.has(it.path))
            }))
            .filter((g) => g.items.length >= 2)
        );
        setDedupCheckedPaths((prev) => {
          const next = new Set(prev);
          for (const p of removedSet) next.delete(p);
          return next;
        });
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

  const handleRestoreAuditEntry = async (entryId: string) => {
    if (!window.electronAPI?.restoreAuditEntry) return;
    const res = await window.electronAPI.restoreAuditEntry(entryId);
    if (!res.ok) {
      window.alert(`無法還原：${res.error ?? '未知錯誤'}`);
      return;
    }
    await refreshAuditLogs();
    if (currentPath) {
      await loadDirectory(currentPath);
    }
  };

  const pendingValidation = useMemo(() => {
    if (!pendingAction) return { allowed: true, blocked: [], hasExternalPaths: false };
    return validateOperationTargets(pendingAction.targetPaths, drives);
  }, [pendingAction, drives]);

  const parentPath = getParentPath(currentPath);
  const bottomCount = mode === 'dedup' ? dedupCheckedPaths.size : selectedEntries.length;
  const bottomBytes = mode === 'dedup' ? dedupCheckedBytes : selectedBytes;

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
        showHidden={showHidden}
        onToggleShowHidden={handleToggleShowHidden}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <LeftSidebar
          width={leftWidth}
          mode={mode}
          drives={drives}
          currentPath={currentPath}
          onSelectPath={(p) => void loadDirectory(p)}
          sortField={sortField}
          sortOrder={sortOrder}
          showHidden={showHidden}
          dedupSources={dedupSources}
          onAddDedupSource={(p) => setDedupSources((prev) => (prev.includes(p) ? prev : [...prev, p]))}
          onRemoveDedupSource={(p) => setDedupSources((prev) => prev.filter((item) => item !== p))}
          onPickDedupFolder={() => void handlePickDedupFolder()}
          dedupIncludeFiles={dedupIncludeFiles}
          dedupIncludeFolders={dedupIncludeFolders}
          onToggleDedupIncludeFiles={() => setDedupIncludeFiles((v) => !v)}
          onToggleDedupIncludeFolders={() => setDedupIncludeFolders((v) => !v)}
          dedupCrossSourceOnly={dedupCrossSourceOnly}
          dedupMatchParentStructure={dedupMatchParentStructure}
          onToggleDedupCrossSourceOnly={() => setDedupCrossSourceOnly((v) => !v)}
          onToggleDedupMatchParentStructure={() => setDedupMatchParentStructure((v) => !v)}
          dedupFileCategories={dedupFileCategories}
          onToggleDedupFileCategory={handleToggleDedupFileCategory}
          dedupCustomExtensionsText={dedupCustomExtensionsText}
          onChangeDedupCustomExtensionsText={setDedupCustomExtensionsText}
          dedupScanning={dedupScanning}
          onStartDedupScan={() => void handleStartDedupScan()}
          onCancelDedupScan={handleCancelScan}
        />

        {/* Left column resizer */}
        <div
          role="separator"
          aria-orientation="vertical"
          onMouseDown={() => {
            draggingSideRef.current = 'left';
            document.body.style.cursor = 'col-resize';
          }}
          className="w-1.5 shrink-0 cursor-col-resize bg-slate-900 transition hover:bg-sky-500/60"
        />

        <MainWorkspace
          mode={mode}
          currentPath={currentPath}
          entries={sortedEntries}
          selectedPaths={selectedIds}
          onSelectEntry={handleSelectEntry}
          onSelectAll={selectAll}
          onClearSelection={clearSelection}
          onOpenFolder={(p) => void loadDirectory(p)}
          onNavigateUp={() => {
            if (parentPath) void loadDirectory(parentPath);
          }}
          canNavigateUp={Boolean(parentPath)}
          onRequestNewFolder={() => setShowNewFolderModal(true)}
          onRequestMove={() => void handleRequestMove()}
          onRequestSafeTrash={() => handleRequestDelete(undefined, undefined, 0, 'app_trash')}
          onRequestDelete={() => handleRequestDelete(undefined, undefined, 0, 'trash')}
          loading={loadingDir}
          error={dirError}
          thumbnailSize={thumbnailSize}
          onPlayAudio={handlePlayAudio}
          auditLogs={auditLogs}
          onRefreshAuditLogs={() => void refreshAuditLogs()}
          onClearAuditLogs={() => {
            void window.electronAPI?.clearAuditLogs().then(() => setAuditLogs([]));
          }}
          onRestoreAuditEntry={(id) => void handleRestoreAuditEntry(id)}
          dedupGroups={dedupGroups}
          dedupCheckedPaths={dedupCheckedPaths}
          onToggleDedupItem={handleToggleDedupItem}
          onClearDedupChecks={() => {
            setActiveSmartKeepLabel(null);
            setDedupCheckedPaths(new Set());
          }}
          dedupScanning={dedupScanning}
          dedupProgress={dedupProgress}
          dedupTotalReclaimBytes={dedupTotalReclaimBytes}
          dedupCheckedBytes={dedupCheckedBytes}
          fullyCheckedGroupIds={fullyCheckedGroupIds}
          onMoveDedupChecked={() => void handleRequestMove(Array.from(dedupCheckedPaths), dedupCheckedBytes)}
          onSafeTrashDedupChecked={() =>
            handleRequestDelete(
              Array.from(dedupCheckedPaths),
              dedupCheckedBytes,
              fullyCheckedGroupIds.size,
              'app_trash'
            )
          }
          onSystemTrashDedupChecked={() =>
            handleRequestDelete(
              Array.from(dedupCheckedPaths),
              dedupCheckedBytes,
              fullyCheckedGroupIds.size,
              'trash'
            )
          }
        />

        {/* Right column resizer */}
        <div
          role="separator"
          aria-orientation="vertical"
          onMouseDown={() => {
            draggingSideRef.current = 'right';
            document.body.style.cursor = 'col-resize';
          }}
          className="w-1.5 shrink-0 cursor-col-resize bg-slate-900 transition hover:bg-sky-500/60"
        />

        <RightInspector
          width={rightWidth}
          mode={mode}
          selectedEntries={selectedEntries}
          thumbnailSize={thumbnailSize}
          dedupGroupCount={dedupGroups.length}
          dedupSources={dedupSources}
          activeSmartKeepLabel={activeSmartKeepLabel}
          onApplySmartKeep={handleApplySmartKeep}
          onInvertDedupChecks={handleInvertDedupChecks}
          onClearDedupChecks={() => {
            setActiveSmartKeepLabel(null);
            setDedupCheckedPaths(new Set());
          }}
          onPlayAudio={handlePlayAudio}
        />
      </div>

      <BottomBar
        selectedCount={bottomCount}
        estimatedReclaimBytes={bottomBytes}
        scanProgressLabel={scanLabel}
        isScanning={loadingDir || dedupScanning}
        onCancelScan={handleCancelScan}
        currentTrack={currentTrack}
        hasPlaylist={audioPlaylist.length > 0}
        onPrevTrack={() => handleStepTrack('prev')}
        onNextTrack={() => handleStepTrack('next')}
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
          fullWipeoutGroupCount={pendingAction.fullWipeoutGroupCount}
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
