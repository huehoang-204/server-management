import { Injectable } from '@nestjs/common';
import {
  isPermissionCode,
  PERMISSION_DEFINITIONS,
  type PermissionDefinition,
} from '@sms/shared-types';

import { PermissionsRepository } from './permissions.repository';

@Injectable()
export class PermissionsService {
  constructor(private readonly repository: PermissionsRepository) {}

  /** Chỉ trả permission vừa có trong DB vừa được code hiểu (bỏ qua mã lạ do sửa tay). */
  async listDefinitions(): Promise<PermissionDefinition[]> {
    const stored = await this.repository.findAll();
    const knownCodes = new Set(
      stored.map((permission) => permission.code).filter(isPermissionCode),
    );
    return PERMISSION_DEFINITIONS.filter((definition) => knownCodes.has(definition.code));
  }
}
