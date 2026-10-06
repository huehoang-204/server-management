import { isIP } from 'node:net';

import { registerDecorator, type ValidationOptions } from 'class-validator';

/** RFC 1123: các nhãn chữ/số/gạch ngang, không bắt đầu/kết thúc bằng gạch ngang, tổng ≤ 253. */
const HOSTNAME_PATTERN =
  /^(?=.{1,253}$)[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$/;

export function isHost(value: unknown): boolean {
  return typeof value === 'string' && (isIP(value) !== 0 || HOSTNAME_PATTERN.test(value));
}

/** Hostname hợp lệ hoặc địa chỉ IPv4/IPv6. */
export function IsHost(options?: ValidationOptions): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'isHost',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: {
        message: `${propertyName.toString()} phải là hostname hoặc địa chỉ IP`,
        ...options,
      },
      validator: { validate: isHost },
    });
}
