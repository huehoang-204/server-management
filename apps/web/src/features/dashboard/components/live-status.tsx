'use client';

import { useNow } from '@/hooks/use-now';
import { useRealtimeStore } from '@/stores/realtime.store';
import { cn } from '@/utils/cn';
import { formatRelativeTime } from '@/utils/format-relative-time';

/** Một lần cập nhật cũ hơn ngưỡng này được coi là "chậm" dù socket vẫn nối. */
const STALE_AFTER_MS = 20_000;

export function LiveStatus({ lastUpdate }: { lastUpdate: string | null }) {
  const connectionState = useRealtimeStore((state) => state.connectionState);
  const now = useNow(1_000);
  const isFresh = lastUpdate !== null && now - new Date(lastUpdate).getTime() < STALE_AFTER_MS;
  const live = connectionState === 'connected' && isFresh;

  return (
    <span
      className="inline-flex items-center gap-2 text-sm text-muted-foreground"
      aria-live="polite"
    >
      <span className="relative flex size-2.5" aria-hidden>
        {live ? (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-status-online opacity-60" />
        ) : null}
        <span
          className={cn(
            'relative inline-flex size-2.5 rounded-full',
            live ? 'bg-status-online' : 'bg-muted-foreground',
          )}
        />
      </span>
      {connectionState === 'connected'
        ? `Realtime · cập nhật ${formatRelativeTime(lastUpdate, now, 'đang chờ số liệu')}`
        : connectionState === 'connecting'
          ? 'Đang kết nối realtime…'
          : 'Mất kết nối realtime — đang thử lại'}
    </span>
  );
}
