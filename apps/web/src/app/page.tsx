import { redirect } from 'next/navigation';

import { DEFAULT_AUTHENTICATED_ROUTE } from '@/config/routes';

/** AuthGuard của trang đích sẽ chuyển về /login nếu chưa đăng nhập. */
export default function HomePage() {
  redirect(DEFAULT_AUTHENTICATED_ROUTE);
}
