import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode } from '@sms/shared-types';

import {
  ALLOW_PENDING_PASSWORD_CHANGE_KEY,
  IS_PUBLIC_KEY,
} from '../../../common/constants/metadata-keys';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { type AuthenticatedRequest } from '../../../common/types/authenticated-request.type';
import { UserStatus } from '../../../generated/prisma/client';
import { toAuthenticatedUser } from '../../users/current-user.mapper';
import { UsersRepository } from '../../users/users.repository';
import { TokenService } from '../token.service';

const BEARER_PREFIX = 'Bearer ';

/**
 * Guard global: mọi route cần access token hợp lệ trừ @Public().
 * Tải lại user mỗi request để disable/đổi role có hiệu lực ngay, không chờ token hết hạn.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly users: UsersRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.hasMetadata(context, IS_PUBLIC_KEY)) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request.headers.authorization);
    if (!token) throw new DomainException(ErrorCode.UNAUTHORIZED);

    const verification = await this.tokens.verifyAccessToken(token);
    if (!verification.valid) {
      throw new DomainException(
        verification.reason === 'expired' ? ErrorCode.TOKEN_EXPIRED : ErrorCode.UNAUTHORIZED,
      );
    }

    const user = await this.users.findByIdWithRole(verification.payload.sub);
    if (!user) throw new DomainException(ErrorCode.UNAUTHORIZED);
    if (user.status !== UserStatus.ACTIVE) throw new DomainException(ErrorCode.ACCOUNT_DISABLED);
    if (user.mustChangePassword && !this.hasMetadata(context, ALLOW_PENDING_PASSWORD_CHANGE_KEY)) {
      throw new DomainException(ErrorCode.PASSWORD_CHANGE_REQUIRED);
    }

    request.user = toAuthenticatedUser(user);
    return true;
  }

  private hasMetadata(context: ExecutionContext, key: string): boolean {
    return (
      this.reflector.getAllAndOverride<boolean>(key, [context.getHandler(), context.getClass()]) ??
      false
    );
  }

  private extractBearerToken(header: string | undefined): string | null {
    if (!header?.startsWith(BEARER_PREFIX)) return null;
    const token = header.slice(BEARER_PREFIX.length).trim();
    return token.length > 0 ? token : null;
  }
}
