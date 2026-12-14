const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createApp } = require('../index');

const frontend = 'http://localhost:5173';

test('health returns JSON and only grants CORS to the configured frontend', async (t) => {
  const server = createApp(frontend).listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/api/health`;

  const allowed = await fetch(url, { headers: { Origin: frontend } });
  assert.equal(allowed.status, 200);
  assert.deepEqual(await allowed.json(), { status: 'ok' });
  assert.equal(allowed.headers.get('access-control-allow-origin'), frontend);

  const denied = await fetch(url, { headers: { Origin: 'https://example.org' } });
  assert.equal(denied.headers.get('access-control-allow-origin'), null);
  await denied.text();

  const postman = await fetch(url);
  assert.equal(postman.status, 200);
  await postman.text();
});
