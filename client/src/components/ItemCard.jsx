import Icon from './Icon';
import FoodTile from './FoodTile';
import { daysLabel, formatDate, freshnessPercent, itemStatus } from '../utils/expiry.js';

export default function ItemCard({ item, photo, busy, index = 0, onEdit, onUse, onDelete }) {
  const status = itemStatus(item);
  const bar = item.used ? 100 : freshnessPercent(item.expiryDate);
  return (
    <article className={`fridge-item item-${status.color}`} style={{ '--i': Math.min(index, 12) }}>
      <div className="item-media">
        <FoodTile name={item.name} category={item.category} photo={photo} size="card" faded={item.used} />
        <span className="item-status"><span />{status.label}</span>
      </div>
      <div className="item-body">
        <h3 className="text-break">{item.name}</h3>
        <p className="item-meta text-break">{item.category} <span>·</span> Qty {item.quantity}</p>
        <p className="item-expiry"><Icon name="clock" size={15} /> {item.used ? 'Used before expiry' : daysLabel(item.expiryDate)}<span className="item-date">{formatDate(item.expiryDate)} UTC</span></p>
        <div className="freshness-bar" role="img" aria-label={item.used ? 'Item used' : `${bar}% of freshness window left`}><span style={{ width: `${bar}%` }} /></div>
        <div className="item-actions">
          {!item.used && <button type="button" className="btn btn-ghost" onClick={onEdit} disabled={busy}><Icon name="edit" size={15} /> Edit</button>}
          {!item.used && status.color !== 'danger' && <button type="button" className="btn btn-ghost use-item" onClick={onUse} disabled={busy}><Icon name="check" size={15} /> Mark as used</button>}
          <button type="button" className="btn btn-ghost delete-item" onClick={onDelete} disabled={busy}><Icon name="trash" size={15} /> Delete</button>
        </div>
      </div>
    </article>
  );
}
