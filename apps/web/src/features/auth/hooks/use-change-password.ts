import { type AuthSession, type ChangePasswordRequest } from '@sms/shared-types';
import { useMutation } from '@tanstack/react-query';

import { type ApiError } from '@/services/api-error';
import { useAuthStore } from '@/stores/auth.store';

import { changePassword } from '../services/auth.api';

/** Server thu hồi mọi phiên cũ và cấp phiên mới → cập nhật store bằng phiên mới. */
export function useChangePassword() {
  const setSession = useAuthStore((state) => state.setSession);
  return useMutation<AuthSession, ApiError, ChangePasswordRequest>({
    mutationFn: changePassword,
    onSuccess: setSession,
  });
}
