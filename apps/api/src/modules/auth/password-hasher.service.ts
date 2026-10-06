import { Injectable } from '@nestjs/common';
import { argon2id, hash, verify } from 'argon2';

/** Argon2id theo khuyến nghị OWASP (m=19 MiB, t=2, p=1). */
const ARGON2_OPTIONS = {
  type: argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

@Injectable()
export class PasswordHasherService {
  private dummyHash: Promise<string> | null = null;

  hash(plainPassword: string): Promise<string> {
    return hash(plainPassword, ARGON2_OPTIONS);
  }

  async verify(passwordHash: string, plainPassword: string): Promise<boolean> {
    try {
      return await verify(passwordHash, plainPassword);
    } catch {
      return false;
    }
  }

  /**
   * Chạy verify trên hash giả khi username không tồn tại để thời gian phản hồi
   * giống trường hợp sai mật khẩu → không dò được username qua timing.
   */
  async verifyAgainstDummy(plainPassword: string): Promise<void> {
    this.dummyHash ??= this.hash('dummy-password-for-timing-equalization');
    await this.verify(await this.dummyHash, plainPassword);
  }
}
