import { ErrorCode } from '@sms/shared-types';

import { type DomainException } from '../../common/exceptions/domain.exception';
import { type PasswordResetToken, UserStatus } from '../../generated/prisma/client';
import { type AuditLogService } from '../audit-log/audit-log.service';
import { type UsersRepository } from '../users/users.repository';

import { type PasswordHasherService } from './password-hasher.service';
import { type PasswordResetTokenRepository } from './password-reset-token.repository';
import { PasswordResetService } from './password-reset.service';
import { type SessionService } from './session.service';
import { buildUser } from './test-fixtures';
import { type TokenService } from './token.service';

const META = { ipAddress: null, userAgent: null };

function buildToken(overrides: Partial<PasswordResetToken> = {}): PasswordResetToken {
  return {
    id: 'reset-1',
    userId: 'user-1',
    tokenHash: 'hash',
    expiresAt: new Date(Date.now() + 60_000),
    usedAt: null,
    createdById: 'admin-1',
    createdAt: new Date(),
    ...overrides,
  };
}

function setup(stored: PasswordResetToken | null, user = buildUser()) {
  const tokens = {
    generatePasswordResetToken: jest.fn(() => 'raw-token'),
    hashPasswordResetToken: jest.fn((token: string) => `hash-${token}`),
  } as unknown as TokenService;
  const resetTokens = {
    replaceActiveToken: jest.fn(async () => buildToken()),
    findByHash: jest.fn(async () => stored),
    consume: jest.fn(async () => true),
  } as unknown as jest.Mocked<PasswordResetTokenRepository>;
  const users = {
    findByIdWithRole: jest.fn(async () => user),
    updatePassword: jest.fn(async () => user),
  } as unknown as jest.Mocked<UsersRepository>;
  const hasher = { hash: jest.fn(async () => 'new-hash') } as unknown as PasswordHasherService;
  const sessions = {
    revokeAllForUser: jest.fn(async () => undefined),
  } as unknown as jest.Mocked<SessionService>;
  const auditLog = { record: jest.fn(async () => undefined) } as unknown as AuditLogService;
  const service = new PasswordResetService(
    tokens,
    resetTokens,
    users,
    hasher,
    sessions,
    auditLog,
    { passwordResetTtlSeconds: 3600 } as never,
    { frontendUrl: 'https://server.lab.local' } as never,
  );
  return { service, resetTokens, users, sessions };
}

async function errorCode(promise: Promise<unknown>): Promise<ErrorCode | null> {
  return promise.then(() => null).catch((error: unknown) => (error as DomainException).code);
}

describe('PasswordResetService', () => {
  it('issue: token nằm trong URL fragment, DB chỉ lưu hash', async () => {
    const { service, resetTokens } = setup(null);
    const link = await service.issue('user-1', 'admin-1');

    expect(link.url).toBe('https://server.lab.local/reset-password#token=raw-token');
    expect(resetTokens.replaceActiveToken).toHaveBeenCalledWith(
      expect.objectContaining({ tokenHash: 'hash-raw-token', userId: 'user-1' }),
    );
  });

  it('confirm: đặt mật khẩu, đánh dấu đã dùng, thu hồi mọi phiên', async () => {
    const { service, users, sessions } = setup(buildToken());
    await service.confirm('raw-token', 'a-very-long-password', META);

    expect(users.updatePassword).toHaveBeenCalledWith('user-1', 'new-hash');
    expect(sessions.revokeAllForUser).toHaveBeenCalledWith('user-1');
  });

  it.each([
    ['không tồn tại', null],
    ['đã dùng', buildToken({ usedAt: new Date() })],
    ['hết hạn', buildToken({ expiresAt: new Date(Date.now() - 1) })],
  ])('confirm: token %s → PASSWORD_RESET_TOKEN_INVALID', async (_label, stored) => {
    const { service, users } = setup(stored);
    expect(await errorCode(service.confirm('raw-token', 'a-very-long-password', META))).toBe(
      ErrorCode.PASSWORD_RESET_TOKEN_INVALID,
    );
    expect(users.updatePassword).not.toHaveBeenCalled();
  });

  it('confirm: user đã bị khoá → từ chối', async () => {
    const { service } = setup(buildToken(), buildUser({ status: UserStatus.DISABLED }));
    expect(await errorCode(service.confirm('raw-token', 'a-very-long-password', META))).toBe(
      ErrorCode.PASSWORD_RESET_TOKEN_INVALID,
    );
  });

  it('confirm: hai request song song → chỉ một lần đổi mật khẩu', async () => {
    const { service, resetTokens, users } = setup(buildToken());
    resetTokens.consume.mockResolvedValueOnce(false);
    expect(await errorCode(service.confirm('raw-token', 'a-very-long-password', META))).toBe(
      ErrorCode.PASSWORD_RESET_TOKEN_INVALID,
    );
    expect(users.updatePassword).not.toHaveBeenCalled();
  });
});
