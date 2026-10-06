import { Injectable } from '@nestjs/common';

import { type Prisma, ServerStatus } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

/** Metadata credential — KHÔNG gồm encryptedSecret/iv/authTag. */
const CREDENTIAL_METADATA = {
  credential: { select: { publicKey: true, publicKeyFingerprint: true, rotatedAt: true } },
} as const satisfies Prisma.ServerInclude;

export type ServerWithCredentialMetadata = Prisma.ServerGetPayload<{
  include: typeof CREDENTIAL_METADATA;
}>;

export interface StoredCredential {
  encryptedSecret: Uint8Array;
  iv: Uint8Array;
  authTag: Uint8Array;
  keyVersion: number;
}

@Injectable()
export class ServersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(where: Prisma.ServerWhereInput): Promise<ServerWithCredentialMetadata[]> {
    return this.prisma.server.findMany({
      where,
      include: CREDENTIAL_METADATA,
      orderBy: { name: 'asc' },
    });
  }

  findById(id: string): Promise<ServerWithCredentialMetadata | null> {
    return this.prisma.server.findUnique({ where: { id }, include: CREDENTIAL_METADATA });
  }

  findFirst(where: Prisma.ServerWhereInput): Promise<ServerWithCredentialMetadata | null> {
    return this.prisma.server.findFirst({ where, include: CREDENTIAL_METADATA });
  }

  /** Chỉ dùng khi cần mở kết nối. Kết quả không được đưa ra ngoài tầng service. */
  findStoredCredential(serverId: string): Promise<StoredCredential | null> {
    return this.prisma.serverCredential.findUnique({
      where: { serverId },
      select: { encryptedSecret: true, iv: true, authTag: true, keyVersion: true },
    });
  }

  async existsByName(name: string, excludeServerId?: string): Promise<boolean> {
    const count = await this.prisma.server.count({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludeServerId ? { id: { not: excludeServerId } } : {}),
      },
    });
    return count > 0;
  }

  async existsActiveLocal(excludeServerId?: string): Promise<boolean> {
    const count = await this.prisma.server.count({
      where: {
        connectionType: 'LOCAL',
        status: { not: ServerStatus.DECOMMISSIONED },
        ...(excludeServerId ? { id: { not: excludeServerId } } : {}),
      },
    });
    return count > 0;
  }

  create(data: Prisma.ServerUncheckedCreateInput): Promise<ServerWithCredentialMetadata> {
    return this.prisma.server.create({ data, include: CREDENTIAL_METADATA });
  }

  update(
    id: string,
    data: Prisma.ServerUncheckedUpdateInput,
  ): Promise<ServerWithCredentialMetadata> {
    return this.prisma.server.update({ where: { id }, data, include: CREDENTIAL_METADATA });
  }

  async saveCredential(
    serverId: string,
    credential: StoredCredential & { publicKey: string; publicKeyFingerprint: string },
  ): Promise<void> {
    // Prisma 7 nhận Uint8Array<ArrayBuffer> cho cột Bytes (Buffer của Node không khớp kiểu).
    const data = {
      ...credential,
      encryptedSecret: Uint8Array.from(credential.encryptedSecret),
      iv: Uint8Array.from(credential.iv),
      authTag: Uint8Array.from(credential.authTag),
      rotatedAt: new Date(),
    };
    await this.prisma.serverCredential.upsert({
      where: { serverId },
      create: { serverId, type: 'PRIVATE_KEY', ...data },
      update: data,
    });
  }

  async deleteCredential(serverId: string): Promise<void> {
    await this.prisma.serverCredential.deleteMany({ where: { serverId } });
  }
}
