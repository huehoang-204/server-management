import { Injectable } from '@nestjs/common';
import { type ActiveUser, type ServerMetricSnapshot } from '@sms/shared-types';

export interface LatestServerSample {
  snapshot: ServerMetricSnapshot;
  activeUsers: ActiveUser[];
}

/** Snapshot mới nhất của mỗi server (trong memory) — nguồn cho REST "latest" và cho việc ghi DB. */
@Injectable()
export class LatestSnapshotStore {
  private readonly samples = new Map<string, LatestServerSample>();

  set(sample: LatestServerSample): void {
    this.samples.set(sample.snapshot.serverId, sample);
  }

  get(serverId: string): LatestServerSample | undefined {
    return this.samples.get(serverId);
  }

  delete(serverId: string): void {
    this.samples.delete(serverId);
  }

  entries(): IterableIterator<[string, LatestServerSample]> {
    return this.samples.entries();
  }
}
