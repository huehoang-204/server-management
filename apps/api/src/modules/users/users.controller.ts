import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  type CreateUserResult,
  type PaginatedResult,
  type PasswordSetupLink,
  PermissionCode,
  type UserSummary,
} from '@sms/shared-types';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { RequestMeta } from '../../common/decorators/request-meta.decorator';
import { UuidParam } from '../../common/decorators/uuid-param.decorator';
import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { type RequestMeta as RequestMetaValue } from '../../common/types/request-meta.type';

import { ChangeUserRoleDto } from './dto/change-user-role.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserAdministrationService } from './user-administration.service';
import { UsersQueryService } from './users-query.service';

/** Thao tác nhạy cảm (tạo link mật khẩu) giới hạn chặt hơn mặc định. */
const PASSWORD_LINK_THROTTLE = { default: { limit: 10, ttl: 60_000 } };

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersQuery: UsersQueryService,
    private readonly userAdministration: UserAdministrationService,
  ) {}

  @Permissions(PermissionCode.USER_VIEW)
  @Get()
  list(@Query() query: ListUsersQueryDto): Promise<PaginatedResult<UserSummary>> {
    return this.usersQuery.list(query);
  }

  @Permissions(PermissionCode.USER_VIEW)
  @Get(':userId')
  get(@UuidParam('userId') userId: string): Promise<UserSummary> {
    return this.usersQuery.get(userId);
  }

  @Permissions(PermissionCode.USER_CREATE)
  @Post()
  create(
    @Body() request: CreateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<CreateUserResult> {
    return this.userAdministration.create(request, { actor, meta });
  }

  @Permissions(PermissionCode.USER_UPDATE)
  @Patch(':userId')
  update(
    @UuidParam('userId') userId: string,
    @Body() request: UpdateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<UserSummary> {
    return this.userAdministration.update(userId, request, { actor, meta });
  }

  @Permissions(PermissionCode.PERMISSION_MANAGE)
  @Patch(':userId/role')
  changeRole(
    @UuidParam('userId') userId: string,
    @Body() request: ChangeUserRoleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<UserSummary> {
    return this.userAdministration.changeRole(userId, request, { actor, meta });
  }

  @Permissions(PermissionCode.USER_DISABLE)
  @Post(':userId/disable')
  @HttpCode(HttpStatus.OK)
  disable(
    @UuidParam('userId') userId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<UserSummary> {
    return this.userAdministration.changeStatus(userId, 'disable', { actor, meta });
  }

  @Permissions(PermissionCode.USER_DISABLE)
  @Post(':userId/enable')
  @HttpCode(HttpStatus.OK)
  enable(
    @UuidParam('userId') userId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<UserSummary> {
    return this.userAdministration.changeStatus(userId, 'enable', { actor, meta });
  }

  @Permissions(PermissionCode.USER_DISABLE)
  @Post(':userId/archive')
  @HttpCode(HttpStatus.OK)
  archive(
    @UuidParam('userId') userId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<UserSummary> {
    return this.userAdministration.changeStatus(userId, 'archive', { actor, meta });
  }

  @Permissions(PermissionCode.USER_UPDATE)
  @Throttle(PASSWORD_LINK_THROTTLE)
  @Post(':userId/password-reset')
  @HttpCode(HttpStatus.OK)
  issuePasswordReset(
    @UuidParam('userId') userId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @RequestMeta() meta: RequestMetaValue,
  ): Promise<PasswordSetupLink> {
    return this.userAdministration.issuePasswordReset(userId, { actor, meta });
  }
}
