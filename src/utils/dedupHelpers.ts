import type { DedupGroup, DedupItem, SmartKeepStrategy } from '../types/ipc';

function pickKeepItem(
  items: DedupItem[],
  strategy: SmartKeepStrategy,
  preferredSource?: string
): DedupItem | undefined {
  if (items.length === 0) return undefined;
  const sorted = [...items].sort((a, b) => {
    switch (strategy) {
      case 'keep_oldest':
        return a.mtimeMs - b.mtimeMs || a.path.localeCompare(b.path);
      case 'keep_newest':
        return b.mtimeMs - a.mtimeMs || a.path.localeCompare(b.path);
      case 'keep_shortest_path':
        return a.path.length - b.path.length || a.path.localeCompare(b.path);
      case 'keep_longest_path':
        return b.path.length - a.path.length || a.path.localeCompare(b.path);
      case 'keep_by_source': {
        const aMatch = preferredSource && a.sourceRoot === preferredSource ? 0 : 1;
        const bMatch = preferredSource && b.sourceRoot === preferredSource ? 0 : 1;
        return aMatch - bMatch || a.path.localeCompare(b.path);
      }
    }
  });
  return sorted[0];
}

export function applySmartKeepStrategy(
  groups: DedupGroup[],
  strategy: SmartKeepStrategy,
  preferredSource?: string
): Set<string> {
  const checked = new Set<string>();
  for (const group of groups) {
    const keep = pickKeepItem(group.items, strategy, preferredSource);
    for (const item of group.items) {
      if (!keep || item.path !== keep.path) {
        checked.add(item.path);
      }
    }
  }
  return checked;
}

export function invertCheckedPaths(groups: DedupGroup[], currentChecked: Set<string>): Set<string> {
  const next = new Set<string>();
  for (const group of groups) {
    for (const item of group.items) {
      if (!currentChecked.has(item.path)) {
        next.add(item.path);
      }
    }
  }
  return next;
}

export function findFullyCheckedGroups(groups: DedupGroup[], checkedPaths: Set<string>): DedupGroup[] {
  return groups.filter(
    (group) => group.items.length > 0 && group.items.every((item) => checkedPaths.has(item.path))
  );
}

export function calculateCheckedBytes(groups: DedupGroup[], checkedPaths: Set<string>): number {
  let total = 0;
  const seen = new Set<string>();
  for (const group of groups) {
    for (const item of group.items) {
      if (checkedPaths.has(item.path) && !seen.has(item.path)) {
        seen.add(item.path);
        total += item.size;
      }
    }
  }
  return total;
}
