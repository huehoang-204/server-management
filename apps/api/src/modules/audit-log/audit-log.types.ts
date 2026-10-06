import { type RequestMeta } from '../../common/types/request-meta.type';
import { type AuditAction, type AuditStatus } from '../../generated/prisma/client';

/** Ai thực hiện hành động: user đã xác thực, hệ thống (job/scheduler), hoặc người chưa xác thực. */
export type AuditActor =
  | { type: 'USER'; id: string; username: string }
  | { type: 'SYSTEM' }
  | { type: 'ANONYMOUS'; attemptedUsername?: string };

export interface AuditTarget {
  type: string;
  id: string;
}

export interface AuditEntry {
  action: AuditAction;
  status: AuditStatus;
  actor: AuditActor;
  target?: AuditTarget;
  serverId?: string;
  requestMeta?: RequestMeta;
  metadata?: Record<string, unknown>;
}
