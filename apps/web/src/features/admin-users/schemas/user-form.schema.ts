import { USERNAME_PATTERN } from '@sms/shared-types';
import { z } from 'zod';

const fullName = z.string().trim().min(1, 'Nhập họ tên').max(128, 'Tối đa 128 ký tự');
const email = z.string().trim().toLowerCase().email('Email không hợp lệ').max(255);

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(USERNAME_PATTERN, '3–64 ký tự: chữ thường, số, dấu chấm, gạch dưới, gạch ngang'),
  fullName,
  email,
  roleId: z.string().min(1, 'Chọn role'),
});
export type CreateUserFormValues = z.infer<typeof createUserSchema>;

export const editUserSchema = z.object({ fullName, email });
export type EditUserFormValues = z.infer<typeof editUserSchema>;
