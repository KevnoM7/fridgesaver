function readPayload(token) {
  if (typeof token !== 'string') return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some((part) => !part)) return null;
    const json = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function hasActiveSession(token, now = Date.now()) {
  const payload = readPayload(token);
  // This is a UI check only; Express verifies the signature on every request.
  return Boolean(payload) && Number.isFinite(payload.exp) && payload.exp * 1000 > now;
}

// Used only to keep each user's local photos separate in the browser.
export function userIdFromToken(token) {
  const payload = readPayload(token);
  const id = payload?.id ?? payload?.sub ?? payload?._id;
  return typeof id === 'string' && id ? id : 'anonymous';
}
