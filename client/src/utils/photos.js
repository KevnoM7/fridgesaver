// Item photos are resized and kept in this browser only (localStorage),
// because the API does not store images. Each user gets a separate bucket.
const KEY = 'fridgesaver_photos';

function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function loadPhotos(userId) {
  return readAll()[userId] || {};
}

export function savePhoto(userId, itemId, dataUrl) {
  const all = readAll();
  all[userId] = { ...(all[userId] || {}) };
  if (dataUrl) all[userId][itemId] = dataUrl; else delete all[userId][itemId];
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
    return true;
  } catch {
    return false; // storage full
  }
}

export function removePhoto(userId, itemId) {
  return savePhoto(userId, itemId, null);
}

// Resize to at most 480px wide and compress, so many photos fit in storage.
export function resizeImage(file, maxSide = 480, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'));
    if (file.size > 12 * 1024 * 1024) return reject(new Error('That image is too large (12 MB max).'));
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image.')); };
    image.src = url;
  });
}
