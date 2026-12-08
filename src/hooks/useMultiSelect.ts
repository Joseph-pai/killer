import { useCallback, useState } from 'react';

export function computeNextSelection(
  orderedIds: string[],
  currentSelected: Set<string>,
  anchorId: string | null,
  clickedId: string,
  modifiers: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }
): { selected: Set<string>; nextAnchor: string } {
  if (modifiers.shiftKey && anchorId) {
    const startIdx = orderedIds.indexOf(anchorId);
    const endIdx = orderedIds.indexOf(clickedId);
    if (startIdx !== -1 && endIdx !== -1) {
      const [from, to] = startIdx <= endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
      const next = new Set(modifiers.metaKey || modifiers.ctrlKey ? currentSelected : []);
      for (let i = from; i <= to; i++) {
        next.add(orderedIds[i]);
      }
      return { selected: next, nextAnchor: anchorId };
    }
  }

  if (modifiers.metaKey || modifiers.ctrlKey) {
    const next = new Set(currentSelected);
    if (next.has(clickedId)) {
      next.delete(clickedId);
    } else {
      next.add(clickedId);
    }
    return { selected: next, nextAnchor: clickedId };
  }

  return { selected: new Set([clickedId]), nextAnchor: clickedId };
}

export function useMultiSelect(orderedIds: string[]) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [anchorId, setAnchorId] = useState<string | null>(null);

  const handleSelect = useCallback(
    (clickedId: string, modifiers: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => {
      const result = computeNextSelection(orderedIds, selectedIds, anchorId, clickedId, modifiers);
      setSelectedIds(result.selected);
      setAnchorId(result.nextAnchor);
    },
    [orderedIds, selectedIds, anchorId]
  );

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setAnchorId(null);
  }, []);

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(orderedIds));
    setAnchorId(orderedIds[0] ?? null);
  }, [orderedIds]);

  return {
    selectedIds,
    setSelectedIds,
    handleSelect,
    clearSelection,
    selectAll
  };
}
