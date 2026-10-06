/**
 * CPU của từng process trong khoảng giữa hai lần đọc, tính bằng % của MỘT core.
 * Dùng tick (/proc/<pid>/stat) thay vì `ps -o pcpu` (là trung bình suốt đời process).
 * Process mới xuất hiện (không có mẫu trước) → 0 ở chu kỳ này.
 */
export function computeProcessCpuCorePercent(
  previousTicks: ReadonlyMap<number, number> | undefined,
  currentTicks: ReadonlyMap<number, number>,
  elapsedSeconds: number,
  clockTicksPerSecond: number,
): Map<number, number> {
  const result = new Map<number, number>();
  if (!previousTicks || elapsedSeconds <= 0) return result;
  const tickBudget = elapsedSeconds * clockTicksPerSecond;
  for (const [pid, ticks] of currentTicks) {
    const before = previousTicks.get(pid);
    if (before === undefined || ticks < before) continue;
    result.set(pid, ((ticks - before) / tickBudget) * 100);
  }
  return result;
}
