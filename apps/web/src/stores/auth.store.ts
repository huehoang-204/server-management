import { type AuthSession, type CurrentUser } from '@sms/shared-types';
import { create } from 'zustand';

/** unknown: chưa thử khôi phục phiên (vừa tải trang). */
export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

interface AuthState {
  status: AuthStatus;
  /** Chỉ giữ trong memory — không bao giờ ghi localStorage/sessionStorage. */
  accessToken: string | null;
  user: CurrentUser | null;
  setSession: (session: AuthSession) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  status: 'unknown',
  accessToken: null,
  user: null,
  setSession: (session) =>
    set({ status: 'authenticated', accessToken: session.accessToken, user: session.user }),
  clearSession: () => set({ status: 'anonymous', accessToken: null, user: null }),
}));
