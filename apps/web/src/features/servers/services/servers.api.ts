import {
  type CreateServerRequest,
  type ServerDetail,
  type ServerHealthResult,
  type ServerSummary,
  type UpdateServerRequest,
  type UploadServerKeyRequest,
} from '@sms/shared-types';

import { apiRequest } from '@/services/http-client';
import { buildQueryString } from '@/utils/build-query-string';

export function listServers(includeDecommissioned: boolean): Promise<ServerSummary[]> {
  return apiRequest<ServerSummary[]>(`/servers${buildQueryString({ includeDecommissioned })}`);
}

export function getServer(serverId: string): Promise<ServerDetail> {
  return apiRequest<ServerDetail>(`/servers/${serverId}`);
}

export function createServer(request: CreateServerRequest): Promise<ServerDetail> {
  return apiRequest<ServerDetail>('/servers', { method: 'POST', body: request });
}

export function updateServer(
  serverId: string,
  request: UpdateServerRequest,
): Promise<ServerDetail> {
  return apiRequest<ServerDetail>(`/servers/${serverId}`, { method: 'PATCH', body: request });
}

export function generateServerKey(serverId: string): Promise<ServerDetail> {
  return apiRequest<ServerDetail>(`/servers/${serverId}/credential/generate`, { method: 'POST' });
}

export function uploadServerKey(
  serverId: string,
  request: UploadServerKeyRequest,
): Promise<ServerDetail> {
  return apiRequest<ServerDetail>(`/servers/${serverId}/credential`, {
    method: 'PUT',
    body: request,
  });
}

export function resetServerHostKey(serverId: string): Promise<ServerDetail> {
  return apiRequest<ServerDetail>(`/servers/${serverId}/host-key/reset`, { method: 'POST' });
}

export function checkServerHealth(serverId: string): Promise<ServerHealthResult> {
  return apiRequest<ServerHealthResult>(`/servers/${serverId}/health-check`, { method: 'POST' });
}

export function decommissionServer(serverId: string): Promise<ServerDetail> {
  return apiRequest<ServerDetail>(`/servers/${serverId}/decommission`, { method: 'POST' });
}
