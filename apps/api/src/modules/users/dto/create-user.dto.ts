import { type CreateUserRequest, USERNAME_PATTERN } from '@sms/shared-types';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, IsUUID, Length, Matches, MaxLength } from 'class-validator';

import { trimAndLowerCase, trimString } from '../../../common/dto/string-transforms';

export class CreateUserDto implements CreateUserRequest {
  @Transform(trimAndLowerCase)
  @IsString()
  @Matches(USERNAME_PATTERN, {
    message: 'Username 3–64 ký tự: chữ thường, số, dấu chấm, gạch dưới, gạch ngang',
  })
  username!: string;

  @Transform(trimString)
  @IsString()
  @Length(1, 128)
  fullName!: string;

  @Transform(trimAndLowerCase)
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @MaxLength(255)
  email!: string;

  @IsUUID()
  roleId!: string;
}
