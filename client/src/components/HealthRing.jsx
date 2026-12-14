// Donut chart: how the fridge splits into fresh, expiring and expired items.
export default function HealthRing({ fresh = 0, soon = 0, expired = 0 }) {
  const total = fresh + soon + expired;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const parts = [
    { key: 'fresh', value: fresh, label: 'Fresh' },
    { key: 'soon', value: soon, label: 'Expiring soon' },
    { key: 'expired', value: expired, label: 'Expired' },
  ];
  let offset = 0;
  const percent = total ? Math.round((fresh / total) * 100) : 0;

  return <div className="health-ring">
    <svg viewBox="0 0 100 100" role="img" aria-label={total ? `${percent}% of your items are fresh` : 'No items yet'}>
      <circle className="ring-track" cx="50" cy="50" r={radius} fill="none" strokeWidth="11" />
      {total > 0 && parts.map((part) => {
        const length = (part.value / total) * circumference;
        const circle = <circle key={part.key} className={`ring-${part.key}`} cx="50" cy="50" r={radius} fill="none" strokeWidth="11"
          strokeDasharray={`${Math.max(0, length - (length > 4 ? 2 : 0))} ${circumference}`} strokeDashoffset={-offset} transform="rotate(-90 50 50)" strokeLinecap="round" />;
        offset += length;
        return part.value ? circle : null;
      })}
      <text x="50" y="49" textAnchor="middle" className="ring-value">{total ? `${percent}%` : '—'}</text>
      <text x="50" y="62" textAnchor="middle" className="ring-caption">fresh</text>
    </svg>
    <ul className="ring-legend">
      {parts.map((part) => <li key={part.key}><span className={`legend-dot dot-${part.key}`} />{part.label}<strong>{part.value}</strong></li>)}
    </ul>
  </div>;
}
