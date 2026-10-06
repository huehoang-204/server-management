'use client';

import { type PermissionCode } from '@sms/shared-types';
import { type ReactNode } from 'react';

import { useHasPermissions } from '../hooks/use-permissions';

interface CanProps {
  permissions: PermissionCode[];
  children: ReactNode;
  fallback?: ReactNode;
}

/** Ẩn phần UI khi thiếu quyền. Chỉ là UX — API vẫn tự từ chối. */
export function Can({ permissions, children, fallback = null }: CanProps) {
  return useHasPermissions(...permissions) ? children : fallback;
}
