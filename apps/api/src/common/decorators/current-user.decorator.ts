import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { ErrorCode } from '@sms/shared-types';

import { DomainException } from '../exceptions/domain.exception';
import { type AuthenticatedRequest } from '../types/authenticated-request.type';
import { type AuthenticatedUser } from '../types/authenticated-user.type';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.user) {
      throw new DomainException(ErrorCode.UNAUTHORIZED);
    }
    return request.user;
  },
);
