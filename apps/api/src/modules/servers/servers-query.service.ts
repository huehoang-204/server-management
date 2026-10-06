import { Injectable } from '@nestjs/common';
import {
  ErrorCode,
  PermissionCode,
  type ServerDetail,
  type ServerSummary,
} from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';
import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { type Prisma, ServerStatus } from '../../generated/prisma/client';
import { PermissionCacheService } from '../permissions/permission-cache.service';

import { type ListServersQueryDto } from './dto/list-servers-query.dto';
import { toServerDetail, toServerSummary } from './server.mapper';
import { type ServerWithCredentialMetadata, ServersRepository } from './servers.repository';

/**
 * Data scope: người có SERVER_MANAGE thấy mọi server; người khác chỉ thấy server
 * mình được cấp quyền truy cập (ServerAccess ACTIVE — Phase 8).
 */
@Injectable()
export class ServersQueryService {
  constructor(
    private readonly servers: ServersRepository,
    private readonly permissionCache: PermissionCacheService,
  ) {}

  async list(actor: AuthenticatedUser, query: ListServersQueryDto): Promise<ServerSummary[]> {
    const canManage = await this.canManage(actor);
    const where: Prisma.ServerWhereInput = canManage
      ? query.includeDecommissioned
        ? {}
        : { status: { not: ServerStatus.DECOMMISSIONED } }
      : this.accessibleBy(actor);
    return (await this.servers.findMany(where)).map(toServerSummary);
  }

  async get(actor: AuthenticatedUser, serverId: string): Promise<ServerDetail> {
    const canManage = await this.canManage(actor);
    const server = canManage
      ? await this.servers.findById(serverId)
      : await this.servers.findFirst({ id: serverId, ...this.accessibleBy(actor) });
    // Không có quyền xem = không tồn tại (không tiết lộ server có thật hay không).
    if (!server) throw new DomainException(ErrorCode.SERVER_NOT_FOUND);
    return toServerDetail(server, { includeConnectionDetails: canManage });
  }

  /** Server cần thu thập số liệu: đang bật giám sát và chưa ngừng sử dụng. */
  listMonitored(): Promise<ServerWithCredentialMetadata[]> {
    return this.servers.findMany({
      monitoringEnabled: true,
      status: { not: ServerStatus.DECOMMISSIONED },
    });
  }

  async findOrThrow(serverId: string): Promise<ServerWithCredentialMetadata> {
    const server = await this.servers.findById(serverId);
    if (!server) throw new DomainException(ErrorCode.SERVER_NOT_FOUND);
    return server;
  }

  async canManage(actor: AuthenticatedUser): Promise<boolean> {
    return (await this.permissionCache.getForRole(actor.roleId)).has(PermissionCode.SERVER_MANAGE);
  }

  private accessibleBy(actor: AuthenticatedUser): Prisma.ServerWhereInput {
    return {
      status: { not: ServerStatus.DECOMMISSIONED },
      accesses: { some: { userId: actor.id, status: 'ACTIVE' } },
    };
  }
}
