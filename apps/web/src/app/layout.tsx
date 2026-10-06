import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { APP_INFO } from '@/config/app-info';

import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: `${APP_INFO.name} – ${APP_INFO.organization}`,
  description: 'Quản lý và giám sát server của Lab',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
