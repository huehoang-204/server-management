import { ValidationPipe, type ValidationError } from '@nestjs/common';
import { type ApiErrorDetail, ErrorCode } from '@sms/shared-types';

import { DomainException } from '../exceptions/domain.exception';

function flattenValidationErrors(errors: ValidationError[], parentPath = ''): ApiErrorDetail[] {
  return errors.flatMap((error) => {
    const field = parentPath ? `${parentPath}.${error.property}` : error.property;
    const ownDetails = Object.values(error.constraints ?? {}).map((message) => ({
      field,
      message,
    }));
    return [...ownDetails, ...flattenValidationErrors(error.children ?? [], field)];
  });
}

/** whitelist + forbidNonWhitelisted: field lạ trong body bị từ chối, không âm thầm bỏ qua. */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new DomainException(ErrorCode.VALIDATION_FAILED, undefined, flattenValidationErrors(errors)),
  });
}
