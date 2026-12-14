const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createApp } = require('../index');
const requireAuth = require('../middleware/requireAuth');

const jwtSecret = 'test-only-secret-not-used-in-production';
const id = '0123456789abcdef01234567';

test('register and login validate inputs, hash passwords, and issue a JWT', async (t) => {
  let stored;
  // Stand in for MongoDB so tests do not need Atlas credentials.
  const users = {
    async create(fields) {
      if (stored?.email === fields.email) throw Object.assign(new Error(), { code: 11000 });
      stored = { id, ...fields };
      return stored;
    },
    findOne({ email }) {
      return { select: async () => stored?.email === email ? stored : null };
    },
  };
  const server = createApp('http://localhost:5173', { jwtSecret, users }).listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const post = (route, body) => fetch(`${base}/${route}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const input = { name: 'Sam', email: ' SAM@example.com ', password: 'test-password' };
  const registered = await post('register', input);
  assert.equal(registered.status, 201);
  assert.deepEqual(await registered.json(), { user: { id, name: 'Sam', email: 'sam@example.com' } });
  assert.notEqual(stored.passwordHash, input.password);
  assert.ok(await bcrypt.compare(input.password, stored.passwordHash));
  assert.equal((await post('register', input)).status, 400);
  assert.equal((await post('register', { ...input, password: 'x' })).status, 400);
  assert.equal((await post('login', { ...input, password: 'wrong-password' })).status, 401);
  assert.equal((await post('login', { ...input, email: 'someone@example.com' })).status, 401);
  const login = await post('login', input);
  assert.equal(login.status, 200);
  const { token, user } = await login.json();
  assert.equal(user.passwordHash, undefined);
  assert.equal(jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }).sub, id);
});

test('JWT middleware accepts valid tokens and rejects missing, invalid, and expired tokens', () => {
  const middleware = requireAuth(jwtSecret);
  const token = jwt.sign({}, jwtSecret, { subject: id, expiresIn: '1h' });
  for (const [header, expected] of [
    [`Bearer ${token}`, true],
    [undefined, false],
    ['Bearer invalid', false],
    [`Bearer ${jwt.sign({}, jwtSecret, { subject: id, expiresIn: -1 })}`, false],
  ]) {
    const req = { get: () => header };
    let passed = false;
    let status;
    middleware(req, { status(code) { status = code; return this; }, json() {} }, () => { passed = true; });
    assert.equal(passed, expected);
    if (expected) assert.equal(req.userId, id);
    else assert.equal(status, 401);
  }
});
