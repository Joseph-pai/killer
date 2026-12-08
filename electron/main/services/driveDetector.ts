import { exec } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import type { DriveInfo, DriveType } from '../../../src/types/ipc';

const execAsync = promisify(exec);

interface WindowsLogicalDiskRaw {
  DeviceID?: string;
  VolumeName?: string | null;
  DriveType?: number;
  Size?: number | null;
  FreeSpace?: number | null;
}

export function mapWindowsDriveType(driveType?: number): DriveType {
  switch (driveType) {
    case 2:
      return 'external';
    case 3:
      return 'local';
    case 4:
      return 'network';
    default:
      return 'unknown';
  }
}

export function parseWindowsDrivesJson(rawJson: string): DriveInfo[] {
  const trimmed = rawJson.trim();
  if (!trimmed) return [];

  let parsed: WindowsLogicalDiskRaw | WindowsLogicalDiskRaw[];
  try {
    parsed = JSON.parse(trimmed) as WindowsLogicalDiskRaw | WindowsLogicalDiskRaw[];
  } catch {
    return [];
  }

  const list = Array.isArray(parsed) ? parsed : [parsed];
  return list
    .filter((d) => typeof d.DeviceID === 'string' && d.DeviceID.length > 0)
    .map((d) => {
      const deviceId = d.DeviceID!.trim();
      const mountPath = deviceId.endsWith('\\') ? deviceId : `${deviceId}\\`;
      const volName = d.VolumeName?.trim();
      return {
        id: `win-${deviceId.replace(':', '')}`,
        name: volName ? `${volName} (${deviceId})` : `本機磁碟 (${deviceId})`,
        mountPath,
        type: mapWindowsDriveType(d.DriveType),
        totalBytes: typeof d.Size === 'number' ? d.Size : undefined,
        freeBytes: typeof d.FreeSpace === 'number' ? d.FreeSpace : undefined
      };
    });
}

export function parseMacVolumes(volumeEntries: { name: string; isRootSymlink: boolean }[], homePath: string): DriveInfo[] {
  const drives: DriveInfo[] = [
    {
      id: 'mac-home',
      name: `使用者目錄 (${path.basename(homePath) || 'Home'})`,
      mountPath: homePath,
      type: 'local'
    },
    {
      id: 'mac-root',
      name: 'Macintosh HD (/)',
      mountPath: '/',
      type: 'local'
    }
  ];

  for (const entry of volumeEntries) {
    if (entry.isRootSymlink || entry.name.startsWith('.')) continue;
    const mountPath = path.posix.join('/Volumes', entry.name);
    drives.push({
      id: `mac-vol-${entry.name}`,
      name: entry.name,
      mountPath,
      type: 'external'
    });
  }

  return drives;
}

async function getStatFsSafe(targetPath: string): Promise<{ totalBytes?: number; freeBytes?: number }> {
  try {
    const stat = await fs.statfs(targetPath);
    return {
      totalBytes: stat.blocks * stat.bsize,
      freeBytes: stat.bfree * stat.bsize
    };
  } catch {
    return {};
  }
}

export async function listDrives(): Promise<DriveInfo[]> {
  if (process.platform === 'darwin') {
    const homePath = os.homedir();
    const volumeEntries: { name: string; isRootSymlink: boolean }[] = [];

    try {
      const names = await fs.readdir('/Volumes');
      for (const name of names) {
        const full = path.posix.join('/Volumes', name);
        let isRootSymlink = false;
        try {
          const linkTarget = await fs.readlink(full);
          if (linkTarget === '/') {
            isRootSymlink = true;
          }
        } catch {
          // Not a symlink
        }
        volumeEntries.push({ name, isRootSymlink });
      }
    } catch {
      // /Volumes unreadable
    }

    const drives = parseMacVolumes(volumeEntries, homePath);
    return Promise.all(
      drives.map(async (drive) => {
        const stats = await getStatFsSafe(drive.mountPath);
        return { ...drive, ...stats };
      })
    );
  }

  if (process.platform === 'win32') {
    try {
      const { stdout } = await execAsync(
        'powershell -NoProfile -Command "Get-CimInstance Win32_LogicalDisk | Select-Object DeviceID,VolumeName,DriveType,Size,FreeSpace | ConvertTo-Json -Compress"',
        { timeout: 6000 }
      );
      const parsed = parseWindowsDrivesJson(stdout);
      if (parsed.length > 0) return parsed;
    } catch {
      // Fallback below
    }

    const fallback: DriveInfo[] = [];
    for (let code = 65; code <= 90; code++) {
      const letter = String.fromCharCode(code);
      const mountPath = `${letter}:\\`;
      const stats = await getStatFsSafe(mountPath);
      if (stats.totalBytes !== undefined) {
        fallback.push({
          id: `win-${letter}`,
          name: `磁碟 (${letter}:)`,
          mountPath,
          type: letter === 'C' ? 'local' : 'unknown',
          ...stats
        });
      }
    }
    return fallback;
  }

  // Linux fallback
  const rootStats = await getStatFsSafe('/');
  return [
    {
      id: 'linux-home',
      name: 'Home',
      mountPath: os.homedir(),
      type: 'local',
      ...rootStats
    },
    {
      id: 'linux-root',
      name: 'Root (/)',
      mountPath: '/',
      type: 'local',
      ...rootStats
    }
  ];
}
