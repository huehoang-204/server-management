import { Injectable } from '@nestjs/common';
import { type HealthReport } from '@sms/shared-types';

import { PrismaService } from '../../infrastructure/database/prisma.service';

/**
 * Trạng thái hệ thống cho deploy script / uptime checker.
 * Monitoring, WebSocket, server connection sẽ được bổ sung check ở các phase tương ứng.
 */
@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthReport> {
    const databaseReachable = await this.prisma.isReachable();
    return {
      status: databaseReachable ? 'ok' : 'error',
      database: databaseReachable ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
      checks: {
        api: 'up',
        database: databaseReachable ? 'up' : 'down',
      },
    };
  }
}
