import {
  type ChangeUserRoleRequest,
  type CreateUserRequest,
  type CreateUserResult,
  type PasswordSetupLink,
  type UpdateUserRequest,
  type UserSummary,
} from '@sms/shared-types';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { roleQueryKeys } from '@/features/permissions/query-keys';
import { type ApiError } from '@/services/api-error';

import { userQueryKeys } from '../query-keys';
import {
  changeUserRole,
  changeUserStatus,
  createUser,
  issuePasswordReset,
  updateUser,
  type UserStatusAction,
} from '../services/users.api';

/** Sau mọi thay đổi user: tải lại danh sách user và số user theo role. */
function useInvalidateUsers() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: userQueryKeys.all }),
      queryClient.invalidateQueries({ queryKey: roleQueryKeys.all }),
    ]);
}

export function useCreateUser() {
  const invalidate = useInvalidateUsers();
  return useMutation<CreateUserResult, ApiError, CreateUserRequest>({
    mutationFn: createUser,
    onSuccess: invalidate,
  });
}

export function useUpdateUser() {
  const invalidate = useInvalidateUsers();
  return useMutation<UserSummary, ApiError, { userId: string; request: UpdateUserRequest }>({
    mutationFn: ({ userId, request }) => updateUser(userId, request),
    onSuccess: invalidate,
  });
}

export function useChangeUserRole() {
  const invalidate = useInvalidateUsers();
  return useMutation<UserSummary, ApiError, { userId: string; request: ChangeUserRoleRequest }>({
    mutationFn: ({ userId, request }) => changeUserRole(userId, request),
    onSuccess: invalidate,
  });
}

export function useChangeUserStatus() {
  const invalidate = useInvalidateUsers();
  return useMutation<UserSummary, ApiError, { userId: string; action: UserStatusAction }>({
    mutationFn: ({ userId, action }) => changeUserStatus(userId, action),
    onSuccess: invalidate,
  });
}

export function useIssuePasswordReset() {
  return useMutation<PasswordSetupLink, ApiError, string>({ mutationFn: issuePasswordReset });
}
