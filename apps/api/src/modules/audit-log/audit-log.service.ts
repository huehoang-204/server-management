import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { DomainException } from '../../common/exceptions/domain.exception';
import { ActorType, AuditStatus, type Prisma } from '../../generated/prisma/client';

import { AuditLogRepository } from './audit-log.repository';
import { type AuditActor, type AuditEntry } from './audit-log.types';
import { sanitizeAuditMetadata } from './audit-metadata.sanitizer';

/**
 * Ghi audit log (append-only). Lỗi ghi log không làm hỏng nghiệp vụ chính
 * nhưng luôn được log ở mức error để vận hành phát hiện.
 */
/** Khớp độ dài cột AuditLog.actorUsername. */
const USERNAME_MAX_LENGTH = 64;

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(private readonly repository: AuditLogRepository) {}

  async record(entry: AuditEntry): Promise<void> {
    try {
      await this.repository.create(this.toRecord(entry));
    } catch (error) {
      this.logger.error(
        `Không ghi được audit log ${entry.action}/${entry.status}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  /**
   * Nghiệp vụ từ chối vì vi phạm quy tắc phân quyền (403) → ghi DENIED kèm lý do.
   * Lỗi khác (validation, not found...) không ghi. Không nuốt lỗi — caller vẫn throw tiếp.
   */
  async recordIfForbidden(error: unknown, entry: Omit<AuditEntry, 'status'>): Promise<void> {
    if (!(error instanceof DomainException) || error.getStatus() !== HttpStatus.FORBIDDEN) return;
    await this.record({
      ...entry,
      status: AuditStatus.DENIED,
      metadata: { ...entry.metadata, reason: error.message },
    });
  }

  private toActorColumns(
    actor: AuditActor,
  ): Pick<Prisma.AuditLogUncheckedCreateInput, 'actorType' | 'actorId' | 'actorUsername'> {
    switch (actor.type) {
      case 'USER':
        return { actorType: ActorType.USER, actorId: actor.id, actorUsername: actor.username };
      case 'SYSTEM':
        return { actorType: ActorType.SYSTEM, actorId: null, actorUsername: null };
      case 'ANONYMOUS':
        return {
          actorType: ActorType.ANONYMOUS,
          actorId: null,
          actorUsername: actor.attemptedUsername?.slice(0, USERNAME_MAX_LENGTH) ?? null,
        };
    }
  }

  private toRecord(entry: AuditEntry): Prisma.AuditLogUncheckedCreateInput {
    return {
      action: entry.action,
      status: entry.status,
      ...this.toActorColumns(entry.actor),
      targetType: entry.target?.type ?? null,
      targetId: entry.target?.id ?? null,
      serverId: entry.serverId ?? null,
      ipAddress: entry.requestMeta?.ipAddress ?? null,
      userAgent: entry.requestMeta?.userAgent ?? null,
      metadata: entry.metadata ? sanitizeAuditMetadata(entry.metadata) : undefined,
    };
  }
}
