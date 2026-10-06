import Joi from 'joi';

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
});
