import { Controller, Get } from '@nestjs/common';
import { PermissionCode, type PermissionDefinition } from '@sms/shared-types';

import { Permissions } from '../../common/decorators/permissions.decorator';

import { PermissionsService } from './permissions.service';

@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Permissions(PermissionCode.ROLE_VIEW)
  @Get()
  list(): Promise<PermissionDefinition[]> {
    return this.permissionsService.listDefinitions();
  }
}
