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
    const contentType = response.headers.get('content-type') || '';
    const bodyText = await response.text();
    return { status: response.status, body: contentType.includes('application/json') ? JSON.parse(bodyText) : bodyText };
  };
  try {
    await run(request);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

async function createUser({ email, password, role, name = 'Audit Test' }) {
  return prisma.user.create({
    data: { name, email, password: await bcrypt.hash(password, 10), role },
    select: { id: true, name: true, email: true },
  });
}

test('audit logs record account, action and timestamp for admin activity', async () => {
  const admin = await createUser({ email: `audit.admin.${Date.now()}@example.com`, password: 'Password123!', role: 'admin' });
  const target = await createUser({ email: `audit.target.${Date.now()}@example.com`, password: 'Password123!', role: 'user' });

  try {
    await withServer(async (request) => {
      // A wrong password is recorded as a failed sign-in attempt.
      const badLogin = await request('POST', '/api/auth/login', { body: { email: admin.email, password: 'WrongPass999' } });
      assert.equal(badLogin.status, 401);

      const login = await request('POST', '/api/auth/login', { body: { email: admin.email, password: 'Password123!' } });
      assert.equal(login.status, 200, JSON.stringify(login.body));

      const verify = await request('POST', '/api/auth/verify-login', { body: { email: admin.email, code: login.body.code } });
      assert.equal(verify.status, 200, JSON.stringify(verify.body));
      const token = verify.body.token;

      const promote = await request('PATCH', `/api/admin/users/${target.id}/role`, { token, body: { role: 'admin' } });
      assert.equal(promote.status, 200, JSON.stringify(promote.body));

      const logout = await request('POST', '/api/auth/logout', { token });
      assert.equal(logout.status, 200, JSON.stringify(logout.body));

      const logs = await request('GET', '/api/admin/audit-logs', { token });
      assert.equal(logs.status, 200, JSON.stringify(logs.body));
      const items = logs.body.items;
      assert.ok(items.length >= 4, 'Expected sign-in, failed sign-in, role change and logout entries');

      const entries = items.filter((e) => e.userName.includes(admin.email));
      const failed = entries.find((e) => e.status === 'Failed' && e.description.includes('incorrect password'));
      assert.ok(failed, 'Expected a Failed entry for the wrong-password attempt');
      assert.match(failed.logCode, /^LOG-\d{4}$/, 'Expected a sequential log code');
      assert.equal(failed.userRole, 'Administrator');
      assert.ok(failed.createdAt);

      const signedIn = entries.find((e) => e.description.includes('Signed in to the admin area'));
      assert.ok(signedIn, 'Expected an entry for the admin sign-in');
      assert.equal(signedIn.status, 'Success');

      const roleChange = items.find((e) => e.activityType === 'User Management' && e.description.includes(target.email));
      assert.ok(roleChange, 'Expected a User Management entry naming the affected account');
      assert.equal(roleChange.status, 'Success');

      const signedOut = entries.find((e) => e.description.includes('Signed out'));
      assert.ok(signedOut, 'Expected a logout entry');

      // Filters narrow the listing to the requested activity type.
      const filtered = await request('GET', '/api/admin/audit-logs?type=Authentication&status=Failed', { token });
      assert.equal(filtered.status, 200);
      assert.ok(filtered.body.items.length >= 1);
      filtered.body.items.forEach((e) => {
        assert.equal(e.activityType, 'Authentication');
        assert.equal(e.status, 'Failed');
      });

      // Detail returns one full entry.
      const detail = await request('GET', `/api/admin/audit-logs/${roleChange.id}`, { token });
      assert.equal(detail.status, 200);
      assert.equal(detail.body.log.id, roleChange.id);
      assert.equal(detail.body.log.logCode, roleChange.logCode);

      // Export returns CSV with the documented columns and the new entries.
      const csv = await request('GET', '/api/admin/audit-logs/export', { token });
      assert.equal(csv.status, 200);
      assert.ok(csv.body.includes('"Log ID","User ID","User Name","User Role","Activity Type","Description","Status","Timestamp"'));
      assert.ok(csv.body.includes(roleChange.logCode));

      // Ordinary requests without an admin token cannot read the logs.
      const denied = await request('GET', '/api/admin/audit-logs');
      assert.ok([401, 403].includes(denied.status));
    });
  } finally {
    await prisma.user.deleteMany({ where: { id: { in: [admin.id, target.id] } } });
    await prisma.auditLog.deleteMany({ where: { OR: [{ userId: admin.id }, { userName: { contains: admin.email } }] } });
  }
});
