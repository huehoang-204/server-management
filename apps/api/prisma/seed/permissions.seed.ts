import { PERMISSION_DEFINITIONS } from '@sms/shared-types';

import { type PrismaClient } from '../../src/generated/prisma/client';

/** Idempotent: đồng bộ danh mục permission từ shared-types (nguồn duy nhất). */
export async function seedPermissions(prisma: PrismaClient): Promise<void> {
  for (const definition of PERMISSION_DEFINITIONS) {
    await prisma.permission.upsert({
      where: { code: definition.code },
      create: definition,
      update: { group: definition.group, description: definition.description },
    });
  }
  console.info(`✓ Permissions: ${PERMISSION_DEFINITIONS.length}`);
}
