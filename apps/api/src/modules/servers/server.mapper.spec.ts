import { toServerDetail } from './server.mapper';
import { buildServer } from './test-fixtures';

describe('server.mapper', () => {
  it('người quản trị thấy chi tiết kết nối', () => {
    const detail = toServerDetail(buildServer(), { includeConnectionDetails: true });
    expect(detail.sshUsername).toBe('sms-agent');
    expect(detail.credential.publicKey).toContain('ssh-ed25519');
    expect(detail.system.totalMemoryBytes).toBe(137_438_953_472);
  });

  it('người chỉ có quyền xem không thấy user SSH, host key, public key', () => {
    const detail = toServerDetail(buildServer(), { includeConnectionDetails: false });
    expect(detail.sshUsername).toBeNull();
    expect(detail.hostKeyFingerprint).toBeNull();
    expect(detail.credential).toEqual(
      expect.objectContaining({ configured: true, publicKey: null, publicKeyFingerprint: null }),
    );
  });

  it('không bao giờ có trường secret trong output', () => {
    const serialized = JSON.stringify(
      toServerDetail(buildServer(), { includeConnectionDetails: true }),
    );
    expect(serialized).not.toMatch(/encryptedSecret|privateKey|passphrase|authTag/);
  });
});
