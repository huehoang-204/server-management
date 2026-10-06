import { ErrorCode } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';
import { AuditAction, AuditStatus, UserStatus } from '../../generated/prisma/client';
import { type AuditLogService } from '../audit-log/audit-log.service';
import { type PermissionCacheService } from '../permissions/permission-cache.service';
import { type UsersRepository } from '../users/users.repository';

import { AuthService } from './auth.service';
import { type PasswordHasherService } from './password-hasher.service';
import { type SessionService } from './session.service';
import { buildUser } from './test-fixtures';

const META = { ipAddress: '10.0.0.1', userAgent: 'jest' };

function setup(options: { user?: ReturnType<typeof buildUser> | null; passwordOk?: boolean }) {
  const user = options.user === undefined ? buildUser() : options.user;
  const users = {
    findByUsernameWithRole: jest.fn(async () => user),
    recordLogin: jest.fn(async () => user),
  } as unknown as jest.Mocked<UsersRepository>;
  const passwordHasher = {
    verify: jest.fn(async () => options.passwordOk ?? true),
    verifyAgainstDummy: jest.fn(async () => undefined),
  } as unknown as jest.Mocked<PasswordHasherService>;
  const sessions = {
    start: jest.fn(async () => ({
      session: {},
      refreshToken: 'r',
      refreshTokenExpiresAt: new Date(),
    })),
  } as unknown as jest.Mocked<SessionService>;
  const auditLog = {
    record: jest.fn(async () => undefined),
  } as unknown as jest.Mocked<AuditLogService>;
  return {
    service: new AuthService(users, passwordHasher, sessions, auditLog, {
      listForRole: jest.fn(async () => []),
    } as unknown as PermissionCacheService),
    passwordHasher,
    sessions,
    auditLog,
  };
}

async function expectErrorCode(promise: Promise<unknown>, code: ErrorCode): Promise<void> {
  const error = await promise.catch((caught: unknown) => caught);
  expect((error as DomainException).code).toBe(code);
}

describe('AuthService.login', () => {
  it('đăng nhập đúng → mở phiên và ghi LOGIN SUCCESS', async () => {
    const { service, sessions, auditLog } = setup({});

    await service.login({ username: 'alice', password: 'correct' }, META);

    expect(sessions.start).toHaveBeenCalled();
    expect(auditLog.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: AuditAction.LOGIN, status: AuditStatus.SUCCESS }),
    );
  });

  it('username không tồn tại → vẫn chạy verify giả (chống dò username) và ghi ANONYMOUS', async () => {
    const { service, passwordHasher, auditLog } = setup({ user: null });

    await expectErrorCode(
      service.login({ username: 'ghost', password: 'x' }, META),
      ErrorCode.INVALID_CREDENTIALS,
    );
    expect(passwordHasher.verifyAgainstDummy).toHaveBeenCalledWith('x');
    expect(auditLog.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: AuditAction.LOGIN_FAILED,
        actor: { type: 'ANONYMOUS', attemptedUsername: 'ghost' },
      }),
    );
  });

  it('sai mật khẩu → cùng mã lỗi với sai username', async () => {
    const { service, sessions } = setup({ passwordOk: false });

    await expectErrorCode(
      service.login({ username: 'alice', password: 'wrong' }, META),
      ErrorCode.INVALID_CREDENTIALS,
    );
    expect(sessions.start).not.toHaveBeenCalled();
  });

  it('tài khoản bị disable + sai mật khẩu → không lộ trạng thái tài khoản', async () => {
    const { service } = setup({
      user: buildUser({ status: UserStatus.DISABLED }),
      passwordOk: false,
    });
    await expectErrorCode(
      service.login({ username: 'alice', password: 'wrong' }, META),
      ErrorCode.INVALID_CREDENTIALS,
    );
  });

  it('tài khoản bị disable + đúng mật khẩu → ACCOUNT_DISABLED, không mở phiên', async () => {
    const { service, sessions } = setup({ user: buildUser({ status: UserStatus.DISABLED }) });

    await expectErrorCode(
      service.login({ username: 'alice', password: 'correct' }, META),
      ErrorCode.ACCOUNT_DISABLED,
    );
    expect(sessions.start).not.toHaveBeenCalled();
  });
});
