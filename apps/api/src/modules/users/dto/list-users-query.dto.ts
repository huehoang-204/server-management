import {
  type ListUsersQuery,
  type SortOrder,
  USER_SORT_FIELDS,
  type UserSortField,
  UserStatus,
} from '@sms/shared-types';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { trimString } from '../../../common/dto/string-transforms';

export class ListUsersQueryDto extends PaginationQueryDto implements ListUsersQuery {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trimString)
  search?: string;

  @IsOptional()
  @IsIn(Object.values(UserStatus))
  status?: UserStatus;

  @IsOptional()
  @IsUUID()
  roleId?: string;

  @IsOptional()
  @IsIn(USER_SORT_FIELDS)
  sortBy: UserSortField = 'createdAt';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder: SortOrder = 'desc';
}
