import { SetMetadata } from '@nestjs/common';

import { ALLOW_PENDING_PASSWORD_CHANGE_KEY } from '../constants/metadata-keys';

/** Route vẫn dùng được khi user bị buộc đổi mật khẩu (mustChangePassword = true). */
export const AllowPendingPasswordChange = (): MethodDecorator & ClassDecorator =>
  SetMetadata(ALLOW_PENDING_PASSWORD_CHANGE_KEY, true);
