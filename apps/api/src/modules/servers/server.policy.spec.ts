import { ErrorCode } from '@sms/shared-types';

import { type DomainException } from '../../common/exceptions/domain.exception';

import {
  assertServerActive,
  assertSupportedConnection,
  assertUsesSshCredential,
} from './server.policy';

function codeOf(action: () => void): ErrorCode | null {
  try {
    action();
    return null;
  } catch (error) {
    return (error as DomainException).code;
  }
}

describe('server.policy', () => {
  it('server đã ngừng sử dụng → SERVER_DECOMMISSIONED', () => {
    expect(codeOf(() => assertServerActive({ status: 'DECOMMISSIONED' }))).toBe(
      ErrorCode.SERVER_DECOMMISSIONED,
    );
    expect(codeOf(() => assertServerActive({ status: 'OFFLINE' }))).toBeNull();
  });

  it('SSH bắt buộc sshUsername; LOCAL thì không', () => {
    expect(
      codeOf(() => assertSupportedConnection({ connectionType: 'SSH', sshUsername: null })),
    ).toBe(ErrorCode.VALIDATION_FAILED);
    expect(
      codeOf(() => assertSupportedConnection({ connectionType: 'LOCAL', sshUsername: null })),
    ).toBeNull();
  });

  it('AGENT chưa hỗ trợ', () => {
    expect(
      codeOf(() => assertSupportedConnection({ connectionType: 'AGENT', sshUsername: 'x' })),
    ).toBe(ErrorCode.CONNECTION_TYPE_UNSUPPORTED);
  });

  it('server LOCAL không có SSH key', () => {
    expect(codeOf(() => assertUsesSshCredential({ connectionType: 'LOCAL' }))).toBe(
      ErrorCode.CONFLICT,
    );
  });
});
