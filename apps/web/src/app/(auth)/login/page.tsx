import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { APP_INFO } from '@/config/app-info';
import { LoginForm } from '@/features/auth/components/login-form';

export const metadata: Metadata = { title: 'Đăng nhập' };

export default function LoginPage() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{APP_INFO.name}</CardTitle>
        <CardDescription>{APP_INFO.organization} — đăng nhập để tiếp tục</CardDescription>
      </CardHeader>
      <CardContent>
        {/* LoginForm đọc ?next= bằng useSearchParams → cần Suspense khi prerender. */}
        <Suspense>
          <LoginForm />
        </Suspense>
      </CardContent>
    </Card>
  );
}
