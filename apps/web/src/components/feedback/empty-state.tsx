import { Inbox } from 'lucide-react';
import { type ReactNode } from 'react';

import { StatePanel } from './state-panel';

export function EmptyState({
  title = 'Không có dữ liệu',
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return <StatePanel icon={Inbox} title={title} description={description} action={action} />;
}
