import { RoleCode } from '@sms/shared-types';

import { type PrismaClient } from '../../src/generated/prisma/client';

const SYSTEM_ROLES: ReadonlyArray<{ code: RoleCode; name: string; description: string }> = [
  { code: RoleCode.SUPER_ADMIN, name: 'Super Admin', description: 'Toàn quyền hệ thống' },
  { code: RoleCode.ADMIN, name: 'Admin', description: 'Quản trị user, server và quyền truy cập' },
  {
    code: RoleCode.TECHNICIAN,
    name: 'Technician',
    description: 'Vận hành, giám sát và dọn dẹp server',
  },
  {
    code: RoleCode.LECTURER,
    name: 'Lecturer',
    description: 'Giảng viên — xem tài nguyên và sinh viên',
  },
  {
    code: RoleCode.STUDENT,
    name: 'Student',
    description: 'Sinh viên — dùng server được cấp quyền',
  },
  { code: RoleCode.VIEWER, name: 'Viewer', description: 'Chỉ xem' },
];

/** Idempotent: chạy lại chỉ cập nhật tên/mô tả, không đổi id. Permission gán ở Phase 4. */
export async function seedRoles(prisma: PrismaClient): Promise<void> {
  for (const role of SYSTEM_ROLES) {
    await prisma.role.upsert({
      where: { code: role.code },
      create: { ...role, isSystem: true },
      update: { name: role.name, description: role.description, isSystem: true },
    });
  }
  console.info(`✓ Roles: ${SYSTEM_ROLES.length}`);
}
