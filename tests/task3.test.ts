import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { AuditLogger } from '../electron/main/services/auditLogger';
import { createDirectory, deleteItems, moveItems } from '../electron/main/services/fileOps';
import { computeNextSelection } from '../src/hooks/useMultiSelect';
import { isProtectedSystemPath, validateOperationTargets } from '../src/utils/pathGuard';

describe('Task 3: Multi-select logic', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];

  it('supports single, Cmd/Ctrl toggle, and Shift range selection', () => {
    const s1 = computeNextSelection(ids, new Set(), null, 'b', {
      shiftKey: false,
      metaKey: false,
      ctrlKey: false
    });
    expect([...s1.selected]).toEqual(['b']);

    const s2 = computeNextSelection(ids, s1.selected, s1.nextAnchor, 'd', {
      shiftKey: true,
      metaKey: false,
      ctrlKey: false
    });
    expect([...s2.selected]).toEqual(['b', 'c', 'd']);

    const s3 = computeNextSelection(ids, s2.selected, s2.nextAnchor, 'c', {
      shiftKey: false,
      metaKey: true,
      ctrlKey: false
    });
    expect([...s3.selected]).toEqual(['b', 'd']);
  });
});

describe('Task 3: Safety Guardrails', () => {
  it('blocks protected system and root mount paths on macOS and Windows', () => {
    expect(isProtectedSystemPath('/', 'darwin').protected).toBe(true);
    expect(isProtectedSystemPath('/System', 'darwin').protected).toBe(true);
    expect(isProtectedSystemPath('/Volumes/MyUSB', 'darwin').protected).toBe(true);
    expect(isProtectedSystemPath('/Volumes/MyUSB/Photos', 'darwin').protected).toBe(false);

    expect(isProtectedSystemPath('C:\\', 'win32').protected).toBe(true);
    expect(isProtectedSystemPath('C:\\Windows', 'win32').protected).toBe(true);
    expect(isProtectedSystemPath('D:\\Photos\\Trip', 'win32').protected).toBe(false);
  });

  it('detects external paths and blocked targets', () => {
    const check = validateOperationTargets(
      ['/Volumes/SDCard/DCIM/IMG_001.JPG', '/System'],
      [{ id: 'ext', name: 'SDCard', mountPath: '/Volumes/SDCard', type: 'external' }],
      'darwin'
    );
    expect(check.allowed).toBe(false);
    expect(check.hasExternalPaths).toBe(true);
    expect(check.blocked).toHaveLength(1);
  });
});

describe('Task 3: File Operations & Audit Logging', () => {
  it('creates directories, moves items, handles trash fallback, and logs audit entries', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'killer-ops-'));
    const auditFile = path.join(tmpDir, 'audit.json');
    const logger = new AuditLogger(auditFile);

    try {
      // Create directory
      const mk = await createDirectory(tmpDir, 'dest', logger);
      expect(mk.ok).toBe(true);
      const invalidMk = await createDirectory(tmpDir, '../bad', logger);
      expect(invalidMk.ok).toBe(false);

      // Move items (one valid, one missing)
      const fileA = path.join(tmpDir, 'a.txt');
      await fs.writeFile(fileA, 'content-a');
      const moveRes = await moveItems([fileA, path.join(tmpDir, 'missing.txt')], mk.path!, {
        auditLogger: logger
      });
      expect(moveRes.succeeded).toBe(1);
      expect(moveRes.failed).toBe(1);

      const movedFileA = path.join(mk.path!, 'a.txt');

      // Delete with unsupported trash simulation -> must NOT delete permanently
      const trashFailRes = await deleteItems([movedFileA], 'trash', {
        trashFn: async () => {
          throw new Error('Trash not supported on volume');
        },
        auditLogger: logger
      });
      expect(trashFailRes.failed).toBe(1);
      expect(trashFailRes.results[0].trashUnsupported).toBe(true);
      const stillExists = await fs.access(movedFileA).then(() => true).catch(() => false);
      expect(stillExists).toBe(true);

      // Permanent delete succeeds
      const permRes = await deleteItems([movedFileA], 'permanent', { auditLogger: logger });
      expect(permRes.succeeded).toBe(1);

      const logs = await logger.readLogs();
      expect(logs.length).toBeGreaterThanOrEqual(4);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
