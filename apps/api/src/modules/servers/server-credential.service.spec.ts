import { randomBytes } from 'node:crypto';

import { ErrorCode } from '@sms/shared-types';

import { type DomainException } from '../../common/exceptions/domain.exception';
import { SecretCipherService } from '../../infrastructure/crypto/secret-cipher.service';
import { SshKeyService } from '../../infrastructure/ssh/ssh-key.service';

import { ServerCredentialService } from './server-credential.service';
import { type ServersRepository, type StoredCredential } from './servers.repository';
import { buildServer } from './test-fixtures';

function setup() {
  let stored: StoredCredential | null = null;
  const repository = {
    saveCredential: jest.fn(async (_serverId: string, credential: StoredCredential) => {
      stored = credential;
    }),
    findStoredCredential: jest.fn(async () => stored),
  } as unknown as jest.Mocked<ServersRepository>;
  const cipher = new SecretCipherService({ encryptionKey: randomBytes(32), keyVersion: 1 });
  return {
    service: new ServerCredentialService(repository, cipher, new SshKeyService()),
    repository,
    getStored: () => stored,
  };
}

describe('ServerCredentialService', () => {
  it('sinh key → lưu bản mã hoá, giải mã lại đúng private key khi kết nối', async () => {
    const { service, getStored } = setup();
    const material = await service.generate('server-1');

    const stored = getStored();
    expect(Buffer.from(stored!.encryptedSecret).toString('utf8')).not.toContain('PRIVATE KEY');

    const target = await service.buildConnectionTarget(buildServer());
    expect(target.kind).toBe('SSH');
    expect(target.privateKey).toBe(material.privateKey);
    expect(target.host).toBe('10.0.0.5');
  });

  it('tải lên chuỗi không phải private key → INVALID_SSH_KEY', async () => {
    const { service } = setup();
    const error = await service
      .upload('server-1', 'ssh-ed25519 AAAA not-a-private-key', null)
      .catch((caught: unknown) => caught);
    expect((error as DomainException).code).toBe(ErrorCode.INVALID_SSH_KEY);
  });

  it('server SSH chưa có key → SERVER_CREDENTIAL_MISSING', async () => {
    const { service } = setup();
    const error = await service
      .buildConnectionTarget(buildServer())
      .catch((caught: unknown) => caught);
    expect((error as DomainException).code).toBe(ErrorCode.SERVER_CREDENTIAL_MISSING);
  });

  it('server LOCAL không cần key', async () => {
    const { service, repository } = setup();
    const target = await service.buildConnectionTarget(
      buildServer({ connectionType: 'LOCAL', credential: null }),
    );
    expect(target.kind).toBe('LOCAL');
    expect(repository.findStoredCredential).not.toHaveBeenCalled();
  });

  it('configVersion không đổi khi chỉ lastSeenAt/status đổi, đổi khi host key đổi', async () => {
    const { service } = setup();
    await service.generate('server-1');
    const base = await service.buildConnectionTarget(buildServer());
    const afterHeartbeat = await service.buildConnectionTarget(
      buildServer({ lastSeenAt: new Date(), status: 'OFFLINE' }),
    );
    const afterReset = await service.buildConnectionTarget(
      buildServer({ hostKeyFingerprint: null }),
    );
    expect(afterHeartbeat.configVersion).toBe(base.configVersion);
    expect(afterReset.configVersion).not.toBe(base.configVersion);
  });
});
