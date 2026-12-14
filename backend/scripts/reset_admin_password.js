'use strict';

require('dotenv').config({ override: false });
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const email = (process.argv[2] || process.env.SEED_ADMIN_EMAIL || 'admin@nepaluniquetreks.com')
    .toLowerCase()
    .trim();
  const password = process.argv[3] || process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!2026';
  const fullName = process.env.SEED_ADMIN_NAME || 'Dil Gurung';

  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const superAdminRole = await prisma.role.findUnique({ where: { name: 'SUPER_ADMIN' } });
  if (!superAdminRole) {
    throw new Error('SUPER_ADMIN role not found. Run `npm run db:seed` first.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      isActive: true,
      roleId: superAdminRole.id
    },
    create: {
      email,
      passwordHash,
      fullName,
      title: 'Founder & Managing Director',
      phone: '+977 9851023285',
      isActive: true,
      roleId: superAdminRole.id
    },
    select: { id: true, email: true, fullName: true, isActive: true }
  });

  console.log(`Super Admin credentials updated and activated for: ${user.email} (${user.fullName})`);
}

main()
  .catch((err) => {
    console.error('Admin password reset failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
