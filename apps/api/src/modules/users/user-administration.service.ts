import { randomBytes } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import {
  type CreateUserResult,
  ErrorCode,
  type PasswordSetupLink,
  RoleCode,
  type UserSummary,
} from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';
import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { type RequestMeta } from '../../common/types/request-meta.type';
import { AuditAction, AuditStatus, Prisma } from '../../generated/prisma/client';
import { AuditLogService } from '../audit-log/audit-log.service';
import { PasswordHasherService } from '../auth/password-hasher.service';
import { PasswordResetService } from '../auth/password-reset.service';
import { SessionService } from '../auth/session.service';
import { PermissionCacheService } from '../permissions/permission-cache.service';
import { RolesRepository } from '../roles/roles.repository';

import { type ChangeUserRoleDto } from './dto/change-user-role.dto';
import { type CreateUserDto } from './dto/create-user.dto';
import { type UpdateUserDto } from './dto/update-user.dto';
import {
  assertCanAdministerUser,
  assertCanAssignRole,
  assertCanEditProfile,
  assertKeepsActiveSuperAdmin,
  type PolicyActor,
  type PolicyRole,
  resolveStatusTransition,
  type StatusAction,
} from './user-admin.policy';
import { toUserSummary } from './user.mapper';
import { UsersQueryService } from './users-query.service';
import { type UserWithRole, UsersRepository } from './users.repository';

const USER_TARGET = 'USER';
/** Mật khẩu ngẫu nhiên không ai biết — user tự đặt mật khẩu qua link. */
const UNUSABLE_PASSWORD_BYTES = 32;

const STATUS_AUDIT_ACTIONS: Record<StatusAction, AuditAction> = {
  disable: AuditAction.DISABLE_USER,
  enable: AuditAction.ENABLE_USER,
  archive: AuditAction.ARCHIVE_USER,
};

interface ActionContext {
  actor: AuthenticatedUser;
  meta: RequestMeta;
}

@Injectable()
export class UserAdministrationService {
  constructor(
    private readonly users: UsersRepository,
    private readonly usersQuery: UsersQueryService,
    private readonly roles: RolesRepository,
    private readonly permissionCache: PermissionCacheService,
    private readonly passwordHasher: PasswordHasherService,
    private readonly passwordReset: PasswordResetService,
    private readonly sessions: SessionService,
    private readonly auditLog: AuditLogService,
  ) {}

  create(request: CreateUserDto, context: ActionContext): Promise<CreateUserResult> {
    return this.withDenialAudit(AuditAction.CREATE_USER, undefined, context, () =>
      this.performCreate(request, context),
    );
  }

  update(userId: string, request: UpdateUserDto, context: ActionContext): Promise<UserSummary> {
    return this.withDenialAudit(AuditAction.UPDATE_USER, userId, context, () =>
      this.performUpdate(userId, request, context),
    );
  }

  changeRole(
    userId: string,
    request: ChangeUserRoleDto,
    context: ActionContext,
  ): Promise<UserSummary> {
    return this.withDenialAudit(AuditAction.CHANGE_ROLE, userId, context, () =>
      this.performChangeRole(userId, request, context),
    );
  }

  changeStatus(userId: string, action: StatusAction, context: ActionContext): Promise<UserSummary> {
    return this.withDenialAudit(STATUS_AUDIT_ACTIONS[action], userId, context, () =>
      this.performChangeStatus(userId, action, context),
    );
  }

  issuePasswordReset(userId: string, context: ActionContext): Promise<PasswordSetupLink> {
    return this.withDenialAudit(AuditAction.PASSWORD_RESET_REQUESTED, userId, context, () =>
      this.performIssuePasswordReset(userId, context),
    );
  }

  private async performCreate(
    request: CreateUserDto,
    context: ActionContext,
  ): Promise<CreateUserResult> {
    assertCanAssignRole(
      await this.toPolicyActor(context.actor),
      await this.loadRole(request.roleId),
    );
    await this.assertUsernameAvailable(request.username);
    await this.assertEmailAvailable(request.email);

    const created = await this.withUniqueConflictMapping(async () =>
      this.users.create({
        username: request.username,
        fullName: request.fullName,
        email: request.email,
        roleId: request.roleId,
        passwordHash: await this.passwordHasher.hash(
          randomBytes(UNUSABLE_PASSWORD_BYTES).toString('base64url'),
        ),
      }),
    );
    const passwordSetup = await this.passwordReset.issue(created.id, context.actor.id);
    await this.audit(AuditAction.CREATE_USER, created, context, {
      username: created.username,
      roleCode: created.role.code,
    });
    return { user: toUserSummary(created), passwordSetup };
  }

  private async performUpdate(
    userId: string,
    request: UpdateUserDto,
    context: ActionContext,
  ): Promise<UserSummary> {
    const target = await this.usersQuery.findOrThrow(userId);
    assertCanEditProfile(await this.toPolicyActor(context.actor), this.toPolicyTarget(target));
    if (request.email && request.email !== target.email) {
      await this.assertEmailAvailable(request.email, target.id);
    }

    const updated = await this.withUniqueConflictMapping(() =>
      this.users.update(target.id, { fullName: request.fullName, email: request.email }),
    );
    const changedFields = (['fullName', 'email'] as const).filter(
      (field) => request[field] !== undefined && request[field] !== target[field],
    );
    await this.audit(AuditAction.UPDATE_USER, updated, context, { changedFields });
    return toUserSummary(updated);
  }

