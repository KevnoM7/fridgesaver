import { getFoodArt } from '../utils/foodArt.js';

// Shows the user's photo when there is one, otherwise a coloured emoji tile.
export default function FoodTile({ name, category, photo, size = 'md', faded = false }) {
  const art = getFoodArt(name, category);
  return <div className={`food-tile tile-${size} ${faded ? 'is-faded' : ''}`} style={{ '--h': art.hue }}>
    {photo
      ? <img src={photo} alt={name ? `Photo of ${name}` : ''} loading="lazy" />
      : <><span className="tile-glow" aria-hidden="true" /><span className="tile-emoji" role="img" aria-label={name || 'Food'}>{art.emoji}</span></>}
  </div>;
}
