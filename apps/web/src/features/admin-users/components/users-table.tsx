import { type UserSummary } from '@sms/shared-types';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDateTime } from '@/utils/format-date-time';

import { type UserDialogType, UserRowActions } from './user-row-actions';
import { UserStatusBadge } from './user-status-badge';

interface UsersTableProps {
  users: UserSummary[];
  onAction: (user: UserSummary, type: UserDialogType) => void;
}

export function UsersTable({ users, onAction }: UsersTableProps) {
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Người dùng</TableHead>
            <TableHead className="hidden md:table-cell">Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead className="hidden lg:table-cell">Đăng nhập gần nhất</TableHead>
            <TableHead className="w-12">
              <span className="sr-only">Thao tác</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell>
                <div className="font-medium">{user.fullName}</div>
                <div className="text-xs text-muted-foreground">{user.username}</div>
              </TableCell>
              <TableCell className="hidden md:table-cell">{user.email}</TableCell>
              <TableCell>{user.role.name}</TableCell>
              <TableCell>
                <UserStatusBadge status={user.status} />
              </TableCell>
              <TableCell className="hidden text-muted-foreground lg:table-cell">
                {formatDateTime(user.lastLoginAt, 'Chưa đăng nhập')}
              </TableCell>
              <TableCell className="text-right">
                <UserRowActions user={user} onSelect={(type) => onAction(user, type)} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
