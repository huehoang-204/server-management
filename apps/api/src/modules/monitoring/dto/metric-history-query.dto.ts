import { METRIC_RANGES, type MetricRange } from '@sms/shared-types';
import { IsIn, IsOptional } from 'class-validator';

export class MetricHistoryQueryDto {
  @IsOptional()
  @IsIn(METRIC_RANGES)
  range: MetricRange = '1h';
}
