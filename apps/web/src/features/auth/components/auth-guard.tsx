'use client';

import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';

import { FullPageLoader } from '@/components/feedback/full-page-loader';
import { ROUTES } from '@/config/routes';
import { useAuthStore } from '@/stores/auth.store';

import { useSessionBootstrap } from '../hooks/use-session-bootstrap';

/**
 * Bảo vệ các trang cần đăng nhập (phía client — access token chỉ ở memory).
 * API vẫn tự kiểm tra quyền; guard này chỉ điều hướng UI.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const status = useSessionBootstrap();
  const mustChangePassword = useAuthStore((state) => state.user?.mustChangePassword ?? false);
  const router = useRouter();
  const pathname = usePathname();
  const onChangePasswordPage = pathname === ROUTES.changePassword;

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace(`${ROUTES.login}?next=${encodeURIComponent(pathname)}`);
    } else if (status === 'authenticated' && mustChangePassword && !onChangePasswordPage) {
      router.replace(ROUTES.changePassword);
    }
  }, [status, mustChangePassword, onChangePasswordPage, pathname, router]);

  const canRender = status === 'authenticated' && (!mustChangePassword || onChangePasswordPage);
  return canRender ? children : <FullPageLoader />;
}
