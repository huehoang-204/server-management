import { type ReactNode } from 'react';

import { AppHeader } from '@/components/layout/app-header';
import { AppNav } from '@/components/layout/app-nav';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { UserMenu } from '@/features/auth/components/user-menu';
import { RealtimeConnection } from '@/features/realtime/components/realtime-connection';

export default function AuthenticatedLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <RealtimeConnection />
      <div className="min-h-screen bg-muted/40">
        <AppHeader actions={<UserMenu />} />
        <AppNav />
        <main className="mx-auto w-full max-w-7xl min-w-0 p-4 md:p-6">{children}</main>
      </div>
    </AuthGuard>
  );
}
