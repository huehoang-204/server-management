import { type ChangePasswordRequest, PASSWORD_POLICY } from '@sms/shared-types';
import { IsString, Length } from 'class-validator';

export class ChangePasswordDto implements ChangePasswordRequest {
  @IsString()
  @Length(1, PASSWORD_POLICY.maxLength)
  currentPassword!: string;

  @IsString()
  @Length(PASSWORD_POLICY.minLength, PASSWORD_POLICY.maxLength, {
    message: `Mật khẩu mới phải dài ${PASSWORD_POLICY.minLength}–${PASSWORD_POLICY.maxLength} ký tự`,
  })
  newPassword!: string;
}
