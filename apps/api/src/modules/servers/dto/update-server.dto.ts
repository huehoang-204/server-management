import { OmitType, PartialType } from '@nestjs/mapped-types';
import { type UpdateServerRequest } from '@sms/shared-types';

import { CreateServerDto } from './create-server.dto';

/** connectionType cố định sau khi tạo (đổi kiểu = tạo server mới). */
export class UpdateServerDto
  extends PartialType(OmitType(CreateServerDto, ['connectionType'] as const))
  implements UpdateServerRequest {}
