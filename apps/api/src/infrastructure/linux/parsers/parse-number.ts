/** Số hữu hạn ≥ 0, ngược lại null (không để NaN lọt vào số liệu). */
export function toNonNegativeNumber(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** Chia dòng theo khoảng trắng, phần còn lại (có thể chứa khoảng trắng) gộp vào cột cuối. */
export function splitColumns(line: string, columnCount: number): string[] | null {
  const parts = line.trim().split(/\s+/);
  if (parts.length < columnCount) return null;
  return [...parts.slice(0, columnCount - 1), parts.slice(columnCount - 1).join(' ')];
}
