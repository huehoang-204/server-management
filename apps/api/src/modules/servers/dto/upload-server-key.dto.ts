import { type UploadServerKeyRequest } from '@sms/shared-types';
import { IsOptional, IsString, Length } from 'class-validator';

export class UploadServerKeyDto implements UploadServerKeyRequest {
  @IsString()
  @Length(64, 16 * 1024)
  privateKey!: string;

  @IsOptional()
  @IsString()
  @Length(1, 1024)
  passphrase?: string;
}
