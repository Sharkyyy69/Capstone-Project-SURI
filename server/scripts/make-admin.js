// Gives an existing account the admin role.
// Usage, from the project root:  npm run make-admin -- someone@example.com
// Add --remove to turn an admin back into a regular user.
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../../.env') });

const { default: prisma } = await import('../config/prisma.js');

const args = process.argv.slice(2);
const email = args.find((a) => !a.startsWith('--'))?.trim().toLowerCase();
const role = args.includes('--remove') ? 'user' : 'admin';

if (!email) {
  console.error('Give the account email, for example: npm run make-admin -- someone@example.com');
  process.exit(1);
}

try {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No account uses ${email}. Register it in the app first.`);
    process.exitCode = 1;
  } else {
    await prisma.user.update({ where: { email }, data: { role } });
    console.log(`${user.name} (${email}) is now ${role === 'admin' ? 'an admin' : 'a regular user'}.`);
  }
} finally {
  await prisma.$disconnect();
}
