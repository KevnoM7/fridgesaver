const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');
const { createApp } = require('../index');

const jwtSecret = 'test-only-secret-not-used-in-production';
const owner = '0123456789abcdef01234567';
const stranger = '0123456789abcdef01234568';
const day = 86400000;
const date = (offset) => new Date(Date.now() + offset * day).toISOString().slice(0, 10);

// Match the filters used by the API without connecting to Atlas.
function matches(item, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$expr') return item.usedAt < item.expiryDate;
    if (value instanceof RegExp) return value.test(item[key]);
    if (value && '$type' in Object(value)) return item[key] instanceof Date;
    if (value && '$lte' in Object(value)) return item[key] <= value.$lte;
    if (value && '$gt' in Object(value)) return item[key] > value.$gt;
    return item[key] === value;
  });
}

function fakeItems() {
  let id = 0;
  const rows = [];
  const found = (filter) => rows.find((item) => matches(item, filter));
  return {
    find: (filter) => ({ sort: async () => rows.filter((item) => matches(item, filter)).sort((a, b) => a.expiryDate - b.expiryDate) }),
    create: async (fields) => {
      const item = { _id: String(++id).padStart(24, '0'), used: false, usedAt: null, ...fields };
      rows.push(item);
      return item;
    },
    findOne: async (filter) => found(filter),
    exists: async (filter) => Boolean(found(filter)),
    findOneAndUpdate: async (filter, update) => {
      const item = found(filter);
      return item && Object.assign(item, update.$set);
    },
    findOneAndDelete: async (filter) => {
      const item = found(filter);
      if (item) rows.splice(rows.indexOf(item), 1);
      return item;
    },
    countDocuments: async (filter) => rows.filter((item) => matches(item, filter)).length,
  };
}

test('items and stats require auth, enforce ownership, and only count use before expiry', async (t) => {
  const server = createApp('http://localhost:5173', { jwtSecret, items: fakeItems() }).listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const request = async (method, path, body, subject = owner) => {
    const headers = { 'Content-Type': 'application/json' };
    if (subject) headers.Authorization = `Bearer ${jwt.sign({}, jwtSecret, { subject, expiresIn: '1h' })}`;
    const res = await fetch(base + path, { method, headers, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
  const input = { name: 'Milk [1]', category: 'Dairy', expiryDate: date(1) };
  assert.equal((await request('GET', '/items', undefined, null)).status, 401);
  assert.equal((await request('GET', '/stats', undefined, null)).status, 401);
  assert.equal((await request('POST', '/items', { ...input, expiryDate: '2027-02-30' })).status, 400);
  assert.equal((await request('POST', '/items', { ...input, quantity: 0 })).status, 400);
  const fresh = await request('POST', '/items', { ...input, userId: stranger, used: true });
  assert.equal(fresh.status, 201);
  assert.equal(fresh.body.userId, owner);
  assert.equal(fresh.body.quantity, 1);
  assert.equal(fresh.body.used, false);
  const expired = await request('POST', '/items', { ...input, name: 'Old milk', expiryDate: date(-1) });
  await request('POST', '/items', { ...input, expiryDate: date(8) });
  await request('POST', '/items', input, stranger);
  const path = `/items/${fresh.body._id}`;
  assert.equal((await request('GET', '/items?search=%5B1%5D&category=Dairy')).body.length, 2);
  assert.equal((await request('GET', '/items?category=Fruit')).body.length, 0);
  assert.deepEqual((await request('GET', '/items/expiring')).body.map((item) => item._id), [expired.body._id, fresh.body._id]);
  assert.equal((await request('PUT', path, { ...input, quantity: 2 }, stranger)).status, 404);
  assert.equal((await request('PATCH', path + '/used', undefined, stranger)).status, 404);
  assert.equal((await request('DELETE', path, undefined, stranger)).status, 404);
  assert.equal((await request('DELETE', '/items/not-an-id')).status, 400);
  assert.equal((await request('PUT', path, { ...input, quantity: 2 })).body.quantity, 2);
  assert.equal((await request('PATCH', `/items/${expired.body._id}/used`)).status, 400);
  const used = await request('PATCH', path + '/used');
  assert.equal(used.body.used, true);
  assert.equal((await request('PATCH', path + '/used')).body.usedAt, used.body.usedAt);
  assert.equal((await request('PUT', path, { ...input, quantity: 3 })).status, 400);
  assert.deepEqual((await request('GET', '/stats')).body, { foodSaved: 1 });
  assert.deepEqual((await request('GET', '/stats', undefined, stranger)).body, { foodSaved: 0 });
  assert.equal((await request('DELETE', path)).status, 200);
  assert.deepEqual((await request('GET', '/stats')).body, { foodSaved: 0 });
});
