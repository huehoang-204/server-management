import { type AuthSession, type LoginRequest } from '@sms/shared-types';
import { useMutation } from '@tanstack/react-query';

import { type ApiError } from '@/services/api-error';
import { useAuthStore } from '@/stores/auth.store';

import { login } from '../services/auth.api';

export function useLogin() {
  const setSession = useAuthStore((state) => state.setSession);
  return useMutation<AuthSession, ApiError, LoginRequest>({
    mutationFn: login,
    onSuccess: setSession,
  });
}
