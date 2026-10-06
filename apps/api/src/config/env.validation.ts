import Joi from 'joi';

import { DURATION_PATTERN } from './duration';

/** HS256 cần secret đủ dài; sinh bằng scripts/dev/generate-secrets.sh. */
const MIN_SECRET_LENGTH = 32;
/** AES-256 cần đúng 32 byte. */
const ENCRYPTION_KEY_BYTES = 32;

/**
 * Validate biến môi trường lúc khởi động. Thiếu hoặc sai → app không start.
 * Biến của các phase sau (JWT, ENCRYPTION_KEY, ...) được thêm vào đây khi module tương ứng dùng tới.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  APP_HOST: Joi.string().hostname().default('127.0.0.1'),
  APP_PORT: Joi.number().port().default(4000),
  FRONTEND_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .required(),
  LOG_LEVEL: Joi.string().valid('trace', 'debug', 'info', 'warn', 'error', 'fatal').default('info'),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgresql', 'postgres'] })
    .required(),
  JWT_SECRET: Joi.string().min(MIN_SECRET_LENGTH).required(),
  JWT_REFRESH_SECRET: Joi.string()
    .min(MIN_SECRET_LENGTH)
    .invalid(Joi.ref('JWT_SECRET'))
    .required()
    .messages({ 'any.invalid': 'JWT_REFRESH_SECRET phải khác JWT_SECRET' }),
  JWT_ACCESS_TTL: Joi.string().pattern(DURATION_PATTERN).default('15m'),
  JWT_REFRESH_TTL: Joi.string().pattern(DURATION_PATTERN).default('7d'),
  PASSWORD_RESET_TTL: Joi.string().pattern(DURATION_PATTERN).default('24h'),
  ENCRYPTION_KEY: Joi.string()
    .base64()
    .required()
    .custom((value: string, helpers) =>
      Buffer.from(value, 'base64').length === ENCRYPTION_KEY_BYTES
        ? value
        : helpers.message({
            custom: `ENCRYPTION_KEY phải là ${ENCRYPTION_KEY_BYTES} byte (base64)`,
          }),
    ),
  SSH_CONNECT_TIMEOUT: Joi.string().pattern(DURATION_PATTERN).default('10s'),
  SSH_COMMAND_TIMEOUT: Joi.string().pattern(DURATION_PATTERN).default('30s'),
});
