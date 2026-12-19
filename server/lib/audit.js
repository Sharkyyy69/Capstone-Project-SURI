import prisma from '../config/prisma.js';

// Records who did what and when. Audit entries describe admin-side activity:
// sign-ins to the admin area and every change an administrator makes.
// A failed audit write must never break the request it describes, so errors
// are logged and swallowed.
export async function recordAudit({ actorId, actorEmail, action, target = null }) {
  try {
    await prisma.auditLog.create({
      data: { actorId, actorEmail, action, target },
    });
  } catch (error) {
    console.error('Audit log write failed:', error.message);
  }
}
