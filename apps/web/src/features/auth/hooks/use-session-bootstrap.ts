import { useEffect } from 'react';

import { refreshSession } from '@/services/session-refresh';
import { type AuthStatus, useAuthStore } from '@/stores/auth.store';

/**
 * Tải lại trang làm mất access token (chỉ ở memory) → khôi phục phiên bằng refresh cookie.
 * Trả về trạng thái phiên hiện tại.
 */
export function useSessionBootstrap(): AuthStatus {
  const status = useAuthStore((state) => state.status);
  useEffect(() => {
    if (status === 'unknown') void refreshSession();
  }, [status]);
  return status;
}
