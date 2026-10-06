import { RefreshCw, TriangleAlert } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { StatePanel } from './state-panel';

export function ErrorState({
  message = 'Không tải được dữ liệu',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <StatePanel
      icon={TriangleAlert}
      title="Đã xảy ra lỗi"
      description={message}
      action={
        onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw aria-hidden />
            Thử lại
          </Button>
        ) : null
      }
    />
  );
}
