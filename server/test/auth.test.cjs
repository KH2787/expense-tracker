// Isolated auth API smoke test: synthetic users, mocked database and sessions.
// No real PostgreSQL records, external requests, or credentials are used.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const Module = require('node:module');

const users = [];
const fakePool = {
  async query(sql, args = []) {
    const q = sql.replace(/\s+/g, ' ').trim().toLowerCase();
    if (q.startsWith('select id from users')) {
      return {
        rows: users.filter(u =>
          u.username.toLowerCase() === String(args[0]).toLowerCase() ||
          u.email === args[1]
        ).map(u => ({ id: u.id })),
      };
    }
    if (q.startsWith('insert into users')) {
      const u = {
        id: users.length + 1,
        username: args[0],
        email: args[1],
        password_hash: args[2],
        created_at: '2026-12-31T00:00:00.000Z',
      };
      users.push(u);
      return { rows: [{ id: u.id, username: u.username, email: u.email, created_at: u.created_at }] };
    }
    if (q.includes('from users') && q.includes('where lower(username)')) {
      return { rows: users.filter(u => u.username.toLowerCase() === String(args[0]).toLowerCase()) };
    }
    if (q.includes('from users') && q.includes('where id = $1')) {
      return {
        rows: users.filter(u => u.id === args[0])
          .map(({ id, username, email, created_at }) => ({ id, username, email, created_at })),
      };
    }
    if (q.startsWith('select * from expenses') && q.includes('where user_id = $1')) {
      return { rows: [{ id: args[0], user_id: args[0], description: 'Synthetic expense' }] };
    }
    if (q.startsWith('update expenses') && q.includes('and user_id = $6')) {
      return { rows: [] }; // The attempted record is not owned by this user.
    }
    throw new Error(`Unexpected SQL in auth smoke test: ${q.slice(0, 100)}`);
  },
};

// Mock only the pool and session persistence; exercise the real Express
// middleware, Argon2 hashing, cookie configuration, and authentication routes.
const originalLoad = Module._load;
const serverFile = path.resolve(__dirname, '../server.js');
Module._load = function(request, parent, isMain) {
  if (request === './db' && parent?.filename === serverFile) return fakePool;
  if (request === 'connect-pg-simple') {
    return session => class MockSessionStore extends session.Store {
      constructor() { super(); this.sessions = new Map(); }
      get(id, cb) { cb(null, this.sessions.get(id) || null); }
      set(id, value, cb) { this.sessions.set(id, value); cb?.(null); }
      touch(id, value, cb) { this.sessions.set(id, value); cb?.(null); }
      destroy(id, cb) { this.sessions.delete(id); cb?.(null); }
    };
  }
  return originalLoad.apply(this, arguments);
};

const originalSecret = process.env.SESSION_SECRET;
process.env.SESSION_SECRET = 'test-only-not-for-production-use-' + 'a'.repeat(48);
let app;
try {
  app = require(serverFile);
} finally {
  Module._load = originalLoad;
  if (originalSecret === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = originalSecret;
}

test('Phase 7 authentication and ownership smoke checks', async t => {
  const server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = 'http://localhost:5173';
  const host = `http://127.0.0.1:${server.address().port}`;
  const password = 'example-synthetic-password-18';

  const send = async (method, route, body, cookie, includeOrigin = true) => {
    const headers = {};
    if (includeOrigin) headers.origin = origin;
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (cookie) headers.cookie = cookie;
    const response = await fetch(host + route, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {
      status: response.status,
      data: await response.json().catch(() => null),
      cookie: response.headers.get('set-cookie')?.split(';')[0],
      cookieHeader: response.headers.get('set-cookie'),
    };
  };

  let res = await send('GET', '/api/expenses');
  assert.equal(res.status, 401, 'anonymous financial reads are forbidden');

  res = await send('POST', '/api/auth/register');
  assert.equal(res.status, 400, 'empty registration is rejected without a server error');

  res = await send('POST', '/api/auth/register', {
    username: 'alice', email: 'alice@example.test', password,
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.user.username, 'alice');
  assert.ok(!JSON.stringify(res.data).includes('password_hash'));
  assert.match(users[0].password_hash, /^\$argon2id\$/);

  res = await send('POST', '/api/auth/register', {
    username: 'ALICE', email: 'another@example.test', password,
  });
  assert.equal(res.status, 409, 'duplicate username check is case-insensitive');

  res = await send('POST', '/api/auth/login', {
    username: 'alice', password: 'a-wrong-password-example',
  });
  assert.equal(res.status, 401);

  res = await send('POST', '/api/auth/login', { username: 'alice', password });
  assert.equal(res.status, 200);
  assert.match(res.cookie, /^expense\.sid=/);
  assert.match(res.cookieHeader, /httponly/i);
  const cookie = res.cookie;

  res = await send('GET', '/api/auth/me', undefined, cookie);
  assert.equal(res.status, 200);
  assert.equal(res.data.user.username, 'alice');

  res = await send('GET', '/api/expenses', undefined, cookie);
  assert.equal(res.status, 200);
  assert.equal(res.data[0].user_id, 1);

  res = await send('PUT', '/api/expenses/999', {
    description: 'Cross-account attempt', amount: 100, category: 'Test', date: '2026-12-31',
  }, cookie);
  assert.equal(res.status, 404, 'ownership-scoped updates cannot edit another user record');

  res = await send('POST', '/api/auth/logout', undefined, cookie);
  assert.equal(res.status, 200);
  res = await send('GET', '/api/auth/me', undefined, cookie);
  assert.equal(res.status, 401, 'logout revokes the session');

  res = await send('POST', '/api/auth/register', {
    username: 'eve', email: 'eve@example.test', password,
  }, undefined, false);
  assert.equal(res.status, 403, 'state-changing requests require the trusted Origin');
});
