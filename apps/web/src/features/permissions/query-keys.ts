export const roleQueryKeys = {
  all: ['roles'] as const,
  list: () => [...roleQueryKeys.all, 'list'] as const,
};

export const permissionQueryKeys = {
  definitions: ['permissions', 'definitions'] as const,
};
