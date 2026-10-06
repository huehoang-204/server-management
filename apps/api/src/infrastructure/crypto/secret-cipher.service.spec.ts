import { randomBytes } from 'node:crypto';

import { SecretCipherService } from './secret-cipher.service';

function createCipher(key = randomBytes(32), keyVersion = 1): SecretCipherService {
  return new SecretCipherService({ encryptionKey: key, keyVersion });
}

describe('SecretCipherService', () => {
  const plaintext = '-----BEGIN OPENSSH PRIVATE KEY-----\nabc\n-----END OPENSSH PRIVATE KEY-----';

  it('mã hoá rồi giải mã ra đúng plaintext', () => {
    const cipher = createCipher();
    expect(cipher.decrypt(cipher.encrypt(plaintext))).toBe(plaintext);
  });

  it('mỗi lần mã hoá dùng IV khác nhau → ciphertext khác nhau', () => {
    const cipher = createCipher();
    const first = cipher.encrypt(plaintext);
    const second = cipher.encrypt(plaintext);
    expect(first.iv.equals(second.iv)).toBe(false);
    expect(first.ciphertext.equals(second.ciphertext)).toBe(false);
  });

  it('ciphertext bị sửa → giải mã thất bại', () => {
    const cipher = createCipher();
    const secret = cipher.encrypt(plaintext);
    secret.ciphertext[0] = (secret.ciphertext[0] ?? 0) ^ 0xff;
    expect(() => cipher.decrypt(secret)).toThrow();
  });

  it('sai khoá → giải mã thất bại', () => {
    const secret = createCipher().encrypt(plaintext);
    expect(() => createCipher().decrypt(secret)).toThrow();
  });

  it('keyVersion khác → báo cần xoay khoá', () => {
    const key = randomBytes(32);
    const secret = createCipher(key, 1).encrypt(plaintext);
    expect(() => createCipher(key, 2).decrypt(secret)).toThrow(/keyVersion/);
  });
});
