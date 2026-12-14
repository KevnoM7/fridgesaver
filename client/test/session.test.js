import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasActiveSession } from '../src/utils/session.js';

const sample = (body) => `header.${Buffer.from(JSON.stringify(body)).toString('base64url')}.signature`;

test('route guard rejects expired and malformed tokens', () => {
  assert.equal(hasActiveSession(null), false);
  assert.equal(hasActiveSession('not-a-token'), false);
  assert.equal(hasActiveSession(sample({}), 1000), false);
  assert.equal(hasActiveSession(sample({ exp: 1 }), 1000), false);
  assert.equal(hasActiveSession(sample({ exp: 2 }), 1000), true);
});
