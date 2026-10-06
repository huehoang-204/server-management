import { Injectable } from '@nestjs/common';
import { ErrorCode, ServerConnectionType, type ServerDetail } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';
import { type ActionContext } from '../../common/types/action-context.type';
import { AuditAction, AuditStatus, ServerStatus } from '../../generated/prisma/client';
import { ServerConnectionPool } from '../../infrastructure/server-connection/server-connection.pool';
import { AuditLogService } from '../audit-log/audit-log.service';

import { type CreateServerDto } from './dto/create-server.dto';
import { type UpdateServerDto } from './dto/update-server.dto';
import { ServerCredentialService } from './server-credential.service';
import { toServerDetail } from './server.mapper';
import {
  assertServerActive,
  assertSupportedConnection,
  assertUsesSshCredential,
} from './server.policy';
import { ServersQueryService } from './servers-query.service';
import { type ServerWithCredentialMetadata, ServersRepository } from './servers.repository';

const SERVER_TARGET = 'SERVER';
const DEFAULT_SSH_PORT = 22;
const MANAGER_VIEW = { includeConnectionDetails: true };

@Injectable()
export class ServerAdministrationService {
  constructor(
    private readonly servers: ServersRepository,
    private readonly serversQuery: ServersQueryService,
    private readonly credentials: ServerCredentialService,
    private readonly connectionPool: ServerConnectionPool,
    private readonly auditLog: AuditLogService,
  ) {}

  async create(request: CreateServerDto, context: ActionContext): Promise<ServerDetail> {
    const isLocal = request.connectionType === ServerConnectionType.LOCAL;
    assertSupportedConnection({
      connectionType: request.connectionType,
      sshUsername: request.sshUsername ?? null,
    });
    await this.assertNameAvailable(request.name);
    if (isLocal && (await this.servers.existsActiveLocal())) {
      throw new DomainException(ErrorCode.CONFLICT, 'Chỉ có một server LOCAL (máy chạy backend)');
    }

    const created = await this.servers.create({
      name: request.name,
      hostname: request.hostname,
      ipAddress: request.ipAddress ?? null,
      connectionType: request.connectionType,
      sshPort: request.sshPort ?? DEFAULT_SSH_PORT,
      // LOCAL chạy bằng quyền tiến trình API → không có user SSH / host key.
      sshUsername: isLocal ? null : (request.sshUsername ?? null),
      hostKeyFingerprint: isLocal ? null : (request.hostKeyFingerprint ?? null),
      description: request.description ?? null,
      location: request.location ?? null,
      monitoringEnabled: request.monitoringEnabled ?? true,
    });
    await this.audit(AuditAction.CREATE_SERVER, created, context, {
      name: created.name,
      connectionType: created.connectionType,
      hostKeyProvided: Boolean(request.hostKeyFingerprint),
    });
    return toServerDetail(created, MANAGER_VIEW);
  }

  async update(
    serverId: string,
    request: UpdateServerDto,
    context: ActionContext,
  ): Promise<ServerDetail> {
    const server = await this.serversQuery.findOrThrow(serverId);
    assertServerActive(server);
    if (request.name && request.name !== server.name)
      await this.assertNameAvailable(request.name, server.id);
    const isLocal = server.connectionType === ServerConnectionType.LOCAL;
    assertSupportedConnection({
      connectionType: server.connectionType,
      sshUsername: request.sshUsername ?? server.sshUsername,
    });

    const updated = await this.servers.update(server.id, {
      name: request.name,
      hostname: request.hostname,
      ipAddress: request.ipAddress,
      sshPort: request.sshPort,
      sshUsername: isLocal ? undefined : request.sshUsername,
      hostKeyFingerprint: isLocal ? undefined : request.hostKeyFingerprint,
      description: request.description,
      location: request.location,
      monitoringEnabled: request.monitoringEnabled,
    });
    await this.connectionPool.release(server.id);
    await this.audit(AuditAction.UPDATE_SERVER, updated, context, {
      changedFields: Object.keys(request).filter(
        (field) => request[field as keyof UpdateServerDto] !== undefined,
      ),
    });
    return toServerDetail(updated, MANAGER_VIEW);
  }

  async generateKey(serverId: string, context: ActionContext): Promise<ServerDetail> {
    const server = await this.loadForCredentialChange(serverId);
    const material = await this.credentials.generate(server.id);
    return this.afterCredentialChange(server, context, {
      method: 'GENERATED',
      fingerprint: material.fingerprint,
    });
  }

  async uploadKey(
    serverId: string,
    privateKey: string,
    passphrase: string | null,
    context: ActionContext,
  ): Promise<ServerDetail> {
    const server = await this.loadForCredentialChange(serverId);
    const material = await this.credentials.upload(server.id, privateKey, passphrase);
    return this.afterCredentialChange(server, context, {
      method: 'UPLOADED',
      fingerprint: material.fingerprint,
    });
  }

  /** Dùng khi server được cài lại OS (host key đổi). Lần kết nối sau sẽ ghi nhận host key mới. */
  async resetHostKey(serverId: string, context: ActionContext): Promise<ServerDetail> {
    const server = await this.serversQuery.findOrThrow(serverId);
    assertServerActive(server);
    assertUsesSshCredential(server);
    const updated = await this.servers.update(server.id, { hostKeyFingerprint: null });
    await this.connectionPool.release(server.id);
    await this.audit(AuditAction.UPDATE_SERVER, updated, context, {
      hostKeyReset: true,
      previousFingerprint: server.hostKeyFingerprint,
    });
    return toServerDetail(updated, MANAGER_VIEW);
  }

  /** Ngừng sử dụng: giữ lịch sử, tắt giám sát, xoá SSH key khỏi DB. Không xoá dữ liệu trên server. */
  async decommission(serverId: string, context: ActionContext): Promise<ServerDetail> {
    const server = await this.serversQuery.findOrThrow(serverId);
    assertServerActive(server);
    await this.connectionPool.release(server.id);
    await this.servers.deleteCredential(server.id);
    const updated = await this.servers.update(server.id, {
      status: ServerStatus.DECOMMISSIONED,
      monitoringEnabled: false,
    });
    await this.audit(AuditAction.DECOMMISSION_SERVER, updated, context, { name: server.name });
    return toServerDetail(updated, MANAGER_VIEW);
  }

  private async loadForCredentialChange(serverId: string): Promise<ServerWithCredentialMetadata> {
    const server = await this.serversQuery.findOrThrow(serverId);
    assertServerActive(server);
    assertUsesSshCredential(server);
    return server;
  }

  private async afterCredentialChange(
    server: ServerWithCredentialMetadata,
    context: ActionContext,
    metadata: Record<string, unknown>,
  ): Promise<ServerDetail> {
    await this.connectionPool.release(server.id);
    await this.audit(AuditAction.UPDATE_SERVER_CREDENTIAL, server, context, metadata);
    return toServerDetail(await this.serversQuery.findOrThrow(server.id), MANAGER_VIEW);
  }

  private async assertNameAvailable(name: string, excludeServerId?: string): Promise<void> {
    if (await this.servers.existsByName(name, excludeServerId)) {
      throw new DomainException(ErrorCode.SERVER_NAME_TAKEN);
    }
  }

  private audit(
    action: AuditAction,
    server: ServerWithCredentialMetadata,
    context: ActionContext,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    return this.auditLog.record({
      action,
      status: AuditStatus.SUCCESS,
      actor: { type: 'USER', id: context.actor.id, username: context.actor.username },
      target: { type: SERVER_TARGET, id: server.id },
      serverId: server.id,
      requestMeta: context.meta,
      metadata,
    });
  }
}
