import { type CallHandler, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { firstValueFrom, of } from 'rxjs';

import { ResponseInterceptor } from './response.interceptor';

class SampleController {
  handle(): void {}
}

function createContext(): ExecutionContext {
  return {
    getHandler: () => SampleController.prototype.handle,
    getClass: () => SampleController,
  } as unknown as ExecutionContext;
}

function handlerReturning(value: unknown): CallHandler {
  return { handle: () => of(value) };
}

describe('ResponseInterceptor', () => {
  const reflector = new Reflector();
  const interceptor = new ResponseInterceptor(reflector);

  afterEach(() => jest.restoreAllMocks());

  it('bọc dữ liệu thành { success: true, data }', async () => {
    const result = await firstValueFrom(
      interceptor.intercept(createContext(), handlerReturning({ id: 'server-1' })),
    );
    expect(result).toEqual({ success: true, data: { id: 'server-1' } });
  });

  it('tách items/meta của kết quả phân trang', async () => {
    const meta = { page: 1, limit: 20, total: 1 };
    const result = await firstValueFrom(
      interceptor.intercept(createContext(), handlerReturning({ items: [{ id: 'u1' }], meta })),
    );
    expect(result).toEqual({ success: true, data: [{ id: 'u1' }], meta });
  });

  it('trả data null khi handler không trả gì', async () => {
    const result = await firstValueFrom(
      interceptor.intercept(createContext(), handlerReturning(undefined)),
    );
    expect(result).toEqual({ success: true, data: null });
  });

  it('giữ nguyên response khi có @SkipResponseEnvelope()', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
    const result = await firstValueFrom(
      interceptor.intercept(createContext(), handlerReturning({ status: 'ok' })),
    );
    expect(result).toEqual({ status: 'ok' });
  });
});
