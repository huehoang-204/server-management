import { registerAs } from '@nestjs/config';

/** Khoá AES-256-GCM mã hoá secret lưu DB (SSH private key). Đổi khoá → tăng keyVersion. */
export const cryptoConfig = registerAs('crypto', () => ({
  encryptionKey: Buffer.from(process.env.ENCRYPTION_KEY ?? '', 'base64'),
  keyVersion: 1,
}));
