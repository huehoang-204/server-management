import { useEffect, useRef, useState } from 'react';

/**
 * Đọc `#token=...` một lần rồi xoá khỏi thanh địa chỉ (không còn trong history/screenshot).
 * undefined = chưa đọc (đang hydrate), null = không có token.
 *
 * Giá trị đọc được giữ trong ref: effect có thể chạy lại (React StrictMode chạy hai lần ở dev)
 * và lần sau fragment đã bị xoá — không được đọc lại từ URL.
 */
export function useTokenFromFragment(): string | null | undefined {
  const readTokenRef = useRef<string | null | undefined>(undefined);
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (readTokenRef.current === undefined) {
      readTokenRef.current = new URLSearchParams(window.location.hash.slice(1)).get('token');
      window.history.replaceState(null, '', window.location.pathname);
    }
    // Chỉ đọc được fragment phía client sau khi mount.
    setToken(readTokenRef.current);
  }, []);

  return token;
}
