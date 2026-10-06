import {
  type CreateServerRequest,
  type ServerDetail,
  type ServerHealthResult,
  type UpdateServerRequest,
  type UploadServerKeyRequest,
} from '@sms/shared-types';
import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';

import { type ApiError } from '@/services/api-error';

import { serverQueryKeys } from '../query-keys';
import {
  checkServerHealth,
  createServer,
  decommissionServer,
  generateServerKey,
  resetServerHostKey,
  updateServer,
  uploadServerKey,
} from '../services/servers.api';

/** Ghi kết quả mới vào cache chi tiết ngay (không chờ refetch) và làm mới danh sách. */
function syncServerCache(queryClient: QueryClient, server: ServerDetail) {
  queryClient.setQueryData(serverQueryKeys.detail(server.id), server);
  return queryClient.invalidateQueries({ queryKey: [...serverQueryKeys.all, 'list'] });
}

function useServerDetailMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<ServerDetail>,
) {
  const queryClient = useQueryClient();
  return useMutation<ServerDetail, ApiError, TVariables>({
    mutationFn,
    onSuccess: (server) => syncServerCache(queryClient, server),
  });
}

export function useCreateServer() {
  return useServerDetailMutation((request: CreateServerRequest) => createServer(request));
}

export function useUpdateServer(serverId: string) {
  return useServerDetailMutation((request: UpdateServerRequest) => updateServer(serverId, request));
}

export function useGenerateServerKey(serverId: string) {
  return useServerDetailMutation(() => generateServerKey(serverId));
}

export function useUploadServerKey(serverId: string) {
  return useServerDetailMutation((request: UploadServerKeyRequest) =>
    uploadServerKey(serverId, request),
  );
}

export function useResetServerHostKey(serverId: string) {
  return useServerDetailMutation(() => resetServerHostKey(serverId));
}

export function useDecommissionServer(serverId: string) {
  return useServerDetailMutation(() => decommissionServer(serverId));
}

export function useServerHealthCheck(serverId: string) {
  const queryClient = useQueryClient();
  return useMutation<ServerHealthResult, ApiError, void>({
    mutationFn: () => checkServerHealth(serverId),
    onSuccess: (result) => syncServerCache(queryClient, result.server),
  });
}
