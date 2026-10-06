import { type CanActivate, type ExecutionContext, Injectable, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode, type PermissionCode } from '@sms/shared-types';

import {
  ANY_AUTHENTICATED_KEY,
  IS_PUBLIC_KEY,
  REQUIRED_PERMISSIONS_KEY,
  REQUIRED_ROLES_KEY,
} from '../../../common/constants/metadata-keys';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { extractRequestMeta } from '../../../common/http/request-meta';
import { type AuthenticatedRequest } from '../../../common/types/authenticated-request.type';
import { AuditAction, AuditStatus } from '../../../generated/prisma/client';
import { AuditLogService } from '../../audit-log/audit-log.service';
import { PermissionCacheService } from '../permission-cache.service';

/**
 * Kiểm tra @Permissions(). Deny by default: route đã xác thực nhưng không khai báo
 * @Permissions / @Roles / @AnyAuthenticated bị từ chối để không lỡ để hở endpoint mới.
 * Chạy sau JwtAuthGuard (thứ tự đăng ký trong AppModule).
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  private readonly logger = new Logger(PermissionsGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly permissionCache: PermissionCacheService,
    private readonly auditLog: AuditLogService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.read<boolean>(context, IS_PUBLIC_KEY)) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) throw new DomainException(ErrorCode.UNAUTHORIZED);

    const requiredPermissions = this.read<PermissionCode[]>(context, REQUIRED_PERMISSIONS_KEY);
    const hasAccessDeclaration =
      requiredPermissions !== undefined ||
      this.read<unknown[]>(context, REQUIRED_ROLES_KEY) !== undefined ||
      this.read<boolean>(context, ANY_AUTHENTICATED_KEY) === true;

    if (!hasAccessDeclaration) {
      this.logger.error(
        `Route ${request.method} ${request.path} thiếu khai báo quyền — đã từ chối`,
      );
      throw new DomainException(ErrorCode.FORBIDDEN);
    }
    if (!requiredPermissions || requiredPermissions.length === 0) return true;

    const granted = await this.permissionCache.getForRole(user.roleId);
    const missing = requiredPermissions.filter((permission) => !granted.has(permission));
    if (missing.length === 0) return true;

    await this.auditLog.record({
      action: AuditAction.ACCESS_DENIED,
      status: AuditStatus.DENIED,
      actor: { type: 'USER', id: user.id, username: user.username },
      requestMeta: extractRequestMeta(request),
      metadata: { method: request.method, path: request.path, missingPermissions: missing },
    });
    throw new DomainException(ErrorCode.FORBIDDEN);
  }

  private read<T>(context: ExecutionContext, key: string): T | undefined {
    return this.reflector.getAllAndOverride<T | undefined>(key, [
      context.getHandler(),
      context.getClass(),
    ]);
  }
}
