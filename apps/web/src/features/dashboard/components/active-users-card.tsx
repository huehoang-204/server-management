import { type ActiveUser } from '@sms/shared-types';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatBytes } from '@/utils/format-bytes';
import { formatDateTime } from '@/utils/format-date-time';
import { formatDuration } from '@/utils/format-relative-time';

import { UserActivityBadge } from './user-activity-badge';

/** `ps` in số UID khi UID không có tài khoản Linux — thường là process trong container Docker. */
const NUMERIC_UID = /^\d+$/;

function UserIdentity({ user }: { user: ActiveUser }) {
  if (NUMERIC_UID.test(user.linuxUsername)) {
    return (
      <div>
        <div className="font-medium">UID {user.linuxUsername}</div>
        <div className="text-xs text-muted-foreground">
          Không có tài khoản — thường là container
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="font-medium">{user.linuxUsername}</div>
      {user.fullName ? <div className="text-xs text-muted-foreground">{user.fullName}</div> : null}
    </div>
  );
}

function SessionCell({ user, now }: { user: ActiveUser; now: number }) {
  const first = user.sessions[0];
  if (!first) return <span className="text-muted-foreground">Không đăng nhập</span>;
  return (
    <div className="grid">
      <span>{formatDuration((now - new Date(first.loginAt).getTime()) / 1000)}</span>
      <span className="text-xs text-muted-foreground">
        từ {formatDateTime(first.loginAt)}
        {first.remoteHost ? ` · ${first.remoteHost}` : ''}
        {user.sessions.length > 1 ? ` · ${user.sessions.length} phiên` : ''}
      </span>
    </div>
  );
}

/** Ai đang dùng server: phân biệt online-rảnh / đang dùng / chạy nền; sắp theo CPU. */
export function ActiveUsersCard({ users, now }: { users: ActiveUser[]; now: number }) {
  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle className="text-base">Người dùng đang sử dụng</CardTitle>
        <CardDescription>
          Tính cả process chạy nền (nohup, tmux…), không chỉ người đang đăng nhập. CPU = % công suất
          toàn máy.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {users.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Không có ai đang dùng tài nguyên
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Phiên đăng nhập</TableHead>
                  <TableHead className="text-right">CPU</TableHead>
                  <TableHead className="text-right">RAM</TableHead>
                  <TableHead className="text-right">VRAM</TableHead>
                  <TableHead className="text-right">Process</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.linuxUsername}>
                    <TableCell>
                      <UserIdentity user={user} />
                    </TableCell>
                    <TableCell>
                      <UserActivityBadge state={user.state} />
                    </TableCell>
                    <TableCell>
                      <SessionCell user={user} now={now} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {user.cpuPercent.toFixed(1)}%
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBytes(user.memoryRssBytes)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {user.gpuMemoryBytes > 0 ? formatBytes(user.gpuMemoryBytes) : '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{user.processCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
