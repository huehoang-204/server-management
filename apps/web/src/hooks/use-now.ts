import { useEffect, useState } from 'react';

/** Thời điểm hiện tại, cập nhật mỗi `intervalMs` — cho các chuỗi "x giây trước". */
export function useNow(intervalMs = 10_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
