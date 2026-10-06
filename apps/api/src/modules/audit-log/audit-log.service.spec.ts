import { ErrorCode } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';
import { AuditAction, AuditStatus } from '../../generated/prisma/client';

import { type AuditLogRepository } from './audit-log.repository';
import { AuditLogService } from './audit-log.service';

const ENTRY = {
  action: AuditAction.DISABLE_USER,
  actor: { type: 'USER' as const, id: 'admin-1', username: 'admin' },
  target: { type: 'USER', id: 'root-1' },
};

function setup() {
  const repository = {
    create: jest.fn(async () => undefined),
  } as unknown as jest.Mocked<AuditLogRepository>;
  return { service: new AuditLogService(repository), repository };
}

describe('AuditLogService', () => {
  it('recordIfForbidden: lỗi 403 → ghi DENIED kèm lý do', async () => {
    const { service, repository } = setup();
    await service.recordIfForbidden(
      new DomainException(ErrorCode.FORBIDDEN, 'Chỉ SUPER_ADMIN'),
      ENTRY,
    );

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: AuditAction.DISABLE_USER,
        status: AuditStatus.DENIED,
        actorId: 'admin-1',
        metadata: { reason: 'Chỉ SUPER_ADMIN' },
      }),
    );
  });

  it.each([
    ['validation', new DomainException(ErrorCode.VALIDATION_FAILED)],
    ['not found', new DomainException(ErrorCode.USER_NOT_FOUND)],
    ['lỗi hệ thống', new Error('boom')],
  ])('recordIfForbidden: %s → không ghi', async (_label, error) => {
    const { service, repository } = setup();
    await service.recordIfForbidden(error, ENTRY);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('record: lỗi ghi DB không làm hỏng nghiệp vụ', async () => {
    const { service, repository } = setup();
    repository.create.mockRejectedValueOnce(new Error('db down'));
    jest.spyOn(service['logger'], 'error').mockImplementation(() => undefined);
    await expect(
      service.record({ ...ENTRY, status: AuditStatus.SUCCESS }),
    ).resolves.toBeUndefined();
  });
});
