import { type ConfirmPasswordResetRequest } from '@sms/shared-types';
import { useMutation } from '@tanstack/react-query';

import { type ApiError } from '@/services/api-error';

import { confirmPasswordReset } from '../services/auth.api';

export function useConfirmPasswordReset() {
  return useMutation<null, ApiError, ConfirmPasswordResetRequest>({
    mutationFn: confirmPasswordReset,
  });
}
