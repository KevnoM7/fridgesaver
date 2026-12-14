import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysLabel, freshnessPercent, itemStatus } from '../src/utils/expiry.js';
import { badgeFor, filterByStatus, greeting, sortItems, statusCounts, soonestFirst } from '../src/utils/items.js';
import { getFoodArt } from '../src/utils/foodArt.js';
import { userIdFromToken } from '../src/utils/session.js';

const now = Date.parse('2026-12-11T12:00:00.000Z');
const day = 86400000;
const make = (name, offsetDays, extra = {}) => ({ _id: name, name, expiryDate: new Date(now + offsetDays * day).toISOString(), used: false, ...extra });

test('days label is friendly', () => {
  assert.equal(daysLabel(make('a', 5).expiryDate, now), '5 days left');
  assert.equal(daysLabel(make('a', 0.5).expiryDate, now), 'Expires today');
  assert.equal(daysLabel(make('a', -0.5).expiryDate, now), 'Expired today');
  assert.equal(daysLabel(make('a', -1).expiryDate, now), 'Expired 1 day ago');
  assert.equal(daysLabel(make('a', -4).expiryDate, now), 'Expired 4 days ago');
});

test('freshness bar stays between 0 and 100', () => {
  assert.equal(freshnessPercent(make('a', -3).expiryDate, now), 0);
  assert.equal(freshnessPercent(make('a', 30).expiryDate, now), 100);
  assert.equal(freshnessPercent(make('a', 7).expiryDate, now), 50);
});

test('used items are never expired or fresh', () => {
  assert.equal(itemStatus(make('a', -3, { used: true }), now).color, 'secondary');
});

test('sorting, counting and filtering', () => {
  const items = [make('Milk', 2), make('Rice', 30), make('Eggs', -1), make('Bread', 1, { used: true })];
  assert.deepEqual(sortItems(items, 'soonest').map((i) => i.name), ['Eggs', 'Milk', 'Rice', 'Bread']);
  assert.deepEqual(sortItems(items, 'name').map((i) => i.name), ['Bread', 'Eggs', 'Milk', 'Rice']);
  assert.deepEqual(statusCounts(items, now), { all: 4, success: 1, warning: 1, danger: 1, secondary: 1 });
  assert.deepEqual(filterByStatus(items, 'warning', now).map((i) => i.name), ['Milk']);
  assert.equal(filterByStatus(items, 'all', now).length, 4);
});

test('use-first skips used and expired items', () => {
  const items = [make('Milk', 2), make('Rice', 30), make('Eggs', -1), make('Bread', 1, { used: true }), make('Kale', 1)];
  assert.deepEqual(soonestFirst(items, 2, now).map((i) => i.name), ['Kale', 'Milk']);
});

test('food art matches names, plurals and falls back to category', () => {
  assert.equal(getFoodArt('Tomatoes').emoji, '🍅');
  assert.equal(getFoodArt('Peanut butter').emoji, '🥜');
  assert.equal(getFoodArt('Butter').emoji, '🧈');
  assert.equal(getFoodArt('Eggplant').emoji, '🍆');
  assert.equal(getFoodArt('Eggs').emoji, '🥚');
  assert.equal(getFoodArt('Greek Yoghurt').emoji, '🥣');
  assert.equal(getFoodArt('Strawberries').emoji, '🍓');
  assert.equal(getFoodArt('Chickpea curry').emoji, '🫘');
  assert.equal(getFoodArt('Mystery box', 'Dairy').emoji, '🥛');
  assert.equal(getFoodArt('Mystery box').emoji, '🍽️');
  assert.equal(getFoodArt('Mystery box').matched, false);
});

test('badges progress', () => {
  assert.equal(badgeFor(0).name, 'Getting started');
  assert.equal(badgeFor(5).name, 'Fridge hero');
  assert.equal(badgeFor(100).progress, 100);
});

test('greeting and user id helpers', () => {
  assert.equal(greeting(new Date('2026-12-11T09:00:00')), 'Good morning');
  assert.equal(greeting(new Date('2026-12-11T20:00:00')), 'Good evening');
  const token = `h.${Buffer.from(JSON.stringify({ id: 'abc123' })).toString('base64url')}.s`;
  assert.equal(userIdFromToken(token), 'abc123');
  assert.equal(userIdFromToken('bad'), 'anonymous');
});
