import { type ChangeUserRoleRequest } from '@sms/shared-types';
import { IsUUID } from 'class-validator';

export class ChangeUserRoleDto implements ChangeUserRoleRequest {
  @IsUUID()
  roleId!: string;
}
