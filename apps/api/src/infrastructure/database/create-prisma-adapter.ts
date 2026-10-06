import { PrismaPg } from '@prisma/adapter-pg';

const DEFAULT_SCHEMA = 'public';
const SQL_IDENTIFIER = /^[a-z_][a-z0-9_]*$/;

/**
 * Adapter PostgreSQL dùng chung cho API và seed. Mỗi session được ép:
 * - TimeZone=UTC: Prisma gửi DateTime dạng UTC KHÔNG kèm offset; session ở múi giờ khác
 *   (vd: Asia/Ho_Chi_Minh của server) sẽ lưu lệch nhiều giờ.
 * - search_path=<schema>: tuỳ chọn `schema` của adapter chỉ áp dụng cho query Prisma tự sinh,
 *   raw SQL ($queryRaw) vẫn dùng search_path mặc định.
 */
export function createPrismaAdapter(databaseUrl: string): PrismaPg {
  const schema = new URL(databaseUrl).searchParams.get('schema') ?? DEFAULT_SCHEMA;
  if (!SQL_IDENTIFIER.test(schema))
    throw new Error(`Tên schema không hợp lệ trong DATABASE_URL: ${schema}`);
  return new PrismaPg(
    { connectionString: databaseUrl, options: `-c TimeZone=UTC -c search_path=${schema}` },
    { schema },
  );
}
