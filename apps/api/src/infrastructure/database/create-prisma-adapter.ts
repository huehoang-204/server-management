import { PrismaPg } from '@prisma/adapter-pg';

const DEFAULT_SCHEMA = 'public';

/**
 * Adapter PostgreSQL dùng chung cho API và seed.
 *
 * Prisma gửi DateTime dạng UTC KHÔNG kèm offset. Nếu session PostgreSQL ở múi giờ khác
 * (vd: Asia/Ho_Chi_Minh của server), giá trị bị hiểu là giờ địa phương → lưu lệch
 * nhiều giờ. Vì vậy session luôn được ép về UTC (ngoài ra DB cũng đặt timezone = UTC,
 * xem scripts/deploy/postgres/create-app-role.sql).
 */
export function createPrismaAdapter(databaseUrl: string): PrismaPg {
  const schema = new URL(databaseUrl).searchParams.get('schema') ?? DEFAULT_SCHEMA;
  return new PrismaPg({ connectionString: databaseUrl, options: '-c TimeZone=UTC' }, { schema });
}
