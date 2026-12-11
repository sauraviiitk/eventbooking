import { type Category, PrismaClient, type Role } from '@prisma/client';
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
  await seedEvents();
}

const DAY_MS = 86_400_000;

/** [code, name, venue, category, days from now, price in paise, seats] */
const SAMPLE_EVENTS: ReadonlyArray<[string, string, string, Category, number, number, number]> = [
  [
    'COLDPLAY-MUM',
    'Coldplay: Music of the Spheres',
    'DY Patil Stadium, Mumbai',
    'CONCERT',
    12,
    499_900,
    400,
  ],
  ['ARIJIT-DEL', 'Arijit Singh Live', 'JLN Stadium, Delhi', 'CONCERT', 20, 249_900, 300],
  ['JAZZ-BLR', 'Bengaluru Jazz Night', 'The Humming Tree, Bengaluru', 'CONCERT', 5, 99_900, 5],
  ['REACT-CONF-25', 'React India Conf', 'Goa Marriott Resort', 'CONFERENCE', 30, 799_900, 250],
  ['DEVFEST-HYD', 'DevFest Hyderabad', 'HICC, Hyderabad', 'CONFERENCE', 15, 0, 500],
  ['AI-SUMMIT', 'Applied AI Summit', 'Bharat Mandapam, Delhi', 'CONFERENCE', 45, 1_499_900, 150],
  ['IPL-FINAL', 'IPL Final', 'Narendra Modi Stadium, Ahmedabad', 'SPORTS', 25, 350_000, 1000],
  [
    'ISL-KOCHI',
    'ISL: Kerala Blasters vs Bengaluru FC',
    'JLN Stadium, Kochi',
    'SPORTS',
    8,
    59_900,
    800,
  ],
  [
    'MARATHON-MUM',
    'Mumbai Half Marathon (spectator pass)',
    'Marine Drive, Mumbai',
    'SPORTS',
    40,
    19_900,
    0,
  ],
  ['HAMLET-MUM', 'Hamlet', 'Prithvi Theatre, Mumbai', 'THEATRE', 3, 79_900, 60],
  ['MUGHAL-E-AZAM', 'Mughal-e-Azam: The Musical', 'NCPA, Mumbai', 'THEATRE', 18, 299_900, 120],
  [
    'RANGA-BLR',
    'Ranga Shankara Drama Festival',
    'Ranga Shankara, Bengaluru',
    'THEATRE',
    35,
    49_900,
    200,
  ],
];

async function seedEvents() {
  const now = Date.now();
  for (const [code, name, venue, category, days, pricePaise, seatsAvailable] of SAMPLE_EVENTS) {
    const startsAt = new Date(now + days * DAY_MS);
    await prisma.event.upsert({
      where: { code },
      update: { name, venue, category, startsAt, pricePaise },
      create: { code, name, venue, category, startsAt, pricePaise, seatsAvailable },
    });
  }
  console.log(`Seeded ${SAMPLE_EVENTS.length} events`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
