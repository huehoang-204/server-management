import { Param, ParseUUIDPipe } from '@nestjs/common';
import { ErrorCode } from '@sms/shared-types';

import { DomainException } from '../exceptions/domain.exception';

/** @Param() bắt buộc là UUID; sai định dạng → VALIDATION_FAILED (400) thay vì lỗi DB. */
export const UuidParam = (name: string): ParameterDecorator =>
  Param(
    name,
    new ParseUUIDPipe({
      exceptionFactory: () =>
        new DomainException(ErrorCode.VALIDATION_FAILED, undefined, [
          { field: name, message: `${name} phải là UUID` },
        ]),
    }),
  );
