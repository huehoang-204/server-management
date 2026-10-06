'use client';

import { type PermissionCode } from '@sms/shared-types';
import { type ReactNode } from 'react';

import { ForbiddenState } from '@/components/feedback/forbidden-state';

import { Can } from './can';

/** Bọc nội dung một trang: thiếu quyền → hiển thị trạng thái "không có quyền". */
export function RequirePermission({
  permissions,
  children,
}: {
  permissions: PermissionCode[];
  children: ReactNode;
}) {
  return (
    <Can permissions={permissions} fallback={<ForbiddenState />}>
      {children}
    </Can>
  );
}
