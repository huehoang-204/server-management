import { type UpdateUserRequest } from '@sms/shared-types';
import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Length, MaxLength } from 'class-validator';

import { trimAndLowerCase, trimString } from '../../../common/dto/string-transforms';

/** Username không đổi được (sau này dùng để map tài khoản Linux). */
export class UpdateUserDto implements UpdateUserRequest {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @Length(1, 128)
  fullName?: string;

  @IsOptional()
  @Transform(trimAndLowerCase)
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @MaxLength(255)
  email?: string;
}
