const KIB = 1024;

export interface MemoryInfo {
  totalBytes: number;
  availableBytes: number;
  swapTotalBytes: number;
  swapFreeBytes: number;
}

/** /proc/meminfo: "MemAvailable:   83912340 kB" → byte. */
export function parseMeminfo(content: string): MemoryInfo | null {
  const values = new Map<string, number>();
  for (const line of content.split('\n')) {
    const match = /^(\w+):\s+(\d+)\s*kB/.exec(line);
    if (match?.[1] && match[2]) values.set(match[1], Number(match[2]) * KIB);
  }
  const totalBytes = values.get('MemTotal');
  const availableBytes = values.get('MemAvailable');
  if (totalBytes === undefined || availableBytes === undefined) return null;
  return {
    totalBytes,
    availableBytes,
    swapTotalBytes: values.get('SwapTotal') ?? 0,
    swapFreeBytes: values.get('SwapFree') ?? 0,
  };
}
