const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../models/User');
const Item = require('../models/Item');

test('User normalizes email and hides the hash from JSON', async () => {
  const user = new User({ name: ' Sam ', email: ' SAM@example.com ', passwordHash: 'test-only' });
  await user.validate();
  assert.equal(user.name, 'Sam');
  assert.equal(user.email, 'sam@example.com');
  assert.equal(JSON.parse(JSON.stringify(user)).passwordHash, undefined);
  assert.equal(User.schema.path('passwordHash').options.select, false);
  assert.ok(User.schema.indexes().some(([fields, options]) => fields.email === 1 && options.unique));
});

test('User rejects invalid emails and missing hashes', async () => {
  await assert.rejects(new User({ name: 'Sam', email: 'invalid' }).validate(), (error) => {
    assert.ok(error.errors.email);
    assert.ok(error.errors.passwordHash);
    return true;
  });
});

test('Item sets defaults and references a User', async () => {
  const userId = new mongoose.Types.ObjectId();
  const item = new Item({ userId, name: 'Milk', category: 'Dairy', expiryDate: '2027-01-01' });
  await item.validate();
  assert.ok(item.userId.equals(userId));
  assert.equal(Item.schema.path('userId').options.ref, 'User');
  assert.equal(item.quantity, 1);
  assert.equal(item.used, false);
  assert.equal(item.usedAt, null);
  assert.equal(User.schema.options.timestamps, true);
  assert.equal(Item.schema.options.timestamps, true);
});

test('Item rejects missing ownership, invalid dates, and quantities under one', async () => {
  const item = new Item({ name: 'Milk', category: 'Dairy', expiryDate: 'invalid', quantity: 0 });
  await assert.rejects(item.validate(), (error) => {
    assert.ok(error.errors.userId);
    assert.ok(error.errors.expiryDate);
    assert.ok(error.errors.quantity);
    return true;
  });
});
