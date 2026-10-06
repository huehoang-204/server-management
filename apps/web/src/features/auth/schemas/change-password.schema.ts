import { PASSWORD_POLICY } from '@sms/shared-types';
import { z } from 'zod';

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Nhập mật khẩu hiện tại'),
    newPassword: z
      .string()
      .min(PASSWORD_POLICY.minLength, `Tối thiểu ${PASSWORD_POLICY.minLength} ký tự`)
      .max(PASSWORD_POLICY.maxLength, `Tối đa ${PASSWORD_POLICY.maxLength} ký tự`),
    confirmPassword: z.string().min(1, 'Nhập lại mật khẩu mới'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ['newPassword'],
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
