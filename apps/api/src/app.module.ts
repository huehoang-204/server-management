import path from 'node:path';

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { RolesGuard } from './common/guards/roles.guard';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { createValidationPipe } from './common/pipes/validation.pipe';
import { alertConfig } from './config/alert.config';
import { appConfig } from './config/app.config';
import { authConfig } from './config/auth.config';
import { cryptoConfig } from './config/crypto.config';
import { databaseConfig } from './config/database.config';
import { envValidationSchema } from './config/env.validation';
import { monitoringConfig } from './config/monitoring.config';
import { sshConfig } from './config/ssh.config';
import { DatabaseModule } from './infrastructure/database/database.module';
import { LoggingModule } from './infrastructure/logging/logging.module';
import { AuditLogModule } from './modules/audit-log/audit-log.module';
import { AuthModule } from './modules/auth/auth.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { HealthModule } from './modules/health/health.module';
import { MonitoringModule } from './modules/monitoring/monitoring.module';
import { PermissionsGuard } from './modules/permissions/guards/permissions.guard';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { RolesModule } from './modules/roles/roles.module';
import { ServersModule } from './modules/servers/servers.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { SettingsModule } from './modules/settings/settings.module';
import { UsersModule } from './modules/users/users.module';

/** .env duy nhất ở root monorepo (src/ và dist/ cùng độ sâu nên đường dẫn đúng cho cả hai). */
const ROOT_ENV_FILE = path.resolve(__dirname, '../../../.env');

/** Giới hạn mặc định cho mọi route (theo IP). Endpoint nhạy cảm siết chặt hơn bằng @Throttle(). */
const DEFAULT_RATE_LIMIT = { ttl: 60_000, limit: 300 };

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ROOT_ENV_FILE,
      load: [
        alertConfig,
        appConfig,
        authConfig,
        cryptoConfig,
        databaseConfig,
        monitoringConfig,
        sshConfig,
      ],
      validationSchema: envValidationSchema,
      validationOptions: { allowUnknown: true, abortEarly: false },
    }),
    ThrottlerModule.forRoot([{ name: 'default', ...DEFAULT_RATE_LIMIT }]),
    EventEmitterModule.forRoot(),
    LoggingModule,
    DatabaseModule,
    AuditLogModule,
    PermissionsModule,
    AuthModule,
    RolesModule,
    UsersModule,
    ServersModule,
    RealtimeModule,
    MonitoringModule,
    SessionsModule,
    SettingsModule,
    HealthModule,
  ],
  providers: [
    // Thứ tự global guard = thứ tự khai báo: rate limit → xác thực → role → permission.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useExisting: PermissionsGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_PIPE, useFactory: createValidationPipe },
  ],
})
export class AppModule {}
