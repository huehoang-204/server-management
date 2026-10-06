import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Nhập tên đăng nhập').max(64, 'Tối đa 64 ký tự'),
  password: z.string().min(1, 'Nhập mật khẩu').max(128, 'Tối đa 128 ký tự'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
