const DAY = 86400000;

// Same 72-hour rule as the API: the colour logic must not change.
export function expiryStatus(expiryDate, now = Date.now()) {
  const remaining = new Date(expiryDate).getTime() - now;
  if (remaining <= 0) return { label: 'Expired', color: 'danger' };
  if (remaining <= 3 * DAY) return { label: 'Expiring soon', color: 'warning' };
  return { label: 'Fresh', color: 'success' };
}

// Status for an item, including the "used" state.
export function itemStatus(item, now = Date.now()) {
  return item.used ? { label: 'Used', color: 'secondary' } : expiryStatus(item.expiryDate, now);
}

// Friendly text such as "5 days left" or "Expired 2 days ago".
export function daysLabel(expiryDate, now = Date.now()) {
  const remaining = new Date(expiryDate).getTime() - now;
  if (remaining <= 0) {
    const ago = Math.floor(-remaining / DAY);
    if (ago < 1) return 'Expired today';
    return `Expired ${ago} day${ago === 1 ? '' : 's'} ago`;
  }
  const left = Math.ceil(remaining / DAY);
  if (left <= 1) return 'Expires today';
  return `${left} days left`;
}

// 0-100 bar: how much of a 14-day window is still left.
export function freshnessPercent(expiryDate, now = Date.now()) {
  const remaining = new Date(expiryDate).getTime() - now;
  return Math.max(0, Math.min(100, Math.round((remaining / (14 * DAY)) * 100)));
}

export function formatDate(expiryDate) {
  return new Date(expiryDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
