import { Injectable } from '@nestjs/common';

import { type PasswordResetToken } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class PasswordResetTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Tạo link mới → mọi link cũ chưa dùng của user bị vô hiệu. */
  async replaceActiveToken(data: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    createdById: string;
  }): Promise<PasswordResetToken> {
    const [, created] = await this.prisma.$transaction([
      this.prisma.passwordResetToken.updateMany({
        where: { userId: data.userId, usedAt: null },
        data: { usedAt: new Date() },
      }),
      this.prisma.passwordResetToken.create({ data }),
    ]);
    return created;
  }

  findByHash(tokenHash: string): Promise<PasswordResetToken | null> {
    return this.prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  }

  /** Đánh dấu đã dùng; chỉ thành công một lần dù có request song song. */
  async consume(id: string, usedAt: Date): Promise<boolean> {
    const { count } = await this.prisma.passwordResetToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt },
    });
    return count === 1;
  }
}
