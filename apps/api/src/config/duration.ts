/** Định dạng thời lượng trong .env: số nguyên + đơn vị s | m | h | d (vd: 15m, 7d). */
export const DURATION_PATTERN = /^(\d+)([smhd])$/;

const SECONDS_PER_UNIT: Record<string, number> = {
  s: 1,
  m: 60,
  h: 60 * 60,
  d: 24 * 60 * 60,
};

export function parseDurationToSeconds(duration: string): number {
  const match = DURATION_PATTERN.exec(duration);
  const amount = match?.[1];
  const unit = match?.[2];
  if (amount === undefined || unit === undefined) {
    throw new Error(`Thời lượng không hợp lệ: "${duration}" (ví dụ hợp lệ: 30s, 15m, 12h, 7d)`);
  }
  const seconds = Number(amount) * (SECONDS_PER_UNIT[unit] ?? 0);
  if (seconds <= 0) {
    throw new Error(`Thời lượng phải lớn hơn 0: "${duration}"`);
  }
  return seconds;
}
