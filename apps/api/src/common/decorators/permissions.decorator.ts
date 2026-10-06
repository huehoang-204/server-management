import { SetMetadata } from '@nestjs/common';
import { type PermissionCode } from '@sms/shared-types';

import { REQUIRED_PERMISSIONS_KEY } from '../constants/metadata-keys';

/** User phải có TẤT CẢ permission liệt kê. Kiểm tra bởi PermissionsGuard (global). */
export const Permissions = (
  ...permissions: [PermissionCode, ...PermissionCode[]]
): MethodDecorator & ClassDecorator => SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);
