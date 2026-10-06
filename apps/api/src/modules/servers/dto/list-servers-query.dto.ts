import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

export class ListServersQueryDto {
  /** Mặc định ẩn server đã ngừng sử dụng. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === true || value === 'true')
  @IsBoolean()
  includeDecommissioned: boolean = false;
}
