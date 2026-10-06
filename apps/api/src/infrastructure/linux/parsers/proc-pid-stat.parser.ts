/**
 * /proc/<pid>/stat: "pid (comm) state ppid ... utime stime ..." — comm có thể chứa dấu cách
 * và ngoặc → tách tại dấu ")" cuối cùng. utime/stime là trường 14/15 (đơn vị tick).
 */
export function parseProcessCpuTicks(content: string): Map<number, number> {
  const ticksByPid = new Map<number, number>();
  for (const line of content.split('\n')) {
    const commEnd = line.lastIndexOf(')');
    if (commEnd < 0) continue;
    const pid = Number(line.slice(0, line.indexOf(' ')));
    const rest = line.slice(commEnd + 2).split(' ');
    // rest[0] = state (trường 3) → utime = trường 14 = rest[11], stime = rest[12].
    const utime = Number(rest[11]);
    const stime = Number(rest[12]);
    if (Number.isInteger(pid) && Number.isFinite(utime) && Number.isFinite(stime)) {
      ticksByPid.set(pid, utime + stime);
    }
  }
  return ticksByPid;
}
