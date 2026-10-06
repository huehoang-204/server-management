'use client';

import {
  type ListUsersQuery,
  PermissionCode,
  UserStatus,
  type UserSummary,
} from '@sms/shared-types';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';

import { Pagination } from '@/components/data-display/pagination';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { FullPageLoader } from '@/components/feedback/full-page-loader';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { useHasPermissions } from '@/features/auth/hooks/use-permissions';
import { useRoles } from '@/features/permissions/hooks/use-roles';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

import { useUsersList } from '../hooks/use-users-list';
import { type UserStatusAction } from '../services/users.api';

import { ChangeRoleDialog } from './change-role-dialog';
import { CreateUserDialog } from './create-user-dialog';
import { EditUserDialog } from './edit-user-dialog';
import { PasswordResetDialog } from './password-reset-dialog';
import { ALL_ROLES_VALUE } from './role-select';
import { type UserDialogType } from './user-row-actions';
import { UserStatusDialog } from './user-status-dialog';
import { UsersTable } from './users-table';
import { ALL_STATUSES_VALUE, type UserFilters, UsersToolbar } from './users-toolbar';

const PAGE_SIZE = 20;
const INITIAL_FILTERS: UserFilters = {
  search: '',
  status: ALL_STATUSES_VALUE,
  roleId: ALL_ROLES_VALUE,
};

function isUserStatus(value: string): value is UserStatus {
  return (Object.values(UserStatus) as string[]).includes(value);
}

const STATUS_ACTIONS: readonly UserDialogType[] = ['disable', 'enable', 'archive'];

function isStatusAction(type: UserDialogType): type is UserStatusAction {
  return STATUS_ACTIONS.includes(type);
}

function toListQuery(filters: UserFilters, page: number): ListUsersQuery {
  return {
    page,
    limit: PAGE_SIZE,
    search: filters.search.trim() || undefined,
    status: isUserStatus(filters.status) ? filters.status : undefined,
    roleId: filters.roleId === ALL_ROLES_VALUE ? undefined : filters.roleId,
  };
}

interface ActiveDialog {
  type: UserDialogType;
  user: UserSummary;
}

export function UsersPageContent() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [activeDialog, setActiveDialog] = useState<ActiveDialog | null>(null);
  const canViewRoles = useHasPermissions(PermissionCode.ROLE_VIEW);
  const canCreate = useHasPermissions(PermissionCode.USER_CREATE) && canViewRoles;

  const debouncedFilters = useDebouncedValue(filters);
  const usersQuery = useUsersList(toListQuery(debouncedFilters, page));
  const rolesQuery = useRoles({ enabled: canViewRoles });
  const roles = rolesQuery.data ?? [];

  const changeFilters = (next: UserFilters) => {
    setFilters(next);
    setPage(1);
  };
  const closeDialog = () => setActiveDialog(null);

  return (
    <>
      <PageHeader
        title="Người dùng"
        description="Quản lý tài khoản, role và trạng thái."
        actions={
          canCreate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <UserPlus aria-hidden />
              Thêm user
            </Button>
          ) : null
        }
      />
      <div className="grid gap-4">
        <UsersToolbar filters={filters} roles={roles} onChange={changeFilters} />
        {usersQuery.isPending ? (
          <FullPageLoader />
        ) : usersQuery.isError ? (
          <ErrorState
            message={usersQuery.error.message}
            onRetry={() => void usersQuery.refetch()}
          />
        ) : usersQuery.data.items.length === 0 ? (
          <EmptyState title="Không tìm thấy user" description="Thử đổi từ khoá hoặc bộ lọc." />
        ) : (
          <>
            <UsersTable
              users={usersQuery.data.items}
              onAction={(user, type) => setActiveDialog({ user, type })}
            />
            <Pagination
              meta={usersQuery.data.meta}
              onPageChange={setPage}
              disabled={usersQuery.isFetching}
            />
          </>
        )}
      </div>

      <CreateUserDialog open={createOpen} onOpenChange={setCreateOpen} roles={roles} />
      {activeDialog?.type === 'edit' ? (
        <EditUserDialog key={activeDialog.user.id} user={activeDialog.user} onClose={closeDialog} />
      ) : null}
      {activeDialog?.type === 'role' ? (
        <ChangeRoleDialog user={activeDialog.user} roles={roles} onClose={closeDialog} />
      ) : null}
      {activeDialog?.type === 'password' ? (
        <PasswordResetDialog user={activeDialog.user} onClose={closeDialog} />
      ) : null}
      {activeDialog && isStatusAction(activeDialog.type) ? (
        <UserStatusDialog
          user={activeDialog.user}
          action={activeDialog.type}
          onClose={closeDialog}
        />
      ) : null}
    </>
  );
}
