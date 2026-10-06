import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type ApiSuccessResponse, type PaginatedResult } from '@sms/shared-types';
import { map, type Observable } from 'rxjs';

import { SKIP_RESPONSE_ENVELOPE_KEY } from '../constants/metadata-keys';

function isPaginatedResult(value: unknown): value is PaginatedResult<unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<PaginatedResult<unknown>>;
  return Array.isArray(candidate.items) && typeof candidate.meta?.total === 'number';
}

/** Bọc mọi response thành công thành { success: true, data, meta? }. */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const skipEnvelope = this.reflector.getAllAndOverride<boolean>(SKIP_RESPONSE_ENVELOPE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipEnvelope) return next.handle();

    return next.handle().pipe(map((result: unknown) => this.wrap(result)));
  }

  private wrap(result: unknown): ApiSuccessResponse<unknown> {
    if (isPaginatedResult(result)) {
      return { success: true, data: result.items, meta: result.meta };
    }
    return { success: true, data: result ?? null };
  }
}
