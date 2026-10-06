import {
  type ChangeUserRoleRequest,
  type CreateUserRequest,
  type CreateUserResult,
  type ListUsersQuery,
  type PaginatedResult,
  type PasswordSetupLink,
  type UpdateUserRequest,
  type UserSummary,
} from '@sms/shared-types';

import { apiRequest, apiRequestPage } from '@/services/http-client';
import { buildQueryString } from '@/utils/build-query-string';

export type UserStatusAction = 'disable' | 'enable' | 'archive';

export function listUsers(query: ListUsersQuery): Promise<PaginatedResult<UserSummary>> {
  return apiRequestPage<UserSummary>(`/users${buildQueryString({ ...query })}`);
}

export function createUser(request: CreateUserRequest): Promise<CreateUserResult> {
  return apiRequest<CreateUserResult>('/users', { method: 'POST', body: request });
}

export function updateUser(userId: string, request: UpdateUserRequest): Promise<UserSummary> {
  return apiRequest<UserSummary>(`/users/${userId}`, { method: 'PATCH', body: request });
}

export function changeUserRole(
  userId: string,
  request: ChangeUserRoleRequest,
): Promise<UserSummary> {
  return apiRequest<UserSummary>(`/users/${userId}/role`, { method: 'PATCH', body: request });
}

export function changeUserStatus(userId: string, action: UserStatusAction): Promise<UserSummary> {
  return apiRequest<UserSummary>(`/users/${userId}/${action}`, { method: 'POST' });
}

export function issuePasswordReset(userId: string): Promise<PasswordSetupLink> {
  return apiRequest<PasswordSetupLink>(`/users/${userId}/password-reset`, { method: 'POST' });
}
