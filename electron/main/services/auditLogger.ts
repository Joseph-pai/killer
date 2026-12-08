import fs from 'fs/promises';
import path from 'path';
import type { AuditEntry } from '../../../src/types/ipc';

const MAX_AUDIT_ENTRIES = 500;

export class AuditLogger {
  private readonly logFilePath: string;

  constructor(logFilePath: string) {
    this.logFilePath = logFilePath;
  }

  async readLogs(): Promise<AuditEntry[]> {
    try {
      const raw = await fs.readFile(this.logFilePath, 'utf-8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as AuditEntry[]) : [];
    } catch {
      return [];
    }
  }

  async appendEntries(newEntries: AuditEntry[]): Promise<void> {
    if (newEntries.length === 0) return;
    const existing = await this.readLogs();
    const merged = [...newEntries, ...existing].slice(0, MAX_AUDIT_ENTRIES);
    await fs.mkdir(path.dirname(this.logFilePath), { recursive: true });
    await fs.writeFile(this.logFilePath, JSON.stringify(merged, null, 2), 'utf-8');
  }

  async clearLogs(): Promise<void> {
    try {
      await fs.writeFile(this.logFilePath, '[]', 'utf-8');
    } catch {
      // Ignore if file doesn't exist yet
    }
  }

  async markRestored(entryId: string): Promise<void> {
    const existing = await this.readLogs();
    const updated = existing.map((entry) =>
      entry.id === entryId ? { ...entry, restored: true } : entry
    );
    await fs.mkdir(path.dirname(this.logFilePath), { recursive: true });
    await fs.writeFile(this.logFilePath, JSON.stringify(updated, null, 2), 'utf-8');
  }
}
