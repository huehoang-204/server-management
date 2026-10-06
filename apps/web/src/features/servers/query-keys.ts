export const serverQueryKeys = {
  all: ['servers'] as const,
  list: (includeDecommissioned: boolean) =>
    [...serverQueryKeys.all, 'list', { includeDecommissioned }] as const,
  detail: (serverId: string) => [...serverQueryKeys.all, 'detail', serverId] as const,
};
