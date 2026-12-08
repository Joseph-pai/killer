import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Folder, FolderOpen, HardDrive, Loader2, Usb } from 'lucide-react';
import type { DriveInfo, FileNode, SortField, SortOrder } from '../../types/ipc';
import { sortFileNodes } from '../../utils/sortAndFormat';

interface TreeViewProps {
  drives: DriveInfo[];
  currentPath: string;
  onSelectPath: (path: string) => void;
  sortField: SortField;
  sortOrder: SortOrder;
  showHidden: boolean;
}

interface TreeNodeProps {
  name: string;
  nodePath: string;
  depth: number;
  isDrive?: boolean;
  driveType?: DriveInfo['type'];
  currentPath: string;
  onSelectPath: (path: string) => void;
  sortField: SortField;
  sortOrder: SortOrder;
  showHidden: boolean;
}

const TreeNodeItem: React.FC<TreeNodeProps> = ({
  name,
  nodePath,
  depth,
  isDrive = false,
  driveType,
  currentPath,
  onSelectPath,
  sortField,
  sortOrder,
  showHidden
}) => {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [children, setChildren] = useState<FileNode[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isSelected = currentPath === nodePath;

  useEffect(() => {
    setChildren(null);
    if (expanded && window.electronAPI?.readDirectory) {
      setLoading(true);
      void window.electronAPI
        .readDirectory(nodePath, undefined, showHidden)
        .then((res) => {
          setChildren(res.error ? [] : res.entries.filter((item) => item.isDirectory));
        })
        .catch(() => setChildren([]))
        .finally(() => setLoading(false));
    }
  }, [showHidden]);

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (expanded) {
      setExpanded(false);
      return;
    }

    setExpanded(true);
    if (children === null && window.electronAPI?.readDirectory) {
      setLoading(true);
      setError(null);
      try {
        const res = await window.electronAPI.readDirectory(nodePath, undefined, showHidden);
        if (res.error) {
          setError(res.error);
          setChildren([]);
        } else {
          setChildren(res.entries.filter((item) => item.isDirectory));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '讀取失敗');
        setChildren([]);
      } finally {
        setLoading(false);
      }
    }
  };

  const sortedChildren = children ? sortFileNodes(children, sortField, sortOrder, true) : [];

  return (
    <div>
      <div
        role="treeitem"
        aria-selected={isSelected}
        aria-expanded={expanded}
        onClick={() => onSelectPath(nodePath)}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        className={`group flex cursor-pointer items-center gap-2 rounded-md py-1.5 pr-2 text-sm transition ${
          isSelected
            ? 'bg-sky-600/25 text-sky-200 ring-1 ring-inset ring-sky-500/40'
            : 'text-slate-300 hover:bg-slate-800/70'
        }`}
      >
        <button
          type="button"
          onClick={handleToggle}
          aria-label={expanded ? '收合資料夾' : '展開資料夾'}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-700/70 hover:text-slate-200"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
          ) : expanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>

        {isDrive ? (
          driveType === 'external' ? (
            <Usb className="h-4 w-4 shrink-0 text-amber-400" />
          ) : (
            <HardDrive className="h-4 w-4 shrink-0 text-sky-400" />
          )
        ) : expanded ? (
          <FolderOpen className="h-4 w-4 shrink-0 text-amber-300" />
        ) : (
          <Folder className="h-4 w-4 shrink-0 text-amber-400/80" />
        )}

        <span className="min-w-0 flex-1 truncate">{name}</span>

        {isDrive && driveType === 'external' && (
          <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-xs font-medium text-amber-300">
            外接
          </span>
        )}
      </div>

      {expanded && (
        <div>
          {error && (
            <div
              style={{ paddingLeft: `${(depth + 1) * 16 + 16}px` }}
              className="py-1 text-xs text-rose-400"
            >
              無法讀取：{error}
            </div>
          )}
          {!loading && children && sortedChildren.length === 0 && !error && (
            <div
              style={{ paddingLeft: `${(depth + 1) * 16 + 16}px` }}
              className="py-0.5 text-xs italic text-slate-500"
            >
              (無子資料夾)
            </div>
          )}
          {sortedChildren.map((child) => (
            <TreeNodeItem
              key={child.path}
              name={child.name}
              nodePath={child.path}
              depth={depth + 1}
              currentPath={currentPath}
              onSelectPath={onSelectPath}
              sortField={sortField}
              sortOrder={sortOrder}
              showHidden={showHidden}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const TreeView: React.FC<TreeViewProps> = ({
  drives,
  currentPath,
  onSelectPath,
  sortField,
  sortOrder,
  showHidden
}) => {
  if (drives.length === 0) {
    return (
      <div className="p-3 text-sm text-slate-500">
        尚未偵測到磁碟或掛載點，請點擊上方「重新整理」。
      </div>
    );
  }

  return (
    <div role="tree" className="space-y-0.5">
      {drives.map((drive) => (
        <TreeNodeItem
          key={drive.id}
          name={drive.name}
          nodePath={drive.mountPath}
          depth={0}
          isDrive
          driveType={drive.type}
          currentPath={currentPath}
          onSelectPath={onSelectPath}
          sortField={sortField}
          sortOrder={sortOrder}
          showHidden={showHidden}
        />
      ))}
    </div>
  );
};
