import path from 'node:path';

import { config as loadEnv } from 'dotenv';

import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdapter } from '../../src/infrastructure/database/create-prisma-adapter';

import { seedPermissions } from './permissions.seed';
import { seedRolePermissions } from './role-permissions.seed';
import { seedRoles } from './roles.seed';
import { seedSuperAdmin } from './super-admin.seed';

loadEnv({ path: path.resolve(__dirname, '../../../../.env'), quiet: true });

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('Thiếu DATABASE_URL');
  const prisma = new PrismaClient({ adapter: createPrismaAdapter(databaseUrl) });

  try {
    await seedPermissions(prisma);
    await seedRoles(prisma);
    await seedRolePermissions(prisma);
    await seedSuperAdmin(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
