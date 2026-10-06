import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';

import { cryptoConfig } from '../../config/crypto.config';

const ALGORITHM = 'aes-256-gcm';
/** 96-bit IV là kích thước khuyến nghị cho GCM. */
const IV_BYTES = 12;

export interface EncryptedSecret {
  ciphertext: Buffer;
  iv: Buffer;
  authTag: Buffer;
  keyVersion: number;
}

/** Mã hoá/giải mã secret lưu trong DB. Không log, không trả plaintext ra ngoài module gọi. */
@Injectable()
export class SecretCipherService {
  constructor(@Inject(cryptoConfig.KEY) private readonly config: ConfigType<typeof cryptoConfig>) {}

  encrypt(plaintext: string): EncryptedSecret {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, this.config.encryptionKey, iv);
    const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    return { ciphertext, iv, authTag: cipher.getAuthTag(), keyVersion: this.config.keyVersion };
  }

  /** Ném lỗi nếu dữ liệu bị sửa hoặc sai khoá (GCM xác thực toàn vẹn). */
  decrypt(secret: EncryptedSecret): string {
    if (secret.keyVersion !== this.config.keyVersion) {
      throw new Error(`Secret mã hoá bằng keyVersion ${secret.keyVersion}, cần xoay khoá`);
    }
    const decipher = createDecipheriv(ALGORITHM, this.config.encryptionKey, secret.iv);
    decipher.setAuthTag(secret.authTag);
    return Buffer.concat([decipher.update(secret.ciphertext), decipher.final()]).toString('utf8');
  }
}
