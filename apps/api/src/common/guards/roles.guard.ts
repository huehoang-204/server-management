import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode, type RoleCode } from '@sms/shared-types';

import { REQUIRED_ROLES_KEY } from '../constants/metadata-keys';
import { DomainException } from '../exceptions/domain.exception';
import { type AuthenticatedRequest } from '../types/authenticated-request.type';

/** Kiểm tra @Roles(). Chạy sau JwtAuthGuard (thứ tự đăng ký trong AppModule). */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<RoleCode[] | undefined>(
      REQUIRED_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user) throw new DomainException(ErrorCode.UNAUTHORIZED);
    if (!requiredRoles.some((role) => role === user.roleCode)) {
      throw new DomainException(ErrorCode.FORBIDDEN);
    }
    return true;
  }
}
