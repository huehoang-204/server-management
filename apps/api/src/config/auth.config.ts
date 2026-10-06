import { registerAs } from '@nestjs/config';

import { parseDurationToSeconds } from './duration';

export const authConfig = registerAs('auth', () => ({
  accessTokenSecret: process.env.JWT_SECRET ?? '',
  accessTokenTtlSeconds: parseDurationToSeconds(process.env.JWT_ACCESS_TTL ?? '15m'),
  /** Dùng làm khoá HMAC khi băm refresh token lưu DB (DB lộ cũng không dùng lại được). */
  refreshTokenSecret: process.env.JWT_REFRESH_SECRET ?? '',
  refreshTokenTtlSeconds: parseDurationToSeconds(process.env.JWT_REFRESH_TTL ?? '7d'),
  /** Hiệu lực của link đặt/đặt lại mật khẩu do admin tạo. */
  passwordResetTtlSeconds: parseDurationToSeconds(process.env.PASSWORD_RESET_TTL ?? '24h'),
  issuer: 'server-management-api',
  audience: 'server-management-web',
}));
