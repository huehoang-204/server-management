import { Injectable } from '@nestjs/common';

import { type Prisma, type RefreshToken } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

export interface NewRefreshToken {
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
}

@Injectable()
export class RefreshTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  runInTransaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work);
  }

  findByHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.prisma.refreshToken.findUnique({ where: { tokenHash } });
  }

  create(data: NewRefreshToken, db: DbClient = this.prisma): Promise<RefreshToken> {
    return db.refreshToken.create({ data });
  }

  /** Chỉ thành công nếu token chưa bị thu hồi → đảm bảo một request thắng khi refresh song song. */
  async markRotated(
    id: string,
    replacedById: string,
    rotatedAt: Date,
    db: DbClient = this.prisma,
  ): Promise<boolean> {
    const { count } = await db.refreshToken.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: rotatedAt, replacedById },
    });
    return count === 1;
  }

  async revokeFamily(familyId: string, revokedAt: Date): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt },
    });
  }

  async revokeAllForUser(userId: string, revokedAt: Date): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt },
    });
  }
}