  private async performChangeRole(
    userId: string,
    request: ChangeUserRoleDto,
    context: ActionContext,
  ): Promise<UserSummary> {
    const target = await this.usersQuery.findOrThrow(userId);
    const actor = await this.toPolicyActor(context.actor);
    assertCanAdministerUser(actor, this.toPolicyTarget(target));
    const newRole = await this.loadRole(request.roleId);
    assertCanAssignRole(actor, newRole);
    if (newRole.code === target.role.code) return toUserSummary(target);
    await this.assertNotRemovingLastSuperAdmin(target);

    // JwtAuthGuard tải lại role mỗi request nên quyền mới có hiệu lực ngay.
    const updated = await this.users.update(target.id, { roleId: request.roleId });
    await this.audit(AuditAction.CHANGE_ROLE, updated, context, {
      fromRole: target.role.code,
      toRole: updated.role.code,
    });
    return toUserSummary(updated);
  }

  private async performChangeStatus(
    userId: string,
    action: StatusAction,
    context: ActionContext,
  ): Promise<UserSummary> {
    const target = await this.usersQuery.findOrThrow(userId);
    assertCanAdministerUser(await this.toPolicyActor(context.actor), this.toPolicyTarget(target));
    const nextStatus = resolveStatusTransition(target.status, action);
    if (action !== 'enable') await this.assertNotRemovingLastSuperAdmin(target);

    const updated = await this.users.updateStatus(
      target.id,
      nextStatus,
      action === 'archive' ? new Date() : null,
    );
    if (action !== 'enable') await this.sessions.revokeAllForUser(target.id);
    await this.audit(STATUS_AUDIT_ACTIONS[action], updated, context, {
      fromStatus: target.status,
      toStatus: nextStatus,
    });
    return toUserSummary(updated);
  }

  private async performIssuePasswordReset(
    userId: string,
    context: ActionContext,
  ): Promise<PasswordSetupLink> {
    const target = await this.usersQuery.findOrThrow(userId);
    assertCanAdministerUser(await this.toPolicyActor(context.actor), this.toPolicyTarget(target));
    if (target.status !== 'ACTIVE') {
      throw new DomainException(
        ErrorCode.INVALID_STATE_TRANSITION,
        'Chỉ tạo link đặt mật khẩu cho user đang hoạt động',
      );
    }
    const link = await this.passwordReset.issue(target.id, context.actor.id);
    await this.audit(AuditAction.PASSWORD_RESET_REQUESTED, target, context, {
      expiresAt: link.expiresAt,
    });
    return link;
  }

  private async withDenialAudit<T>(
    action: AuditAction,
    targetUserId: string | undefined,
    context: ActionContext,
    work: () => Promise<T>,
  ): Promise<T> {
    try {
      return await work();
    } catch (error) {
      await this.auditLog.recordIfForbidden(error, {
        action,
        actor: { type: 'USER', id: context.actor.id, username: context.actor.username },
        target: targetUserId ? { type: USER_TARGET, id: targetUserId } : undefined,
        requestMeta: context.meta,
      });
      throw error;
    }
  }

  private async toPolicyActor(actor: AuthenticatedUser): Promise<PolicyActor> {
    return {
      id: actor.id,
      roleCode: actor.roleCode,
      permissions: await this.permissionCache.getForRole(actor.roleId),
    };
  }

  private toPolicyTarget(user: UserWithRole): { id: string; roleCode: string } {
    return { id: user.id, roleCode: user.role.code };
  }

  private async loadRole(roleId: string): Promise<PolicyRole> {
    const role = await this.roles.findById(roleId);
    if (!role) throw new DomainException(ErrorCode.ROLE_NOT_FOUND);
    return { code: role.code, permissionCodes: await this.permissionCache.getForRole(role.id) };
  }

  private async assertNotRemovingLastSuperAdmin(target: UserWithRole): Promise<void> {
    if (target.role.code !== RoleCode.SUPER_ADMIN) return;
    assertKeepsActiveSuperAdmin(
      { ...this.toPolicyTarget(target), status: target.status },
      await this.users.countActiveByRoleCode(RoleCode.SUPER_ADMIN),
    );
  }

  private async assertUsernameAvailable(username: string): Promise<void> {
    if (await this.users.existsByUsername(username)) {
      throw new DomainException(ErrorCode.USERNAME_TAKEN);
    }
  }

  private async assertEmailAvailable(email: string, excludeUserId?: string): Promise<void> {
    if (await this.users.existsByEmail(email, excludeUserId)) {
      throw new DomainException(ErrorCode.EMAIL_TAKEN);
    }
  }

  /** Phòng race giữa bước kiểm tra trùng và bước ghi. */
  private async withUniqueConflictMapping<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new DomainException(ErrorCode.CONFLICT, 'Username hoặc email đã được sử dụng');
      }
      throw error;
    }
  }

  private audit(
    action: AuditAction,
    target: UserWithRole,
    context: ActionContext,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    return this.auditLog.record({
      action,
      status: AuditStatus.SUCCESS,
      actor: { type: 'USER', id: context.actor.id, username: context.actor.username },
      target: { type: USER_TARGET, id: target.id },
      requestMeta: context.meta,
      metadata,
    });
  }
}
