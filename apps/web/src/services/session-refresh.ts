import { type ApiResponse, type AuthSession } from '@sms/shared-types';

import { API_BASE_PATH } from '@/config/api';
import { useAuthStore } from '@/stores/auth.store';

const REFRESH_LOCK_NAME = 'sms-session-refresh';
/** Không có Web Locks: tab khác có thể vừa xoay token → cookie đã đổi, thử lại một lần. */
const RETRY_AFTER_CONCURRENT_ROTATION_MS = 400;

let inFlightRefresh: Promise<boolean> | null = null;

async function requestRefresh(): Promise<AuthSession | null> {
  try {
    const response = await fetch(`${API_BASE_PATH}/auth/refresh`, {
      method: 'POST',
      credentials: 'same-origin',
    });
    if (!response.ok) return null;
    const body = (await response.json()) as ApiResponse<AuthSession>;
    return body.success ? body.data : null;
  } catch {
    return null;
  }
}

async function refreshWithRetry(): Promise<AuthSession | null> {
  const session = await requestRefresh();
  if (session) return session;
  await new Promise((resolve) => setTimeout(resolve, RETRY_AFTER_CONCURRENT_ROTATION_MS));
  return requestRefresh();
}

/**
 * Web Locks API tuần tự hoá refresh giữa các tab: tab sau chờ tab trước xoay xong rồi mới
 * gửi cookie mới → không cần retry. Trình duyệt không hỗ trợ → thử lại một lần.
 */
function refreshAcrossTabs(): Promise<AuthSession | null> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(REFRESH_LOCK_NAME, requestRefresh);
  }
  return refreshWithRetry();
}

/**
 * Lấy access token mới bằng refresh cookie. Gộp các lời gọi đồng thời trong cùng tab
 * thành một request. Trả về true nếu còn phiên hợp lệ.
 */
export function refreshSession(): Promise<boolean> {
  inFlightRefresh ??= refreshAcrossTabs()
    .then((session) => {
      const { setSession, clearSession } = useAuthStore.getState();
      if (session) {
        setSession(session);
        return true;
      }
      clearSession();
      return false;
    })
    .finally(() => {
      inFlightRefresh = null;
    });
  return inFlightRefresh;
}
