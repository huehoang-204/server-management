import { registerAs } from '@nestjs/config';

export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export const appConfig = registerAs('app', () => {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  return {
    nodeEnv,
    isProduction: nodeEnv === 'production',
    host: process.env.APP_HOST ?? '127.0.0.1',
    port: Number(process.env.APP_PORT ?? 4000),
    frontendUrl: process.env.FRONTEND_URL ?? '',
    logLevel: (process.env.LOG_LEVEL ?? 'info') as LogLevel,
  };
});
