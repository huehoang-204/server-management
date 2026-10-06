import { PASSWORD_POLICY, RoleCode } from '@sms/shared-types';

import { type PrismaClient } from '../../src/generated/prisma/client';
import { PasswordHasherService } from '../../src/modules/auth/password-hasher.service';

interface SuperAdminInput {
  username: string;
  email: string;
  fullName: string;
  password: string;
}

function readSuperAdminInput(): SuperAdminInput | null {
  const { SEED_ADMIN_USERNAME, SEED_ADMIN_EMAIL, SEED_ADMIN_FULL_NAME, SEED_ADMIN_PASSWORD } =
    process.env;
  if (!SEED_ADMIN_USERNAME || !SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD) return null;
  if (SEED_ADMIN_PASSWORD.length < PASSWORD_POLICY.minLength) {
    throw new Error(`SEED_ADMIN_PASSWORD phải dài ít nhất ${PASSWORD_POLICY.minLength} ký tự`);
  }
  return {
    username: SEED_ADMIN_USERNAME,
    email: SEED_ADMIN_EMAIL,
    fullName: SEED_ADMIN_FULL_NAME || 'Super Admin',
    password: SEED_ADMIN_PASSWORD,
  };
}

/**
 * Tạo super admin đầu tiên nếu chưa có. Không bao giờ ghi đè mật khẩu user đã tồn tại.
 * mustChangePassword = true → bắt buộc đổi mật khẩu ở lần đăng nhập đầu.
 */
export async function seedSuperAdmin(prisma: PrismaClient): Promise<void> {
  const input = readSuperAdminInput();
  if (!input) {
    console.info(
      '• Bỏ qua super admin: thiếu SEED_ADMIN_USERNAME / SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD',
    );
    return;
  }

  const existing = await prisma.user.findUnique({ where: { username: input.username } });
  if (existing) {
    console.info(`• Super admin "${input.username}" đã tồn tại — không thay đổi`);
    return;
  }

  const role = await prisma.role.findUniqueOrThrow({ where: { code: RoleCode.SUPER_ADMIN } });
  await prisma.user.create({
    data: {
      username: input.username,
      email: input.email,
      fullName: input.fullName,
      passwordHash: await new PasswordHasherService().hash(input.password),
      roleId: role.id,
      mustChangePassword: true,
    },
  });
  console.info(`✓ Super admin "${input.username}" (bắt buộc đổi mật khẩu khi đăng nhập lần đầu)`);
}
