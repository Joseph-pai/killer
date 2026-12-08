import { useEffect, useState } from 'react';
import { BottomBar } from './components/layout/BottomBar';
import { LeftSidebar } from './components/layout/LeftSidebar';
import { MainWorkspace } from './components/layout/MainWorkspace';
import { RightInspector } from './components/layout/RightInspector';
import { TopBar } from './components/layout/TopBar';
import type { AppInfo, AppMode, DriveInfo, SortField, SortOrder, ThumbnailSize } from './types/ipc';

export function App() {
  const [mode, setMode] = useState<AppMode>('browser');
  const [drives] = useState<DriveInfo[]>([]);
  const [selectedDriveId, setSelectedDriveId] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [thumbnailSize, setThumbnailSize] = useState<ThumbnailSize>('md');
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);

  useEffect(() => {
    if (window.electronAPI?.getAppInfo) {
      void window.electronAPI.getAppInfo().then(setAppInfo).catch(() => {
        setAppInfo(null);
      });
    }
  }, []);

  const handleToggleSortOrder = () => {
    setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <TopBar
        drives={drives}
        selectedDriveId={selectedDriveId}
        onSelectDrive={setSelectedDriveId}
        onRefreshDrives={() => {
          // Implemented in Task 2
        }}
        mode={mode}
        onChangeMode={setMode}
        sortField={sortField}
        sortOrder={sortOrder}
        onChangeSortField={setSortField}
        onToggleSortOrder={handleToggleSortOrder}
        thumbnailSize={thumbnailSize}
        onChangeThumbnailSize={setThumbnailSize}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <LeftSidebar mode={mode} />
        <MainWorkspace
          mode={mode}
          sortField={sortField}
          sortOrder={sortOrder}
          thumbnailSize={thumbnailSize}
          appInfo={appInfo}
        />
        <RightInspector mode={mode} />
      </div>

      <BottomBar selectedCount={0} estimatedReclaimBytes={0} />
    </div>
  );
}

export default App;
