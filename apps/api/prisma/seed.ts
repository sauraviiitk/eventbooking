import { PrismaClient, type Role } from '@prisma/client';
import { BcryptPasswordHasher } from '@/infrastructure/security/BcryptPasswordHasher';

const prisma = new PrismaClient();
const hasher = new BcryptPasswordHasher();

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set to run the seed`);
  return value;
}

async function upsertUser(name: string, email: string, password: string, role: Role) {
  const passwordHash = await hasher.hash(password);
  const normalised = email.trim().toLowerCase();
  await prisma.user.upsert({
    where: { email: normalised },
    update: { name, passwordHash, role },
    create: { name, email: normalised, passwordHash, role },
  });
  console.log(`Seeded ${role.toLowerCase()} ${normalised}`);
}

async function main() {
  // Admins are never self-registered: the only admin comes from these env vars.
  await upsertUser('Admin', required('ADMIN_EMAIL'), required('ADMIN_PASSWORD'), 'ADMIN');
  await upsertUser(
    'Demo User',
    process.env.DEMO_USER_EMAIL ?? 'user@example.com',
    process.env.DEMO_USER_PASSWORD ?? 'User12345',
    'USER',
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
