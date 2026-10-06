import { Lock } from 'lucide-react';

import { StatePanel } from './state-panel';

export function ForbiddenState() {
  return (
    <StatePanel
      icon={Lock}
      title="Bạn không có quyền truy cập"
      description="Liên hệ quản trị viên nếu bạn cần quyền này."
    />
  );
}
