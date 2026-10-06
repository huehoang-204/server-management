import { type ServerWithCredentialMetadata } from './servers.repository';

export function buildServer(
  overrides: Partial<ServerWithCredentialMetadata> = {},
): ServerWithCredentialMetadata {
  const now = new Date('2026-10-06T00:00:00.000Z');
  return {
    id: 'server-1',
    name: 'AIoT-01',
    hostname: 'aiot-01.lab.local',
    ipAddress: '10.0.0.5',
    sshPort: 22,
    connectionType: 'SSH',
    sshUsername: 'sms-agent',
    hostKeyFingerprint: 'SHA256:' + 'A'.repeat(43),
    status: 'ONLINE',
    osName: 'Ubuntu',
    osVersion: '22.04',
    kernelVersion: '5.15.0',
    cpuCores: 32,
    totalMemoryBytes: 137_438_953_472n,
    bootedAt: now,
    lastSeenAt: now,
    consecutiveFailures: 0,
    monitoringEnabled: true,
    description: null,
    location: null,
    createdAt: now,
    updatedAt: now,
    credential: {
      publicKey: 'ssh-ed25519 AAAA test',
      publicKeyFingerprint: 'SHA256:pub',
      rotatedAt: now,
    },
    ...overrides,
  };
}
