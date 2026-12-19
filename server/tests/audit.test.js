import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { after } from 'node:test';
import bcrypt from 'bcryptjs';

// Scratch database, so committed data is never touched by the suite.
const scratchDb = path.resolve('prisma/audit-test.db');
fs.copyFileSync(path.resolve('prisma/dev.db'), scratchDb);
after(() => { try { fs.rmSync(scratchDb); } catch { /* already gone */ } });

process.env.DATABASE_URL = 'file:./audit-test.db';
process.env.JWT_SECRET = 'test-secret';
// Never send real emails from tests (dotenv won't override values already set).
process.env.SMTP_USER = '';
process.env.SMTP_PASS = '';

const { default: app } = await import('../app.js');
const prisma = (await import('../config/prisma.js')).default;

async function withServer(run) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const request = async (method, apiPath, { token, body } = {}) => {
    const response = await fetch(`http://localhost:${server.address().port}${apiPath}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, body: await response.json() };
  };
  try {
    await run(request);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

async function createUser({ email, password, role }) {
  return prisma.user.create({
    data: { name: 'Audit Test', email, password: await bcrypt.hash(password, 10), role },
    select: { id: true, email: true },
  });
}

test('audit logs record the account, action and timestamp for admin activity', async () => {
  const admin = await createUser({ email: `audit.admin.${Date.now()}@example.com`, password: 'Password123!', role: 'admin' });
  const victim = await createUser({ email: `audit.victim.${Date.now()}@example.com`, password: 'Password123!', role: 'user' });

  try {
    await withServer(async (request) => {
      const login = await request('POST', '/api/auth/login', { body: { email: admin.email, password: 'Password123!' } });
      assert.equal(login.status, 200, JSON.stringify(login.body));

      const verify = await request('POST', '/api/auth/verify-login', { body: { email: admin.email, code: login.body.code } });
      assert.equal(verify.status, 200, JSON.stringify(verify.body));
      const token = verify.body.token;

      const promote = await request('PATCH', `/api/admin/users/${victim.id}/role`, { token, body: { role: 'admin' } });
      assert.equal(promote.status, 200, JSON.stringify(promote.body));

      const logs = await request('GET', '/api/admin/audit-logs', { token });
      assert.equal(logs.status, 200, JSON.stringify(logs.body));
      const items = logs.body.items;

      const signIn = items.find((e) => e.action === 'admin.login' && e.actorEmail === admin.email);
      assert.ok(signIn, 'Expected an admin.login audit entry');
      assert.ok(signIn.createdAt, 'Expected the admin.login entry to carry a timestamp');

      const roleChange = items.find((e) => e.action === 'role.change' && e.actorEmail === admin.email && e.target.includes(victim.email));
      assert.ok(roleChange, 'Expected a role.change audit entry naming the affected account');
      assert.ok(roleChange.createdAt, 'Expected the role.change entry to carry a timestamp');
    });
  } finally {
    await prisma.user.deleteMany({ where: { id: { in: [admin.id, victim.id] } } });
    await prisma.auditLog.deleteMany({ where: { actorId: admin.id } });
  }
});
