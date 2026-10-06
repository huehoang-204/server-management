import { type ServerDetail, type ServerSummary } from '@sms/shared-types';

import { type ServerWithCredentialMetadata } from './servers.repository';

export function toServerSummary(server: ServerWithCredentialMetadata): ServerSummary {
  return {
    id: server.id,
    name: server.name,
    hostname: server.hostname,
    ipAddress: server.ipAddress,
    connectionType: server.connectionType,
    status: server.status,
    monitoringEnabled: server.monitoringEnabled,
    lastSeenAt: server.lastSeenAt?.toISOString() ?? null,
    location: server.location,
    system: {
      osName: server.osName,
      osVersion: server.osVersion,
      kernelVersion: server.kernelVersion,
      cpuCores: server.cpuCores,
      totalMemoryBytes: server.totalMemoryBytes === null ? null : Number(server.totalMemoryBytes),
      bootedAt: server.bootedAt?.toISOString() ?? null,
    },
  };
}

/**
 * Chi tiết kết nối (user SSH, host key, public key) chỉ hiển thị cho người quản trị server.
 * Private key không bao giờ có mặt ở đây — repository không select nó.
 */
export function toServerDetail(
  server: ServerWithCredentialMetadata,
  options: { includeConnectionDetails: boolean },
): ServerDetail {
  const showDetails = options.includeConnectionDetails;
  return {
    ...toServerSummary(server),
    sshPort: server.sshPort,
    sshUsername: showDetails ? server.sshUsername : null,
    hostKeyFingerprint: showDetails ? server.hostKeyFingerprint : null,
    description: server.description,
    consecutiveFailures: server.consecutiveFailures,
    credential: {
      configured: server.credential !== null,
      publicKey: showDetails ? (server.credential?.publicKey ?? null) : null,
      publicKeyFingerprint: showDetails ? (server.credential?.publicKeyFingerprint ?? null) : null,
      rotatedAt: server.credential?.rotatedAt?.toISOString() ?? null,
    },
    createdAt: server.createdAt.toISOString(),
    updatedAt: server.updatedAt.toISOString(),
  };
}
