import { type ArgumentsHost, HttpStatus, Logger, NotFoundException } from '@nestjs/common';
import { ErrorCode } from '@sms/shared-types';

import { DomainException } from '../exceptions/domain.exception';

import { AllExceptionsFilter } from './all-exceptions.filter';

function createHostMock() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('trả mã lỗi, message và details của DomainException', () => {
    const { host, status, json } = createHostMock();
    const details = [{ field: 'email', message: 'email must be an email' }];

    filter.catch(new DomainException(ErrorCode.VALIDATION_FAILED, undefined, details), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      success: false,
      error: { code: ErrorCode.VALIDATION_FAILED, message: 'Dữ liệu không hợp lệ', details },
    });
  });

  it('ánh xạ HttpException của framework sang ErrorCode theo status', () => {
    const { host, status, json } = createHostMock();

    filter.catch(new NotFoundException('Cannot GET /api/unknown'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(json).toHaveBeenCalledWith({
      success: false,
      error: { code: ErrorCode.NOT_FOUND, message: 'Cannot GET /api/unknown' },
    });
  });

  it('không lộ message/stack của lỗi không xác định', () => {
    const { host, status, json } = createHostMock();

    filter.catch(new Error('connection string postgres://secret@db leaked'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    const payload = json.mock.calls[0]?.[0] as { error: { code: string; message: string } };
    expect(payload.error).toEqual({ code: ErrorCode.INTERNAL_ERROR, message: 'Lỗi hệ thống' });
    expect(JSON.stringify(payload)).not.toContain('secret');
  });
});
