import { PermissionCode as P } from '@sms/shared-types';

import { PermissionCacheService } from './permission-cache.service';
import { type PermissionsRepository } from './permissions.repository';

describe('PermissionCacheService', () => {
  function setup(codes: string[]) {
    const repository = {
      findCodesByRoleId: jest.fn(async () => codes),
    } as unknown as jest.Mocked<PermissionsRepository>;
    return { cache: new PermissionCacheService(repository), repository };
  }

  it('chỉ truy vấn DB một lần cho cùng role', async () => {
    const { cache, repository } = setup([P.SERVER_VIEW]);
    await cache.getForRole('role-1');
    await cache.getForRole('role-1');
    expect(repository.findCodesByRoleId).toHaveBeenCalledTimes(1);
  });

  it('invalidate → lần sau đọc lại từ DB', async () => {
    const { cache, repository } = setup([P.SERVER_VIEW]);
    await cache.getForRole('role-1');
    cache.invalidate('role-1');
    await cache.getForRole('role-1');
    expect(repository.findCodesByRoleId).toHaveBeenCalledTimes(2);
  });

  it('bỏ qua mã permission lạ trong DB', async () => {
    const { cache } = setup([P.SERVER_VIEW, 'HACKED_PERMISSION']);
    expect(await cache.listForRole('role-1')).toEqual([P.SERVER_VIEW]);
  });
});
