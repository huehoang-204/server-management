import { Injectable } from '@nestjs/common';

import { SessionStatus } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

export interface ObservedSession {
  linuxUsername: string;
  tty: string;
  remoteHost: string | null;
  loginAt: Date;
}

@Injectable()
export class SessionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOpen(serverId: string) {
    return this.prisma.userSession.findMany({
      where: { serverId, status: SessionStatus.ACTIVE },
      select: { id: true, linuxUsername: true, tty: true, loginAt: true },
    });
  }

  /** Upsert theo khoá tự nhiên (server, user, tty, giờ login) — an toàn khi API khởi động lại. */
  async open(serverId: string, session: ObservedSession, seenAt: Date): Promise<string> {
    const saved = await this.prisma.userSession.upsert({
      where: {
        serverId_linuxUsername_tty_loginAt: {
          serverId,
          linuxUsername: session.linuxUsername,
          tty: session.tty,
          loginAt: session.loginAt,
        },
      },
      create: { serverId, ...session, lastSeenAt: seenAt, status: SessionStatus.ACTIVE },
      update: { status: SessionStatus.ACTIVE, logoutAt: null, lastSeenAt: seenAt },
      select: { id: true },
    });
    return saved.id;
  }

  async close(sessionIds: string[], logoutAt: Date): Promise<void> {
    if (sessionIds.length === 0) return;
    await this.prisma.userSession.updateMany({
      where: { id: { in: sessionIds } },
      data: { status: SessionStatus.CLOSED, logoutAt, lastSeenAt: logoutAt },
    });
  }

  async touch(sessionIds: string[], seenAt: Date): Promise<void> {
    if (sessionIds.length === 0) return;
    await this.prisma.userSession.updateMany({
      where: { id: { in: sessionIds } },
      data: { lastSeenAt: seenAt },
    });
  }
}
