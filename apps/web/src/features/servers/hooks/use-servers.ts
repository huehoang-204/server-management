import { useQuery } from '@tanstack/react-query';

import { serverQueryKeys } from '../query-keys';
import { getServer, listServers } from '../services/servers.api';

export function useServers(includeDecommissioned = false) {
  return useQuery({
    queryKey: serverQueryKeys.list(includeDecommissioned),
    queryFn: () => listServers(includeDecommissioned),
  });
}

export function useServer(serverId: string) {
  return useQuery({
    queryKey: serverQueryKeys.detail(serverId),
    queryFn: () => getServer(serverId),
  });
}
