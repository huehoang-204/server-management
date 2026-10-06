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
/** Cặp ngưỡng phần trăm WARNING < CRITICAL. */
function thresholdSchema(
  prefix: string,
  warning: number,
  critical: number,
): Record<string, Joi.NumberSchema> {
  return {
    [`${prefix}_WARNING`]: Joi.number().min(0).max(100).default(warning),
    [`${prefix}_CRITICAL`]: Joi.number()
      .min(0)
      .max(100)
      .default(critical)
      .greater(Joi.ref(`${prefix}_WARNING`)),
  };
}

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
  SERVER_MONITOR_INTERVAL: Joi.number().integer().min(1_000).default(5_000),
  METRIC_PERSIST_INTERVAL: Joi.number().integer().min(10_000).default(60_000),
  METRIC_RETENTION_DAYS: Joi.number().integer().min(1).max(3650).default(30),
  SERVER_OFFLINE_AFTER_FAILURES: Joi.number().integer().min(1).default(3),
  USER_ACTIVE_CPU_PERCENT: Joi.number().min(0).default(10),
  USER_ACTIVE_RSS_MB: Joi.number().min(0).default(256),
  MONITORING_ENABLED: Joi.boolean().default(true),
  ...thresholdSchema('ALERT_CPU', 80, 90),
  ...thresholdSchema('ALERT_MEMORY', 80, 90),
  ...thresholdSchema('ALERT_DISK', 80, 90),
  ...thresholdSchema('ALERT_GPU_MEMORY', 85, 95),
});
