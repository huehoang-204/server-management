import { Controller, Get, Inject } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { type ThresholdSettings } from '@sms/shared-types';

import { AnyAuthenticated } from '../../common/decorators/any-authenticated.decorator';
import { alertConfig } from '../../config/alert.config';
import { monitoringConfig } from '../../config/monitoring.config';

@Controller('settings')
export class SettingsController {
  constructor(
    @Inject(alertConfig.KEY) private readonly thresholds: ConfigType<typeof alertConfig>,
    @Inject(monitoringConfig.KEY) private readonly monitoring: ConfigType<typeof monitoringConfig>,
  ) {}

  /** Frontend tô màu WARNING/CRITICAL theo ngưỡng này, không tự định nghĩa ngưỡng. */
  @AnyAuthenticated()
  @Get('thresholds')
  thresholdSettings(): ThresholdSettings {
    return { ...this.thresholds, monitorIntervalMs: this.monitoring.intervalMs };
  }
}
