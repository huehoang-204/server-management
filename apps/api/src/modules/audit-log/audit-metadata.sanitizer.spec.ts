import { sanitizeAuditMetadata } from './audit-metadata.sanitizer';

describe('sanitizeAuditMetadata', () => {
  it('che các key nhạy cảm ở mọi cấp', () => {
    const result = sanitizeAuditMetadata({
      username: 'admin',
      password: 'p@ss',
      nested: { refreshToken: 'abc', privateKey: '-----BEGIN', note: 'ok' },
      list: [{ newPassword: 'x' }],
    });

    expect(result).toEqual({
      username: 'admin',
      password: '[REDACTED]',
      nested: { refreshToken: '[REDACTED]', privateKey: '[REDACTED]', note: 'ok' },
      list: [{ newPassword: '[REDACTED]' }],
    });
  });

  it('chuẩn hoá bigint, Date, undefined và cắt chuỗi dài', () => {
    const result = sanitizeAuditMetadata({
      freedBytes: 10n,
      at: new Date('2026-01-01T00:00:00.000Z'),
      missing: undefined,
      longText: 'a'.repeat(2000),
    });

    expect(result.freedBytes).toBe('10');
    expect(result.at).toBe('2026-01-01T00:00:00.000Z');
    expect(result.missing).toBeNull();
    expect((result.longText as string).length).toBe(1000);
  });
});
