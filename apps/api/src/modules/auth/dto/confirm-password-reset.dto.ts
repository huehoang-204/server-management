import { type ConfirmPasswordResetRequest, PASSWORD_POLICY } from '@sms/shared-types';
import { IsString, Length } from 'class-validator';

export class ConfirmPasswordResetDto implements ConfirmPasswordResetRequest {
  @IsString()
  @Length(16, 128)
  token!: string;

  @IsString()
  @Length(PASSWORD_POLICY.minLength, PASSWORD_POLICY.maxLength, {
    message: `Mật khẩu mới phải dài ${PASSWORD_POLICY.minLength}–${PASSWORD_POLICY.maxLength} ký tự`,
  })
  newPassword!: string;
}
