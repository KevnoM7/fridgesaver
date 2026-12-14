import { itemStatus } from './expiry.js';

export const SORTS = {
  soonest: 'Expiring soonest',
  latest: 'Expiring latest',
  name: 'Name A to Z',
  newest: 'Recently added',
};

export function sortItems(items, sort = 'soonest') {
  const copy = [...items];
  const byExpiry = (a, b) => new Date(a.expiryDate) - new Date(b.expiryDate);
  if (sort === 'latest') return copy.sort((a, b) => byExpiry(b, a));
  if (sort === 'name') return copy.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'newest') return copy.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  // Used items sink to the bottom while sorting by date.
  return copy.sort((a, b) => Number(a.used) - Number(b.used) || byExpiry(a, b));
}

export function statusCounts(items, now = Date.now()) {
  const counts = { all: items.length, success: 0, warning: 0, danger: 0, secondary: 0 };
  for (const item of items) counts[itemStatus(item, now).color] += 1;
  return counts;
}

export function filterByStatus(items, filter, now = Date.now()) {
  if (!filter || filter === 'all') return items;
  return items.filter((item) => itemStatus(item, now).color === filter);
}

// Items worth cooking first: unused, not yet expired, closest expiry first.
export function soonestFirst(items, limit = 4, now = Date.now()) {
  return sortItems(items.filter((item) => !item.used && new Date(item.expiryDate).getTime() > now), 'soonest').slice(0, limit);
}

export const BADGES = [
  { min: 0, name: 'Getting started', next: 1 },
  { min: 1, name: 'Waste watcher', next: 5 },
  { min: 5, name: 'Fridge hero', next: 15 },
  { min: 15, name: 'Zero-waste champion', next: 30 },
  { min: 30, name: 'Kitchen legend', next: null },
];

export function badgeFor(saved = 0) {
  const current = [...BADGES].reverse().find((badge) => saved >= badge.min) || BADGES[0];
  const progress = current.next ? Math.min(100, Math.round(((saved - current.min) / (current.next - current.min)) * 100)) : 100;
  return { ...current, progress };
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 5) return 'Up late';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
