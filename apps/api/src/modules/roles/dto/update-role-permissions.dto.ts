import {
  PermissionCode,
  type PermissionCode as PermissionCodeValue,
  type UpdateRolePermissionsRequest,
} from '@sms/shared-types';
import { ArrayUnique, IsArray, IsIn } from 'class-validator';

export class UpdateRolePermissionsDto implements UpdateRolePermissionsRequest {
  @IsArray()
  @ArrayUnique()
  @IsIn(Object.values(PermissionCode), { each: true })
  permissionCodes!: PermissionCodeValue[];
}
