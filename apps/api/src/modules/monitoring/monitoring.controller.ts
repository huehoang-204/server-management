import { Controller, Get, Query } from '@nestjs/common';
import {
  type ActiveUsersSnapshot,
  type MetricHistory,
  PermissionCode,
  type ServerMetricSnapshot,
} from '@sms/shared-types';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { UuidParam } from '../../common/decorators/uuid-param.decorator';
import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';

import { MetricHistoryQueryDto } from './dto/metric-history-query.dto';
import { MetricsQueryService } from './metrics-query.service';

@Controller('servers/:serverId')
export class MonitoringController {
  constructor(private readonly metricsQuery: MetricsQueryService) {}

  /** null khi chưa có lần thu thập nào (vừa khởi động / server đang offline). */
  @Permissions(PermissionCode.SERVER_MONITOR)
  @Get('metrics/latest')
  latest(
    @UuidParam('serverId') serverId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ServerMetricSnapshot | null> {
    return this.metricsQuery.latest(actor, serverId);
  }

  @Permissions(PermissionCode.SERVER_MONITOR)
  @Get('metrics/history')
  history(
    @UuidParam('serverId') serverId: string,
    @Query() query: MetricHistoryQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<MetricHistory> {
    return this.metricsQuery.history(actor, serverId, query.range);
  }

  /** Thông tin cá nhân (ai đang dùng bao nhiêu) → cần thêm USER_VIEW. */
  @Permissions(PermissionCode.SERVER_MONITOR, PermissionCode.USER_VIEW)
  @Get('active-users')
  activeUsers(
    @UuidParam('serverId') serverId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ActiveUsersSnapshot | null> {
    return this.metricsQuery.activeUsers(actor, serverId);
  }
}
