import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { type Request } from 'express';

import { type RequestMeta as RequestMetaValue } from '../types/request-meta.type';

const MAX_USER_AGENT_LENGTH = 512;

/** IP thật lấy từ req.ip (main.ts đặt trust proxy = loopback cho Nginx). */
export const RequestMeta = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestMetaValue => {
    const request = context.switchToHttp().getRequest<Request>();
    const userAgent = request.get('user-agent');
    return {
      ipAddress: request.ip ?? null,
      userAgent: userAgent ? userAgent.slice(0, MAX_USER_AGENT_LENGTH) : null,
    };
  },
);
