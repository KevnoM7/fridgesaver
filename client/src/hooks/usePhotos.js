import { useCallback, useMemo, useState } from 'react';
import { getToken } from '../api';
import { userIdFromToken } from '../utils/session.js';
import { loadPhotos, removePhoto, savePhoto } from '../utils/photos.js';

// Item photos live in this browser only, one bucket per signed-in user.
export default function usePhotos() {
  const userId = useMemo(() => userIdFromToken(getToken()), []);
  const [photos, setPhotos] = useState(() => loadPhotos(userId));

  const setPhoto = useCallback((itemId, dataUrl) => {
    const saved = savePhoto(userId, itemId, dataUrl);
    if (saved) setPhotos((current) => ({ ...current, [itemId]: dataUrl }));
    return saved;
  }, [userId]);

  const dropPhoto = useCallback((itemId) => {
    removePhoto(userId, itemId);
    setPhotos((current) => {
      const { [itemId]: _removed, ...rest } = current;
      return rest;
    });
  }, [userId]);

  return { photos, setPhoto, dropPhoto };
}
