import { LINUX_USERNAME_PATTERN, SERVER_NAME_PATTERN } from '@sms/shared-types';
import { z } from 'zod';

const optionalText = (max: number) => z.string().trim().max(max, `Tối đa ${max} ký tự`);

/** Validate cơ bản phía client; backend vẫn validate đầy đủ (hostname/IP, fingerprint...). */
export const serverFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .regex(SERVER_NAME_PATTERN, '2–64 ký tự: chữ, số, dấu chấm, gạch dưới, gạch ngang'),
    hostname: z.string().trim().min(1, 'Nhập hostname hoặc IP').max(253),
    ipAddress: optionalText(64),
    connectionType: z.enum(['SSH', 'LOCAL']),
    sshPort: z.coerce.number().int('Số nguyên').min(1).max(65_535),
    sshUsername: optionalText(32),
    hostKeyFingerprint: optionalText(128),
    location: optionalText(128),
    description: optionalText(1000),
  })
  .refine(
    (values) =>
      values.connectionType === 'LOCAL' || LINUX_USERNAME_PATTERN.test(values.sshUsername),
    { path: ['sshUsername'], message: 'Username Linux hợp lệ, vd: sms-agent' },
  );

export type ServerFormInput = z.input<typeof serverFormSchema>;
export type ServerFormValues = z.output<typeof serverFormSchema>;
