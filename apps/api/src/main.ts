import { type ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { type NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';

import { AppModule } from './app.module';
import { appConfig } from './config/app.config';
import { RealtimeIoAdapter } from './modules/realtime/realtime-io.adapter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  const config = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);
  const logger = app.get(Logger);

  app.useLogger(logger);
  app.setGlobalPrefix('api');
  // Chỉ tin X-Forwarded-For từ Nginx chạy cùng máy → IP thật cho audit log / rate limit.
  app.set('trust proxy', 'loopback');
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({ origin: config.frontendUrl, credentials: true });
  app.useWebSocketAdapter(new RealtimeIoAdapter(app, config.frontendUrl));
  app.enableShutdownHooks();

  await app.listen(config.port, config.host);
  logger.log(`API listening on http://${config.host}:${config.port}/api`, 'Bootstrap');
}

void bootstrap();
