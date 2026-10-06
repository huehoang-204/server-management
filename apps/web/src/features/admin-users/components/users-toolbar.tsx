'use client';

import { type RoleSummary, UserStatus } from '@sms/shared-types';
import { Search } from 'lucide-react';

import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { RoleSelect } from './role-select';
import { USER_STATUS_LABELS } from './user-status-badge';

export const ALL_STATUSES_VALUE = '__all__';

export interface UserFilters {
  search: string;
  status: string;
  roleId: string;
}

interface UsersToolbarProps {
  filters: UserFilters;
  roles: RoleSummary[];
  onChange: (filters: UserFilters) => void;
}

export function UsersToolbar({ filters, roles, onChange }: UsersToolbarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1">
        <Search
          className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          placeholder="Tìm theo tên đăng nhập, họ tên, email"
          aria-label="Tìm user"
          className="pl-9"
          value={filters.search}
          onChange={(event) => onChange({ ...filters, search: event.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:w-96">
        <Select value={filters.status} onValueChange={(status) => onChange({ ...filters, status })}>
          <SelectTrigger className="w-full" aria-label="Lọc theo trạng thái">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_STATUSES_VALUE}>Mọi trạng thái</SelectItem>
            {Object.values(UserStatus).map((status) => (
              <SelectItem key={status} value={status}>
                {USER_STATUS_LABELS[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <RoleSelect
          roles={roles}
          value={filters.roleId}
          onValueChange={(roleId) => onChange({ ...filters, roleId })}
          includeAllOption
        />
      </div>
    </div>
  );
}
