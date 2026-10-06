import { ErrorCode } from '@sms/shared-types';
import { Type } from 'class-transformer';
import { IsEmail, IsString, ValidateNested } from 'class-validator';

import { DomainException } from '../exceptions/domain.exception';

import { createValidationPipe } from './validation.pipe';

class ContactDto {
  @IsEmail()
  email!: string;
}

class CreateSampleDto {
  @IsString()
  name!: string;

  @ValidateNested()
  @Type(() => ContactDto)
  contact!: ContactDto;
}

describe('createValidationPipe', () => {
  const pipe = createValidationPipe();
  const metadata = { type: 'body' as const, metatype: CreateSampleDto };

  it('ném DomainException VALIDATION_FAILED với đường dẫn field lồng nhau', async () => {
    const error = await pipe
      .transform({ name: 42, contact: { email: 'not-an-email' } }, metadata)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(DomainException);
    const domainError = error as DomainException;
    expect(domainError.code).toBe(ErrorCode.VALIDATION_FAILED);
    expect(domainError.details?.map((detail) => detail.field)).toEqual(['name', 'contact.email']);
  });

  it('từ chối field không khai báo trong DTO', async () => {
    const error = await pipe
      .transform({ name: 'ok', contact: { email: 'a@b.vn' }, isAdmin: true }, metadata)
      .catch((caught: unknown) => caught);

    expect((error as DomainException).details?.[0]?.field).toBe('isAdmin');
  });
});
