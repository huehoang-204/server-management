import { PASSWORD_POLICY } from '@sms/shared-types';
import { z } from 'zod';

export const newPasswordField = z
  .string()
  .min(PASSWORD_POLICY.minLength, `Tối thiểu ${PASSWORD_POLICY.minLength} ký tự`)
  .max(PASSWORD_POLICY.maxLength, `Tối đa ${PASSWORD_POLICY.maxLength} ký tự`);

/** Mật khẩu mới + nhập lại (đặt mật khẩu qua link). */
export const newPasswordSchema = z
  .object({
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, 'Nhập lại mật khẩu mới'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  });

export type NewPasswordFormValues = z.infer<typeof newPasswordSchema>;
