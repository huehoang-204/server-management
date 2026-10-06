import { SetMetadata } from '@nestjs/common';

import { IS_PUBLIC_KEY } from '../constants/metadata-keys';

/** Bỏ qua xác thực JWT. Mặc định mọi route đều yêu cầu đăng nhập. */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);
