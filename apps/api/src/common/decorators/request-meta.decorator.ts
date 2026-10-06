import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { type Request } from 'express';

import { extractRequestMeta } from '../http/request-meta';
import { type RequestMeta as RequestMetaValue } from '../types/request-meta.type';

export const RequestMeta = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestMetaValue =>
    extractRequestMeta(context.switchToHttp().getRequest<Request>()),
);
