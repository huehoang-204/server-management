import { Body, Controller, Get, Put } from '@nestjs/common';
import { PermissionCode, type RoleSummary } from '@sms/shared-types';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { RequestMeta } from '../../common/decorators/request-meta.decorator';
import { UuidParam } from '../../common/decorators/uuid-param.decorator';
import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { type RequestMeta as RequestMetaValue } from '../../common/types/request-meta.type';

import { UpdateRolePermissionsDto } from './dto/update-role-permissions.dto';
import { RolesService } from './roles.service';

@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Permissions(PermissionCode.ROLE_VIEW)
  @Get()
  list(): Promise<RoleSummary[]> {
    return this.rolesService.list();
  }

  @Permissions(PermissionCode.ROLE_VIEW)
  @Get(':roleId')
  get(@UuidParam('roleId') roleId: string): Promise<RoleSummary> {
    return this.rolesService.get(roleId);
  }

  @Permissions(PermissionCode.PERMISSION_MANAGE)
  @Put(':roleId/permissions')
  updatePermissions(
    @UuidParam('roleId') roleId: string,
    @Body() request: UpdateRolePermissionsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<RoleSummary> {
    return this.rolesService.updatePermissions(roleId, request, actor, meta);
  }
}
