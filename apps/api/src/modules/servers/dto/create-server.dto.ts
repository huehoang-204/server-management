import {
  type CreateServerRequest,
  LINUX_USERNAME_PATTERN,
  SERVER_NAME_PATTERN,
  ServerConnectionType,
} from '@sms/shared-types';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsIP,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { trimString } from '../../../common/dto/string-transforms';
import { IsHost } from '../../../common/validators/is-host.validator';
import { SSH_FINGERPRINT_PATTERN } from '../../../infrastructure/ssh/ssh-fingerprint';

export class CreateServerDto implements CreateServerRequest {
  @Transform(trimString)
  @Matches(SERVER_NAME_PATTERN, {
    message: 'Tên 2–64 ký tự: chữ, số, dấu chấm, gạch dưới, gạch ngang',
  })
  name!: string;

  @Transform(trimString)
  @IsHost()
  hostname!: string;

  @IsOptional()
  @Transform(trimString)
  @IsIP()
  ipAddress?: string;

  @IsIn([ServerConnectionType.SSH, ServerConnectionType.LOCAL])
  connectionType!: ServerConnectionType;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65_535)
  sshPort?: number;

  @IsOptional()
  @Transform(trimString)
  @Matches(LINUX_USERNAME_PATTERN, { message: 'Username Linux không hợp lệ' })
  sshUsername?: string;

  @IsOptional()
  @Transform(trimString)
  @Matches(SSH_FINGERPRINT_PATTERN, { message: 'Fingerprint dạng SHA256:<43 ký tự base64>' })
  hostKeyFingerprint?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @Length(0, 128)
  location?: string;

  @IsOptional()
  @IsBoolean()
  monitoringEnabled?: boolean;
}
