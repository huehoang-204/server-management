import { type RefreshToken, UserStatus } from '../../generated/prisma/client';
import { type PermissionCacheService } from '../permissions/permission-cache.service';
import { type UsersRepository } from '../users/users.repository';

import { REFRESH_TOKEN_REUSE_GRACE_MS } from './auth.constants';
import { type RefreshTokenRepository } from './refresh-token.repository';
import { SessionService } from './session.service';
import { buildUser } from './test-fixtures';
import { type TokenService } from './token.service';

const META = { ipAddress: '10.0.0.1', userAgent: 'jest' };

function buildStoredToken(overrides: Partial<RefreshToken> = {}): RefreshToken {
  return {
    id: 'token-1',
    userId: 'user-1',
    tokenHash: 'hash-of-presented',
    familyId: 'family-1',
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null,
    replacedById: null,
    ipAddress: null,
    userAgent: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function setup(stored: RefreshToken | null, user = buildUser()) {
  const tokens = {
    hashRefreshToken: jest.fn((token: string) => `hash-of-${token}`),
    generateRefreshToken: jest.fn(() => 'next-token'),
    refreshTokenExpiresAt: jest.fn((from: Date) => new Date(from.getTime() + 1000)),
    issueAccessToken: jest.fn(async () => ({ token: 'access', expiresIn: 900 })),
  } as unknown as jest.Mocked<TokenService>;
  const refreshTokens = {
    findByHash: jest.fn(async () => stored),
    create: jest.fn(async () => buildStoredToken({ id: 'token-2' })),
    markRotated: jest.fn(async () => true),
    revokeFamily: jest.fn(async () => undefined),
    runInTransaction: jest.fn(async (work: (tx: unknown) => Promise<unknown>) => work({})),
  } as unknown as jest.Mocked<RefreshTokenRepository>;
  const users = {
    findByIdWithRole: jest.fn(async () => user),
  } as unknown as jest.Mocked<UsersRepository>;
  const permissionCache = {
    listForRole: jest.fn(async () => []),
  } as unknown as PermissionCacheService;
  return {
    service: new SessionService(tokens, refreshTokens, users, permissionCache),
    refreshTokens,
  };
}

describe('SessionService.rotate', () => {
  it('xoay token hợp lệ trong cùng family', async () => {
    const { service, refreshTokens } = setup(buildStoredToken());

    const result = await service.rotate('presented', META);

    expect(result.outcome).toBe('rotated');
    expect(refreshTokens.create).toHaveBeenCalledWith(
      expect.objectContaining({ familyId: 'family-1', tokenHash: 'hash-of-next-token' }),
      expect.anything(),
    );
    expect(refreshTokens.markRotated).toHaveBeenCalledWith(
      'token-1',
      'token-2',
      expect.any(Date),
      expect.anything(),
    );
  });

  it('token không tồn tại → invalid', async () => {
    const { service } = setup(null);
    expect((await service.rotate('presented', META)).outcome).toBe('invalid');
  });

  it('token hết hạn → invalid', async () => {
    const { service } = setup(buildStoredToken({ expiresAt: new Date(Date.now() - 1) }));
    expect((await service.rotate('presented', META)).outcome).toBe('invalid');
  });

  it('token bị thu hồi do logout (không phải xoay) → invalid, không coi là reuse', async () => {
    const { service, refreshTokens } = setup(buildStoredToken({ revokedAt: new Date(0) }));

    expect((await service.rotate('presented', META)).outcome).toBe('invalid');
    expect(refreshTokens.revokeFamily).not.toHaveBeenCalled();
  });

  it('token vừa xoay trong grace window (2 tab refresh cùng lúc) → invalid, giữ family', async () => {
    const { service, refreshTokens } = setup(
      buildStoredToken({ revokedAt: new Date(), replacedById: 'token-2' }),
    );

    expect((await service.rotate('presented', META)).outcome).toBe('invalid');
    expect(refreshTokens.revokeFamily).not.toHaveBeenCalled();
  });

  it('token đã xoay bị dùng lại sau grace window → reuse-detected, thu hồi cả family', async () => {
    const rotatedLongAgo = new Date(Date.now() - REFRESH_TOKEN_REUSE_GRACE_MS - 1);
    const { service, refreshTokens } = setup(
      buildStoredToken({ revokedAt: rotatedLongAgo, replacedById: 'token-2' }),
    );

    const result = await service.rotate('presented', META);

    expect(result).toEqual({ outcome: 'reuse-detected', userId: 'user-1', familyId: 'family-1' });
    expect(refreshTokens.revokeFamily).toHaveBeenCalledWith('family-1', expect.any(Date));
  });

  it('user bị disable → account-inactive, thu hồi family', async () => {
    const { service, refreshTokens } = setup(
      buildStoredToken(),
      buildUser({ status: UserStatus.DISABLED }),
    );

    expect((await service.rotate('presented', META)).outcome).toBe('account-inactive');
    expect(refreshTokens.revokeFamily).toHaveBeenCalled();
  });

  it('thua race khi refresh song song → invalid', async () => {
    const { service, refreshTokens } = setup(buildStoredToken());
    refreshTokens.markRotated.mockResolvedValueOnce(false);

    expect((await service.rotate('presented', META)).outcome).toBe('invalid');
  });
});
