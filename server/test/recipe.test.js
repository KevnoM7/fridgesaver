const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');
const { createApp } = require('../index');
const { parseRecipe } = require('../services/gemini');

const recipe = { title: 'Apple slices', ingredients: ['Apple'], steps: ['Slice the apple.'] };

test('recipe parser handles plain JSON and fences and rejects invalid output', () => {
  assert.deepEqual(parseRecipe(JSON.stringify(recipe)), recipe);
  assert.deepEqual(parseRecipe('```json\n' + JSON.stringify(recipe) + '\n```'), recipe);
  assert.throws(() => parseRecipe('not JSON'));
  assert.throws(() => parseRecipe('{"title":"Missing steps","ingredients":["Apple"]}'));
});

test('recipe requires auth, scopes ingredients, and skips Gemini when none qualify', async (t) => {
  const jwtSecret = 'test-only-secret-not-used-in-production';
  const subject = '0123456789abcdef01234567';
  let eligible = [];
  let calls = 0;
  let fail = false;
  const items = { find(filter) {
    assert.equal(filter.userId, subject);
    assert.equal(filter.used, false);
    assert.equal(filter.expiryDate.$lte - filter.expiryDate.$gt, 3 * 86400000);
    return { select: () => ({ sort: () => ({ limit: async () => eligible }) }) };
  } };
  const makeRecipe = async (ingredients) => {
    calls++;
    assert.deepEqual(ingredients, eligible);
    if (fail) throw new Error('private upstream detail');
    return recipe;
  };
  const server = createApp('http://localhost:5173', { jwtSecret, items, makeRecipe }).listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/api/recipe`;
  const token = jwt.sign({}, jwtSecret, { subject, expiresIn: '1h' });
  const post = (authorized) => fetch(url, { method: 'POST', headers: authorized ? { Authorization: `Bearer ${token}` } : {} });
  assert.equal((await post(false)).status, 401);
  assert.equal((await post(true)).status, 400);
  assert.equal(calls, 0);
  eligible = [{ name: 'Apple', quantity: 1 }];
  const success = await post(true);
  assert.equal(success.status, 200);
  assert.deepEqual(await success.json(), recipe);
  assert.equal(calls, 1);
  fail = true;
  const error = await post(true);
  assert.equal(error.status, 500);
  assert.deepEqual(await error.json(), { message: 'Could not generate a recipe right now. Please try again.' });
});

test('Gemini client accepts a model ID containing a version dot', async (t) => {
  const { generateRecipe } = require('../services/gemini');
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_MODEL = 'gemini-3.6-flash';
  t.after(() => {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = originalModel;
  });
  t.mock.method(global, 'fetch', async (url) => {
    assert.ok(url.endsWith('/gemini-3.6-flash:generateContent'));
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(recipe) }] } }] }) };
  });
  assert.deepEqual(await generateRecipe([{ name: 'Apple', quantity: 1 }]), recipe);
});
