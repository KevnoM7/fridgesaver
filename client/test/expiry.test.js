import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expiryStatus } from '../src/utils/expiry.js';

const now = Date.parse('2026-12-11T12:00:00.000Z');

test('expiry colours match the API 72-hour window', () => {
  assert.equal(expiryStatus('2026-12-11T12:00:00.000Z', now).color, 'danger');
  assert.equal(expiryStatus('2026-12-14T12:00:00.000Z', now).color, 'warning');
  assert.equal(expiryStatus('2026-12-14T12:00:00.001Z', now).color, 'success');
});
