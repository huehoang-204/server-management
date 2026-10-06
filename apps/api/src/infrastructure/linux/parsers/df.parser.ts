import { splitColumns, toNonNegativeNumber } from './parse-number';

export interface FilesystemUsage {
  filesystem: string;
  fsType: string;
  totalBytes: number;
  usedBytes: number;
  availableBytes: number;
  mountPoint: string;
}

/** `df -B1 --output=source,fstype,size,used,avail,target` (mount point có thể chứa khoảng trắng). */
export function parseDf(content: string): FilesystemUsage[] {
  const filesystems: FilesystemUsage[] = [];
  for (const line of content.split('\n').slice(1)) {
    const columns = splitColumns(line, 6);
    if (!columns) continue;
    const [filesystem, fsType, size, used, avail, mountPoint] = columns;
    const totalBytes = toNonNegativeNumber(size);
    const usedBytes = toNonNegativeNumber(used);
    const availableBytes = toNonNegativeNumber(avail);
    if (!filesystem || !fsType || !mountPoint || totalBytes === null || totalBytes === 0) continue;
    if (usedBytes === null || availableBytes === null) continue;
    filesystems.push({ filesystem, fsType, totalBytes, usedBytes, availableBytes, mountPoint });
  }
  return filesystems;
}
