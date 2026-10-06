import { splitColumns, toNonNegativeNumber } from './parse-number';

export interface ProcessEntry {
  pid: number;
  uid: number;
  user: string;
  rssBytes: number;
  command: string;
}

const KIB = 1024;

/** `ps -eo pid=,uid=,user:32=,rss=,comm=` (rss tính bằng KiB). */
export function parsePs(content: string): ProcessEntry[] {
  const processes: ProcessEntry[] = [];
  for (const line of content.split('\n')) {
    const columns = splitColumns(line, 5);
    if (!columns) continue;
    const [pidText, uidText, user, rssText, command] = columns;
    const pid = toNonNegativeNumber(pidText);
    const uid = toNonNegativeNumber(uidText);
    const rss = toNonNegativeNumber(rssText);
    if (pid === null || uid === null || rss === null || !user || !command) continue;
    processes.push({ pid, uid, user, rssBytes: rss * KIB, command });
  }
  return processes;
}
