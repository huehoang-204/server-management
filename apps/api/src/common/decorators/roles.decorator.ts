import { SetMetadata } from '@nestjs/common';
import { type RoleCode } from '@sms/shared-types';

import { REQUIRED_ROLES_KEY } from '../constants/metadata-keys';

/**
 * User phải thuộc MỘT trong các role liệt kê. Ưu tiên @Permissions(); chỉ dùng @Roles()
 * cho thao tác gắn chặt với role (vd: chỉ SUPER_ADMIN).
 */
export const Roles = (...roles: [RoleCode, ...RoleCode[]]): MethodDecorator & ClassDecorator =>
  SetMetadata(REQUIRED_ROLES_KEY, roles);
