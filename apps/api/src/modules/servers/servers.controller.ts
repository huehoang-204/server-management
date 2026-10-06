import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  PermissionCode,
  type ServerDetail,
  type ServerHealthResult,
  type ServerSummary,
} from '@sms/shared-types';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { RequestMeta } from '../../common/decorators/request-meta.decorator';
import { UuidParam } from '../../common/decorators/uuid-param.decorator';
import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { type RequestMeta as RequestMetaValue } from '../../common/types/request-meta.type';

import { CreateServerDto } from './dto/create-server.dto';
import { ListServersQueryDto } from './dto/list-servers-query.dto';
import { UpdateServerDto } from './dto/update-server.dto';
import { UploadServerKeyDto } from './dto/upload-server-key.dto';
import { ServerAdministrationService } from './server-administration.service';
import { ServerHealthService } from './server-health.service';
import { ServersQueryService } from './servers-query.service';

/** Health check mở kết nối SSH thật → giới hạn để không bị lạm dụng quét mạng. */
const HEALTH_CHECK_THROTTLE = { default: { limit: 20, ttl: 60_000 } };

@Controller('servers')
export class ServersController {
  constructor(
    private readonly serversQuery: ServersQueryService,
    private readonly serverAdministration: ServerAdministrationService,
    private readonly serverHealth: ServerHealthService,
  ) {}

  @Permissions(PermissionCode.SERVER_VIEW)
  @Get()
  list(
    @CurrentUser() actor: AuthenticatedUser,
    @Query() query: ListServersQueryDto,
  ): Promise<ServerSummary[]> {
    return this.serversQuery.list(actor, query);
  }

  @Permissions(PermissionCode.SERVER_VIEW)
  @Get(':serverId')
  get(
    @UuidParam('serverId') serverId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ServerDetail> {
    return this.serversQuery.get(actor, serverId);
  }

  @Permissions(PermissionCode.SERVER_MANAGE)
  @Post()
  create(
    @Body() request: CreateServerDto,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<ServerDetail> {
    return this.serverAdministration.create(request, { actor, meta });
  }

  @Permissions(PermissionCode.SERVER_MANAGE)
  @Patch(':serverId')
  update(
    @UuidParam('serverId') serverId: string,
    @Body() request: UpdateServerDto,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<ServerDetail> {
    return this.serverAdministration.update(serverId, request, { actor, meta });
  }

  /** Sinh cặp khoá trên backend, trả public key để cài vào authorized_keys. Khuyến nghị dùng cách này. */
  @Permissions(PermissionCode.SERVER_MANAGE)
  @Post(':serverId/credential/generate')
  @HttpCode(HttpStatus.OK)
  generateKey(
    @UuidParam('serverId') serverId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<ServerDetail> {
    return this.serverAdministration.generateKey(serverId, { actor, meta });
  }

  /** Write-only: không có endpoint nào đọc lại private key. */
  @Permissions(PermissionCode.SERVER_MANAGE)
  @Put(':serverId/credential')
  uploadKey(
    @UuidParam('serverId') serverId: string,
    @Body() request: UploadServerKeyDto,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<ServerDetail> {
    return this.serverAdministration.uploadKey(
      serverId,
      request.privateKey,
      request.passphrase ?? null,
      {
        actor,
        meta,
      },
    );
  }

  @Permissions(PermissionCode.SERVER_MANAGE)
  @Post(':serverId/host-key/reset')
  @HttpCode(HttpStatus.OK)
  resetHostKey(
    @UuidParam('serverId') serverId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<ServerDetail> {
    return this.serverAdministration.resetHostKey(serverId, { actor, meta });
  }

  @Permissions(PermissionCode.SERVER_MANAGE)
  @Throttle(HEALTH_CHECK_THROTTLE)
  @Post(':serverId/health-check')
  @HttpCode(HttpStatus.OK)
  healthCheck(
    @UuidParam('serverId') serverId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<ServerHealthResult> {
    return this.serverHealth.check(serverId, { actor, meta });
  }

  @Permissions(PermissionCode.SERVER_MANAGE)
  @Post(':serverId/decommission')
  @HttpCode(HttpStatus.OK)
  decommission(
    @UuidParam('serverId') serverId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<ServerDetail> {
    return this.serverAdministration.decommission(serverId, { actor, meta });
  }
}
