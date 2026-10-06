import { type ListUsersQuery } from '@sms/shared-types';

export const userQueryKeys = {
  all: ['users'] as const,
  list: (query: ListUsersQuery) => [...userQueryKeys.all, 'list', query] as const,
};
