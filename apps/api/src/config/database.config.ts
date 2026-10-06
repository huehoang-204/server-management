import { registerAs } from '@nestjs/config';

const DEFAULT_SCHEMA = 'public';

/** Lấy tên schema từ query `?schema=` của connection string (quy ước của Prisma). */
function extractSchema(databaseUrl: string): string {
  return new URL(databaseUrl).searchParams.get('schema') ?? DEFAULT_SCHEMA;
}

export const databaseConfig = registerAs('database', () => {
  const url = process.env.DATABASE_URL ?? '';
  return {
    url,
    schema: url ? extractSchema(url) : DEFAULT_SCHEMA,
  };
});
