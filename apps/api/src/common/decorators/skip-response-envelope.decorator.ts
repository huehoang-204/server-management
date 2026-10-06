import { SetMetadata } from '@nestjs/common';

import { SKIP_RESPONSE_ENVELOPE_KEY } from '../constants/metadata-keys';

/** Trả response nguyên bản, không bọc { success, data }. Chỉ dùng cho endpoint có hợp đồng riêng (vd: /health). */
export const SkipResponseEnvelope = (): MethodDecorator & ClassDecorator =>
  SetMetadata(SKIP_RESPONSE_ENVELOPE_KEY, true);
