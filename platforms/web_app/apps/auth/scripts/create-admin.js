import { hash } from 'bcryptjs';
import dotenv from 'dotenv';
import { prisma } from 'afya-kakuma-db';

dotenv.config({ path: new URL('../../../.env', import.meta.url) });

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.ADMIN_NAME?.trim() || 'Facility Administrator';
  const password = process.env.ADMIN_PASSWORD;

  const missingSettings = [];
  if (!email) missingSettings.push('ADMIN_EMAIL');
  else if (!email.includes('@')) missingSettings.push('a valid ADMIN_EMAIL');
  if (!password) missingSettings.push('ADMIN_PASSWORD');
  else if (password.length < 12) missingSettings.push('an ADMIN_PASSWORD of at least 12 characters');

  if (missingSettings.length > 0) {
    throw new Error(`Set ${missingSettings.join(' and ')} in the repository-root .env file, then rerun this command.`);
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new Error('An account with ADMIN_EMAIL already exists; use the staff administration screen to manage users.');
  }

  await prisma.user.create({
    data: {
      name,
      email,
      password: await hash(password, 12),
      role: 'Admin',
      department: 'admin',
      status: 'Active',
      patientIds: [],
      encounterIds: [],
      viewedPatientIds: [],
      modifiedPatientIds: [],
      modifiedEncounterIds: [],
    },
  });

  console.log(`Created initial administrator account for ${email}.`);
}

main()
  .catch((error) => {
    if (error.code === 'P1000') {
      console.error('PostgreSQL rejected DATABASE_URL credentials. Verify its username, password, host, port, and database name in the root .env file.');
    } else {
      console.error(error.message);
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
