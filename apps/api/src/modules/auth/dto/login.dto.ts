import { type LoginRequest } from '@sms/shared-types';
import { IsString, Length } from 'class-validator';

/** Không áp chính sách độ mạnh khi đăng nhập — chỉ giới hạn độ dài để chặn payload quá lớn. */
export class LoginDto implements LoginRequest {
  @IsString()
  @Length(1, 64)
  username!: string;

  @IsString()
  @Length(1, 128)
  password!: string;
}
