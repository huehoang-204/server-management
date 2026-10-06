import { Injectable, Logger } from '@nestjs/common';
import { type ServerHealthErrorCode, type ServerHealthResult } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';
import { type ActionContext } from '../../common/types/action-context.type';
import { AuditAction, AuditStatus, ServerStatus } from '../../generated/prisma/client';
import { systemInfoOperation } from '../../infrastructure/linux/operations/system-info.operation';
import { type SystemInfoSnapshot } from '../../infrastructure/linux/parsers/system-info.parser';
import {
  ServerConnectionError,
  type ServerConnectionErrorKind,
} from '../../infrastructure/server-connection/server-connection.error';
import { ServerConnectionPool } from '../../infrastructure/server-connection/server-connection.pool';
import { AuditLogService } from '../audit-log/audit-log.service';

import { ServerCredentialService } from './server-credential.service';
import { toServerDetail } from './server.mapper';
import { assertServerActive } from './server.policy';
import { ServersQueryService } from './servers-query.service';
import { type ServerWithCredentialMetadata, ServersRepository } from './servers.repository';

const ERROR_CODE_BY_KIND: Record<ServerConnectionErrorKind, ServerHealthErrorCode> = {
  UNREACHABLE: 'SERVER_UNREACHABLE',
  TIMEOUT: 'SERVER_UNREACHABLE',
  AUTH_FAILED: 'SERVER_AUTH_FAILED',
  HOST_KEY_MISMATCH: 'HOST_KEY_MISMATCH',
  OPERATION_NOT_ALLOWED: 'SERVER_OPERATION_FAILED',
  COMMAND_FAILED: 'SERVER_OPERATION_FAILED',
  OUTPUT_TOO_LARGE: 'SERVER_OPERATION_FAILED',
};

interface CheckOutcome {
  latencyMs: number;
  observedFingerprint: string | null;
  systemInfo: SystemInfoSnapshot;
}

/**
 * Kiểm tra kết nối + cập nhật thông tin hệ thống. Lỗi kết nối KHÔNG ném exception —
 * trả về `reachable: false` kèm mã lỗi để UI hiển thị (lỗi kết nối là kết quả kiểm tra hợp lệ).
 */
@Injectable()
export class ServerHealthService {
  private readonly logger = new Logger(ServerHealthService.name);

  constructor(
    private readonly servers: ServersRepository,
    private readonly serversQuery: ServersQueryService,
    private readonly credentials: ServerCredentialService,
    private readonly connectionPool: ServerConnectionPool,
    private readonly auditLog: AuditLogService,
  ) {}

  async check(serverId: string, context: ActionContext): Promise<ServerHealthResult> {
    const server = await this.serversQuery.findOrThrow(serverId);
    assertServerActive(server);
    const checkedAt = new Date();

    try {
      const outcome = await this.runCheck(server);
      const hostKeyPinned =
        server.hostKeyFingerprint === null && outcome.observedFingerprint !== null;
      const updated = await this.servers.update(server.id, {
        status: ServerStatus.ONLINE,
        lastSeenAt: checkedAt,
        consecutiveFailures: 0,
        ...this.toServerFields(outcome.systemInfo, checkedAt),
        ...(hostKeyPinned ? { hostKeyFingerprint: outcome.observedFingerprint } : {}),
      });
      if (hostKeyPinned)
        await this.auditHostKeyPinned(updated, outcome.observedFingerprint, context);
      return this.result(updated, checkedAt, { latencyMs: outcome.latencyMs, hostKeyPinned });
    } catch (error) {
      const failure = this.toFailure(error, server);
      const updated = await this.servers.update(server.id, {
        status: ServerStatus.OFFLINE,
        consecutiveFailures: { increment: 1 },
      });
      return this.result(updated, checkedAt, { error: failure });
    }
  }

  private async runCheck(server: ServerWithCredentialMetadata): Promise<CheckOutcome> {
    const target = await this.credentials.buildConnectionTarget(server);
    const connection = await this.connectionPool.acquire(target);
    try {
      const health = await connection.healthCheck();
      const systemInfo = await connection.executeAllowedOperation(systemInfoOperation, undefined);
      return {
        latencyMs: health.latencyMs,
        observedFingerprint: health.observedHostKeyFingerprint,
        systemInfo,
      };
    } catch (error) {
      // Kết nối lỗi → bỏ khỏi pool, lần sau mở mới.
      await this.connectionPool.release(server.id);
      throw error;
    }
  }

  private toServerFields(info: SystemInfoSnapshot, checkedAt: Date) {
    return {
      osName: info.osName,
      osVersion: info.osVersion,
      kernelVersion: info.kernelVersion,
      cpuCores: info.cpuCores,
      totalMemoryBytes: info.totalMemoryBytes === null ? null : BigInt(info.totalMemoryBytes),
      bootedAt:
        info.uptimeSeconds === null
          ? null
          : new Date(checkedAt.getTime() - info.uptimeSeconds * 1000),
    };
  }

  private toFailure(
    error: unknown,
    server: ServerWithCredentialMetadata,
  ): { code: ServerHealthErrorCode; message: string } {
    if (error instanceof ServerConnectionError) {
      this.logger.warn(
        `Health check ${server.name}: ${error.kind} ${error.message} ${error.detail ?? ''}`,
      );
      return { code: ERROR_CODE_BY_KIND[error.kind], message: error.message };
    }
    if (error instanceof DomainException && error.code === 'SERVER_CREDENTIAL_MISSING') {
      return { code: 'SERVER_CREDENTIAL_MISSING', message: error.message };
    }
    throw error;
  }

  private result(
    server: ServerWithCredentialMetadata,
    checkedAt: Date,
    outcome: {
      latencyMs?: number;
      hostKeyPinned?: boolean;
      error?: { code: ServerHealthErrorCode; message: string };
    },
  ): ServerHealthResult {
    return {
      reachable: !outcome.error,
      checkedAt: checkedAt.toISOString(),
      latencyMs: outcome.latencyMs ?? null,
      error: outcome.error ?? null,
      hostKeyPinned: outcome.hostKeyPinned ?? false,
      server: toServerDetail(server, { includeConnectionDetails: true }),
    };
  }

  private auditHostKeyPinned(
    server: ServerWithCredentialMetadata,
    fingerprint: string | null,
    context: ActionContext,
  ): Promise<void> {
    return this.auditLog.record({
      action: AuditAction.UPDATE_SERVER,
      status: AuditStatus.SUCCESS,
      actor: { type: 'USER', id: context.actor.id, username: context.actor.username },
      target: { type: 'SERVER', id: server.id },
      serverId: server.id,
      requestMeta: context.meta,
      metadata: { hostKeyPinned: fingerprint, trustOnFirstUse: true },
    });
  }
}
