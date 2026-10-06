import Link from 'next/link';
import { type ReactNode } from 'react';

import { APP_INFO } from '@/config/app-info';
import { DEFAULT_AUTHENTICATED_ROUTE } from '@/config/routes';

/** Thanh trên cùng. Sidebar, server selector, notification bổ sung ở Phase 7. */
export function AppHeader({ actions }: { actions?: ReactNode }) {
  return (
    <header className="flex h-14 items-center justify-between border-b bg-card px-4 md:px-6">
      <Link href={DEFAULT_AUTHENTICATED_ROUTE} className="font-semibold">
        {APP_INFO.name}
        <span className="ml-2 hidden text-sm font-normal text-muted-foreground sm:inline">
          {APP_INFO.organization}
        </span>
      </Link>
      {actions}
    </header>
  );
}
