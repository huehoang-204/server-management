import { SetMetadata } from '@nestjs/common';

import { ANY_AUTHENTICATED_KEY } from '../constants/metadata-keys';

/**
 * Route dành cho mọi user đã đăng nhập, không cần permission cụ thể.
 * Route không có @Public / @AnyAuthenticated / @Permissions / @Roles bị từ chối (deny by default).
 */
export const AnyAuthenticated = (): MethodDecorator & ClassDecorator =>
  SetMetadata(ANY_AUTHENTICATED_KEY, true);
