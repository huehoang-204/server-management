import { type ServerMetricSnapshot } from '@sms/shared-types';
import { Users } from 'lucide-react';

import { StatTile } from '@/components/data-display/stat-tile';

/** "Online" = có phiên đăng nhập; "đang dùng" = có process tiêu tốn tài nguyên (kể cả chạy nền). */
export function UsersTile({ users }: { users: ServerMetricSnapshot['users'] }) {
  return (
    <StatTile
      label="Người dùng"
      icon={Users}
      value={users.active}
      unit="đang dùng tài nguyên"
      footer={`${users.online} người đang đăng nhập`}
    />
  );
}
