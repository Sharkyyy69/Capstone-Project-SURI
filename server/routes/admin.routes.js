import express from 'express';
import prisma from '../config/prisma.js';
import { protect, requireAdmin } from '../middleware/auth.js';
import { ACTIVITY_TYPES, auditFromUser, roleLabel } from '../lib/audit.js';

const router = express.Router();

// Every route here needs a signed-in administrator.
router.use(protect, requireAdmin);

// Express 4 does not catch errors from async handlers on its own.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const DAY_MS = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 50;

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

// GET /api/admin/overview  — counts for the admin home page
router.get('/overview', wrap(async (_req, res) => {
  const since = startOfDay(Date.now() - 13 * DAY_MS);

  const [users, admins, checks, feedback, byResult, byProduct, recent] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'admin' } }),
    prisma.assessment.count(),
    prisma.feedback.count(),
    prisma.assessment.groupBy({ by: ['result'], _count: { _all: true } }),
    prisma.assessment.groupBy({ by: ['itemName', 'productType'], _count: { _all: true } }),
    prisma.assessment.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
  ]);

  // Checks per day for the last 14 days, oldest first, including empty days.
  const perDay = Array.from({ length: 14 }, (_, i) => ({
    date: new Date(since.getTime() + i * DAY_MS).toISOString().slice(0, 10),
    count: 0,
  }));
  recent.forEach(({ createdAt }) => {
    const index = Math.floor((startOfDay(createdAt) - since) / DAY_MS);
    if (perDay[index]) perDay[index].count += 1;
  });

  return res.json({
    totals: { users, admins, checks, feedback },
    byResult: byResult.map((r) => ({ result: r.result, count: r._count._all })),
    byProduct: byProduct
      .map((p) => ({ product: p.itemName, type: p.productType, count: p._count._all }))
      .sort((a, b) => b.count - a.count),
    perDay,
  });
}));

// GET /api/admin/assessments?q=&result=&page=  — every user's checks
router.get('/assessments', wrap(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const q = String(req.query.q || '').trim();
  const result = String(req.query.result || '').trim();

  const where = {
    ...(result ? { result } : {}),
    ...(q ? {
      OR: [
        { itemName: { contains: q } },
        { user: { email: { contains: q } } },
        { user: { name: { contains: q } } },
      ],
    } : {}),
  };

  const [total, items] = await Promise.all([
    prisma.assessment.count({ where }),
    prisma.assessment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        user: { select: { id: true, name: true, email: true } },
        _count: { select: { feedbacks: true } },
      },
    }),
  ]);

  return res.json({ total, page, pageSize: PAGE_SIZE, items });
}));

// GET /api/admin/feedback  — results that shoppers marked as wrong
router.get('/feedback', wrap(async (_req, res) => {
  const items = await prisma.feedback.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      user: { select: { id: true, name: true, email: true } },
      assessment: {
        select: { id: true, itemName: true, productType: true, result: true, score: true, imageUrl: true, createdAt: true },
      },
    },
  });
  return res.json({ items });
}));

// GET /api/admin/users  — accounts with their check counts
router.get('/users', wrap(async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { Assessment: true, feedbacks: true } },
    },
  });
  return res.json({
    users: users.map(({ _count, ...u }) => ({ ...u, checks: _count.Assessment, feedback: _count.feedbacks })),
  });
}));

// Shared filter for the audit listing and its CSV export, so both return the
// same set of entries for the same query.
function auditWhere(query) {
  const q = String(query.q || '').trim();
  const type = String(query.type || '').trim();
  const status = String(query.status || '').trim();
  const from = String(query.from || '').trim();
  const to = String(query.to || '').trim();

  return {
    ...(type ? { activityType: type } : {}),
    ...(status ? { status } : {}),
    ...(from || to ? {
      createdAt: {
        ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
        ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
      },
    } : {}),
    ...(q ? {
      OR: [
        { userName: { contains: q } },
        { userId: { contains: q } },
        { logCode: { contains: q } },
        { description: { contains: q } },
      ],
    } : {}),
  };
}

// GET /api/admin/audit-logs?q=&type=&status=&from=&to=&page=
// Newest first, searchable and filterable by user, activity type, date and status.
router.get('/audit-logs', wrap(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const where = auditWhere(req.query);

  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true, logCode: true, userId: true, userName: true, userRole: true,
        activityType: true, description: true, status: true, createdAt: true,
      },
    }),
  ]);

  return res.json({
    items,
    total,
    page,
    pageSize: PAGE_SIZE,
    activityTypes: ACTIVITY_TYPES,
  });
}));

// GET /api/admin/audit-logs/export?q=&type=&status=&from=&to=  — CSV for reporting
router.get('/audit-logs/export', wrap(async (req, res) => {
  const where = auditWhere(req.query);
  const items = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 5000,
    select: {
      logCode: true, userId: true, userName: true, userRole: true,
      activityType: true, description: true, status: true, createdAt: true,
    },
  });

  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const header = ['Log ID', 'User ID', 'User Name', 'User Role', 'Activity Type', 'Description', 'Status', 'Timestamp'];
  const rows = items.map((e) => [
    e.logCode, e.userId, e.userName, e.userRole, e.activityType, e.description, e.status, e.createdAt.toISOString(),
  ]);
  const csv = [header, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="audit-logs-${new Date().toISOString().slice(0, 10)}.csv"`);
  return res.send(csv);
}));

// GET /api/admin/audit-logs/:id  — one entry in full
router.get('/audit-logs/:id', wrap(async (req, res) => {
  const log = await prisma.auditLog.findUnique({
    where: { id: req.params.id },
    select: {
      id: true, logCode: true, userId: true, userName: true, userRole: true,
      activityType: true, description: true, status: true, createdAt: true,
    },
  });
  if (!log) return res.status(404).json({ message: 'Audit entry not found.' });
  return res.json({ log });
}));

// PATCH /api/admin/users/:id/role  { role: 'user' | 'admin' }
router.patch('/users/:id/role', wrap(async (req, res) => {
  const role = req.body?.role;
  if (!['user', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Role must be user or admin.' });
  }
  if (req.params.id === req.user.id && role !== 'admin') {
    return res.status(400).json({ message: 'You cannot remove your own admin role.' });
  }

  const exists = await prisma.user.findUnique({ where: { id: req.params.id }, select: { id: true } });
  if (!exists) return res.status(404).json({ message: 'Account not found.' });

  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { role },
    select: { id: true, name: true, email: true, role: true },
  });

  const actor = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, name: true, email: true, role: true },
  });
  await auditFromUser(
    actor,
    'User Management',
    `Changed role of ${user.name} (${user.email}) to ${roleLabel(role)}`,
  );

  return res.json({ user });
}));

export default router;
