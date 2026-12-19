import prisma from '../config/prisma.js';

// Human-readable role snapshot kept on every entry, so history stays
// meaningful even after an account's role changes later.
export function roleLabel(role) {
  if (role === 'admin') return 'Administrator';
  if (role === 'user') return 'User';
  return 'Unknown';
}

export const ACTIVITY_TYPES = [
  'Authentication',
  'User Management',
  'Data Management',
  'Administrative Access',
];

// Sequential log code: LOG-0001, LOG-0002, ... derived from the highest
// existing suffix, so entries keep a stable, sortable identifier.
async function nextLogCode() {
  const latest = await prisma.auditLog.findFirst({
    orderBy: { logCode: 'desc' },
    select: { logCode: true },
  });
  const lastNumber = latest ? Number.parseInt(latest.logCode.slice(4), 10) || 0 : 0;
  return `LOG-${String(lastNumber + 1).padStart(4, '0')}`;
}

// Records who did what, when, and whether it succeeded. Audit entries must
// never break the request they describe, so write failures are logged and
// swallowed. Entries are append-only: nothing in the app updates or deletes
// them, and administrators only get read access.
export async function recordAudit({
  userId = 'unknown',
  userName = 'Unknown account',
  userRole = 'unknown',
  activityType,
  description,
  status = 'Success',
}) {
  try {
    await prisma.auditLog.create({
      data: {
        logCode: await nextLogCode(),
        userId,
        userName,
        userRole,
        activityType,
        description,
        status: status === 'Failed' ? 'Failed' : 'Success',
      },
    });
  } catch (error) {
    console.error('Audit log write failed:', error.message);
  }
}

// Convenience wrapper for entries about a signed-in account.
export function auditFromUser(user, activityType, description, status = 'Success') {
  return recordAudit({
    userId: user?.id || 'unknown',
    userName: user ? `${user.name} (${user.email})` : 'Unknown account',
    userRole: roleLabel(user?.role),
    activityType,
    description,
    status,
  });
}
