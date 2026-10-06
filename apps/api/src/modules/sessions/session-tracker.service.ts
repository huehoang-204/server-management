import { Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';

import { monitoringConfig } from '../../config/monitoring.config';
import {
  METRICS_COLLECTED_EVENT,
  MetricsCollectedEvent,
} from '../monitoring/events/metrics-collected.event';

import { type ObservedSession, SessionsRepository } from './sessions.repository';

const sessionKey = (session: { linuxUsername: string; tty: string; loginAt: Date }) =>
  `${session.linuxUsername}|${session.tty}|${session.loginAt.toISOString()}`;

/**
 * Ghi lịch sử phiên đăng nhập (UserSession) từ kết quả `who` của mỗi lần thu thập:
 * phiên mới → mở, phiên biến mất → đóng, phiên còn → cập nhật lastSeenAt theo nhịp ghi DB.
 * Thời gian sử dụng của user = tổng (logoutAt ?? lastSeenAt) − loginAt.
 */
@Injectable()
export class SessionTrackerService {
  private readonly logger = new Logger(SessionTrackerService.name);
  /** serverId → (khoá phiên → id bản ghi). Nạp từ DB ở lần đầu thấy server. */
  private readonly openSessions = new Map<string, Map<string, string>>();
  private readonly lastTouchedAt = new Map<string, number>();

  constructor(
    private readonly sessions: SessionsRepository,
    @Inject(monitoringConfig.KEY) private readonly config: ConfigType<typeof monitoringConfig>,
  ) {}

  @OnEvent(METRICS_COLLECTED_EVENT)
  async onMetricsCollected(event: MetricsCollectedEvent): Promise<void> {
    const serverId = event.snapshot.serverId;
    const seenAt = new Date(event.snapshot.collectedAt);
    try {
      const known = await this.loadOpenSessions(serverId);
      const observed = this.observedSessions(event);

      for (const [key, session] of observed) {
        if (!known.has(key)) known.set(key, await this.sessions.open(serverId, session, seenAt));
      }
      const closedIds = [...known].filter(([key]) => !observed.has(key)).map(([, id]) => id);
      if (closedIds.length > 0) {
        await this.sessions.close(closedIds, seenAt);
        for (const [key, id] of known) if (closedIds.includes(id)) known.delete(key);
      }
      await this.touchIfDue(serverId, [...known.values()], seenAt);
    } catch (error) {
      // Lỗi ghi phiên không được làm hỏng vòng giám sát.
      this.logger.error(
        `Cập nhật phiên đăng nhập server ${serverId} lỗi: ${(error as Error).message}`,
      );
      this.openSessions.delete(serverId);
    }
  }

  private observedSessions(event: MetricsCollectedEvent): Map<string, ObservedSession> {
    const observed = new Map<string, ObservedSession>();
    for (const user of event.activeUsers) {
      for (const session of user.sessions) {
        const value = {
          linuxUsername: user.linuxUsername,
          tty: session.tty,
          remoteHost: session.remoteHost,
          loginAt: new Date(session.loginAt),
        };
        observed.set(sessionKey(value), value);
      }
    }
    return observed;
  }

  private async loadOpenSessions(serverId: string): Promise<Map<string, string>> {
    let known = this.openSessions.get(serverId);
    if (!known) {
      known = new Map(
        (await this.sessions.findOpen(serverId)).map((session) => [
          sessionKey(session),
          session.id,
        ]),
      );
      this.openSessions.set(serverId, known);
    }
    return known;
  }

  private async touchIfDue(serverId: string, sessionIds: string[], seenAt: Date): Promise<void> {
    const last = this.lastTouchedAt.get(serverId) ?? 0;
    if (seenAt.getTime() - last < this.config.persistIntervalMs) return;
    await this.sessions.touch(sessionIds, seenAt);
    this.lastTouchedAt.set(serverId, seenAt.getTime());
  }
}
