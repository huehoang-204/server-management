import { Injectable } from '@nestjs/common';
import { type ActiveUser, type ServerMetricSnapshot } from '@sms/shared-types';

import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

export interface HistoryRow {
  bucket: Date;
  cpu: number;
  memory: number;
  load1: number;
  rx: number;
  tx: number;
  gpu_util: number | null;
  gpu_memory: number | null;
}

@Injectable()
export class MetricsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Một snapshot + đĩa + GPU + tài nguyên theo user, trong một transaction. */
  async saveSnapshot(snapshot: ServerMetricSnapshot, activeUsers: ActiveUser[]): Promise<void> {
    const collectedAt = new Date(snapshot.collectedAt);
    await this.prisma.$transaction([
      this.prisma.serverMetric.create({
        data: {
          serverId: snapshot.serverId,
          collectedAt,
          cpuUsagePercent: snapshot.cpu.usagePercent,
          load1: snapshot.cpu.load1,
          load5: snapshot.cpu.load5,
          load15: snapshot.cpu.load15,
          memoryTotalBytes: BigInt(snapshot.memory.totalBytes),
          memoryUsedBytes: BigInt(snapshot.memory.usedBytes),
          memoryAvailableBytes: BigInt(snapshot.memory.availableBytes),
          swapTotalBytes: BigInt(snapshot.memory.swapTotalBytes),
          swapUsedBytes: BigInt(snapshot.memory.swapUsedBytes),
          networkRxBytesPerSec: BigInt(snapshot.network.rxBytesPerSec),
          networkTxBytesPerSec: BigInt(snapshot.network.txBytesPerSec),
          uptimeSeconds: snapshot.uptimeSeconds,
          processCount: snapshot.processCount,
          onlineUserCount: snapshot.users.online,
          activeUserCount: snapshot.users.active,
          disks: {
            createMany: {
              data: snapshot.disks.map((disk) => ({
                mountPoint: disk.mountPoint,
                filesystem: disk.filesystem,
                totalBytes: BigInt(disk.totalBytes),
                usedBytes: BigInt(disk.usedBytes),
                availableBytes: BigInt(disk.availableBytes),
                usagePercent: disk.usagePercent,
              })),
            },
          },
          gpus: {
            createMany: {
              data: snapshot.gpus.map((gpu) => ({
                gpuIndex: gpu.index,
                name: gpu.name,
                utilizationPercent: gpu.utilizationPercent,
                memoryUsedBytes: BigInt(gpu.memoryUsedBytes),
                memoryTotalBytes: BigInt(gpu.memoryTotalBytes),
                temperatureCelsius: gpu.temperatureCelsius,
                powerWatts: gpu.powerWatts,
              })),
            },
          },
        },
        select: { id: true },
      }),
      this.prisma.userResourceUsage.createMany({
        data: activeUsers.map((user) => ({
          serverId: snapshot.serverId,
          linuxUsername: user.linuxUsername,
          collectedAt,
          cpuPercent: user.cpuPercent,
          memoryRssBytes: BigInt(user.memoryRssBytes),
          gpuMemoryBytes: BigInt(user.gpuMemoryBytes),
          processCount: user.processCount,
          activityState: user.state,
        })),
      }),
    ]);
  }

  /**
   * Gom theo bucket thời gian ngay trong PostgreSQL (date_bin) — không kéo raw rows về API.
   * Tham số được ép kiểu tường minh: driver adapter gửi tham số không kèm kiểu.
   * GPU: trung bình các GPU trong cùng snapshot.
   */
  findHistory(serverId: string, since: Date, bucketSeconds: number): Promise<HistoryRow[]> {
    return this.prisma.$queryRaw<HistoryRow[]>(Prisma.sql`
      SELECT date_bin(make_interval(secs => ${bucketSeconds}::float8), m."collectedAt", TIMESTAMPTZ '2000-01-01') AS bucket,
             avg(m."cpuUsagePercent")::float8 AS cpu,
             avg(m."memoryUsedBytes"::float8 * 100 / NULLIF(m."memoryTotalBytes", 0))::float8 AS memory,
             avg(m.load1)::float8 AS load1,
             avg(m."networkRxBytesPerSec")::float8 AS rx,
             avg(m."networkTxBytesPerSec")::float8 AS tx,
             avg(g.utilization)::float8 AS gpu_util,
             avg(g.memory_percent)::float8 AS gpu_memory
      FROM "ServerMetric" m
      LEFT JOIN LATERAL (
        SELECT avg("utilizationPercent") AS utilization,
               avg("memoryUsedBytes"::float8 * 100 / NULLIF("memoryTotalBytes", 0)) AS memory_percent
        FROM "GpuMetric" WHERE "serverMetricId" = m.id
      ) g ON true
      WHERE m."serverId" = ${serverId}::uuid AND m."collectedAt" >= ${since}::timestamptz
      GROUP BY bucket
      ORDER BY bucket`);
  }

  /** Xoá theo lô để không khoá bảng lâu. Đĩa/GPU xoá theo cascade. */
  async deleteOlderThan(cutoff: Date): Promise<{ metrics: number; userUsages: number }> {
    const metrics = await this.prisma.serverMetric.deleteMany({
      where: { collectedAt: { lt: cutoff } },
    });
    const userUsages = await this.prisma.userResourceUsage.deleteMany({
      where: { collectedAt: { lt: cutoff } },
    });
    return { metrics: metrics.count, userUsages: userUsages.count };
  }
}
