import { type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode } from '@sms/shared-types';

import {
  ALLOW_PENDING_PASSWORD_CHANGE_KEY,
  IS_PUBLIC_KEY,
} from '../../../common/constants/metadata-keys';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { type AuthenticatedRequest } from '../../../common/types/authenticated-request.type';
import { UserStatus } from '../../../generated/prisma/client';
import { type UsersRepository } from '../../users/users.repository';
import { buildUser } from '../test-fixtures';
import { type AccessTokenVerification, type TokenService } from '../token.service';

import { JwtAuthGuard } from './jwt-auth.guard';

class SampleController {
  handle(): void {}
}

function createContext(request: Partial<AuthenticatedRequest>): ExecutionContext {
  return {
    getHandler: () => SampleController.prototype.handle,
    getClass: () => SampleController,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

function setup(options: {
  verification?: AccessTokenVerification;
  user?: ReturnType<typeof buildUser> | null;
  metadata?: Record<string, boolean>;
}) {
  const reflector = new Reflector();
  jest
    .spyOn(reflector, 'getAllAndOverride')
    .mockImplementation((key: unknown) => options.metadata?.[key as string]);
  const tokens = {
    verifyAccessToken: jest.fn(
      async () =>
        options.verification ?? {
          valid: true,
          payload: { sub: 'user-1', username: 'alice' },
          expiresAt: new Date(Date.now() + 60_000),
        },
    ),
  } as unknown as TokenService;
  const users = {
    findByIdWithRole: jest.fn(async () =>
      options.user === undefined ? buildUser() : options.user,
    ),
  } as unknown as UsersRepository;
  return new JwtAuthGuard(reflector, tokens, users);
}

async function expectErrorCode(promise: Promise<unknown>, code: ErrorCode): Promise<void> {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(DomainException);
  expect((error as DomainException).code).toBe(code);
}

const AUTHORIZED = { headers: { authorization: 'Bearer valid-token' } };

describe('JwtAuthGuard', () => {
  it('cho qua route @Public() mà không cần token', async () => {
    const guard = setup({ metadata: { [IS_PUBLIC_KEY]: true } });
    await expect(guard.canActivate(createContext({ headers: {} }))).resolves.toBe(true);
  });

  it('thiếu Bearer token → UNAUTHORIZED', async () => {
    await expectErrorCode(
      setup({}).canActivate(createContext({ headers: { authorization: 'Basic abc' } })),
      ErrorCode.UNAUTHORIZED,
    );
  });

  it('token hết hạn → TOKEN_EXPIRED để client biết cần refresh', async () => {
    const guard = setup({ verification: { valid: false, reason: 'expired' } });
    await expectErrorCode(guard.canActivate(createContext(AUTHORIZED)), ErrorCode.TOKEN_EXPIRED);
  });

  it('user đã bị disable → ACCOUNT_DISABLED dù token còn hạn', async () => {
    const guard = setup({ user: buildUser({ status: UserStatus.DISABLED }) });
    await expectErrorCode(guard.canActivate(createContext(AUTHORIZED)), ErrorCode.ACCOUNT_DISABLED);
  });

  it('user bị buộc đổi mật khẩu → chặn route thường', async () => {
    const guard = setup({ user: buildUser({ mustChangePassword: true }) });
    await expectErrorCode(
      guard.canActivate(createContext(AUTHORIZED)),
      ErrorCode.PASSWORD_CHANGE_REQUIRED,
    );
  });

  it('user bị buộc đổi mật khẩu → vẫn vào được route @AllowPendingPasswordChange()', async () => {
    const guard = setup({
      user: buildUser({ mustChangePassword: true }),
      metadata: { [ALLOW_PENDING_PASSWORD_CHANGE_KEY]: true },
    });
    await expect(guard.canActivate(createContext(AUTHORIZED))).resolves.toBe(true);
  });

  it('gắn user đã xác thực vào request', async () => {
    const request: Partial<AuthenticatedRequest> = { ...AUTHORIZED };
    await setup({}).canActivate(createContext(request));
    expect(request.user).toEqual({
      id: 'user-1',
      username: 'alice',
      roleId: 'role-1',
      roleCode: 'ADMIN',
      mustChangePassword: false,
    });
  });
});
