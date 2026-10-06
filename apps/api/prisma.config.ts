import path from 'node:path';

import { config as loadEnv } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

// Một file .env duy nhất ở root monorepo.
loadEnv({ path: path.resolve(__dirname, '../../.env'), quiet: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Migration chạy bằng role owner; runtime dùng DATABASE_URL (role app, chỉ DML).
    url: env('MIGRATION_DATABASE_URL'),
  },
});
