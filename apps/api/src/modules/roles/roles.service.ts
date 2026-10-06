import { Injectable } from '@nestjs/common';
import { ErrorCode, type RoleSummary } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';
import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { type RequestMeta } from '../../common/types/request-meta.type';
import { AuditAction, AuditStatus } from '../../generated/prisma/client';
import { AuditLogService } from '../audit-log/audit-log.service';
import { PermissionCacheService } from '../permissions/permission-cache.service';
import { PermissionsRepository } from '../permissions/permissions.repository';

import { type UpdateRolePermissionsDto } from './dto/update-role-permissions.dto';
import { evaluateRolePermissionChange } from './role-permission.policy';
import { toRoleSummary } from './role.mapper';
import { type RoleWithPermissions, RolesRepository } from './roles.repository';

@Injectable()
export class RolesService {
  constructor(
    private readonly roles: RolesRepository,
    private readonly permissions: PermissionsRepository,
    private readonly permissionCache: PermissionCacheService,
    private readonly auditLog: AuditLogService,
  ) {}

  async list(): Promise<RoleSummary[]> {
    return (await this.roles.findAllWithPermissions()).map(toRoleSummary);
  }

  async get(roleId: string): Promise<RoleSummary> {
    return toRoleSummary(await this.findOrThrow(roleId));
  }

  async updatePermissions(
    roleId: string,
    request: UpdateRolePermissionsDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<RoleSummary> {
    try {
      return await this.applyPermissionChange(roleId, request, actor, meta);
    } catch (error) {
      await this.auditLog.recordIfForbidden(error, {
        action: AuditAction.CHANGE_PERMISSION,
        actor: { type: 'USER', id: actor.id, username: actor.username },
        target: { type: 'ROLE', id: roleId },
        requestMeta: meta,
        metadata: { requestedPermissions: request.permissionCodes },
      });
      throw error;
    }
  }

  private async applyPermissionChange(
    roleId: string,
    request: UpdateRolePermissionsDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<RoleSummary> {
    const role = await this.findOrThrow(roleId);
    const diff = evaluateRolePermissionChange({
      actorRoleId: actor.roleId,
      actorPermissions: await this.permissionCache.getForRole(actor.roleId),
      role,
      currentCodes: toRoleSummary(role).permissionCodes,
      requestedCodes: request.permissionCodes,
    });

    const permissionRows = await this.permissions.findByCodes(request.permissionCodes);
    if (permissionRows.length !== request.permissionCodes.length) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Có permission chưa được seed vào DB');
    }

    await this.roles.replacePermissions(
      role.id,
      permissionRows.map((permission) => permission.id),
      actor.id,
    );
    this.permissionCache.invalidate(role.id);
    await this.auditLog.record({
      action: AuditAction.CHANGE_PERMISSION,
      status: AuditStatus.SUCCESS,
      actor: { type: 'USER', id: actor.id, username: actor.username },
      target: { type: 'ROLE', id: role.id },
      requestMeta: meta,
      metadata: { roleCode: role.code, added: diff.added, removed: diff.removed },
    });
    return this.get(role.id);
  }

  private async findOrThrow(roleId: string): Promise<RoleWithPermissions> {
    const role = await this.roles.findByIdWithPermissions(roleId);
    if (!role) throw new DomainException(ErrorCode.ROLE_NOT_FOUND);
    return role;
  }
}
