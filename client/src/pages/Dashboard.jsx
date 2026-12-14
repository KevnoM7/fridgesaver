import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import Icon from '../components/Icon';
import ItemCard from '../components/ItemCard';
import FoodTile from '../components/FoodTile';
import HealthRing from '../components/HealthRing';
import AnimatedNumber from '../components/AnimatedNumber';
import { useToast } from '../components/Toast';
import { useConfirm } from '../components/ConfirmDialog';
import usePhotos from '../hooks/usePhotos';
import usePageTitle from '../hooks/usePageTitle';
import { daysLabel, itemStatus } from '../utils/expiry.js';
import { SORTS, badgeFor, filterByStatus, greeting, sortItems, statusCounts, soonestFirst } from '../utils/items.js';

const CHIPS = [
  { key: 'all', label: 'All' },
  { key: 'success', label: 'Fresh' },
  { key: 'warning', label: 'Expiring' },
  { key: 'danger', label: 'Expired' },
  { key: 'secondary', label: 'Used' },
];

function readView() {
  try { return localStorage.getItem('fridgesaver_view') === 'list' ? 'list' : 'grid'; } catch { return 'grid'; }
}

export default function Dashboard() {
  usePageTitle('My fridge');
  const navigate = useNavigate();
  const { notify } = useToast();
  const confirm = useConfirm();
  const { photos, dropPhoto } = usePhotos();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sort, setSort] = useState('soonest');
  const [view, setView] = useState(readView);
  const [allItems, setAllItems] = useState([]);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [foodSaved, setFoodSaved] = useState(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setLoadError('');

    async function load() {
      try {
        const filtered = search.trim() || category;
        const [all, stats, matching] = await Promise.all([
          api.get('/items', { signal }),
          api.get('/stats', { signal }),
          filtered ? api.get('/items', { signal, params: { search: search.trim(), category } }) : null,
        ]);
        if (signal.aborted) return;
        setAllItems(all.data);
        setItems(matching?.data ?? all.data);
        setCategories([...new Set(all.data.map((item) => item.category))].sort());
        setFoodSaved(stats.data.foodSaved);
      } catch (error) {
        if (!signal.aborted) setLoadError(error.response?.data?.message || 'Could not load your fridge. Check that the API is running.');
      } finally {
        if (!signal.aborted) { setLoading(false); setReady(true); }
      }
    }

    // Cancel stale searches when the user types again.
    const timer = setTimeout(load, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search, category, revision]);

  function changeView(next) {
    setView(next);
    try { localStorage.setItem('fridgesaver_view', next); } catch { /* ignore */ }
  }

  async function changeItem(item, deleting) {
    if (deleting) {
      const note = item.used ? ' This will also remove it from Food saved.' : '';
      const ok = await confirm({ title: `Delete ${item.name}?`, message: `This cannot be undone.${note}`, confirmLabel: 'Delete item' });
      if (!ok) return;
    }
    setBusy(true);
    try {
      if (deleting) {
        await api.delete(`/items/${item._id}`);
        dropPhoto(item._id);
        notify(`${item.name} deleted.`);
      } else {
        await api.patch(`/items/${item._id}/used`);
        notify(`Nice! ${item.name} saved from the bin.`);
        setBurst((value) => value + 1);
      }
      setLoading(true);
      setRevision((value) => value + 1);
    } catch (error) {
      notify(error.response?.data?.message || 'Could not update this item. Try again.', 'danger');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!burst) return undefined;
    const timer = setTimeout(() => setBurst(0), 1400);
    return () => clearTimeout(timer);
  }, [burst]);

  const counts = statusCounts(allItems);
  const inFridge = counts.success + counts.warning + counts.danger;
  const urgent = soonestFirst(allItems, 4);
  const badge = badgeFor(foodSaved ?? 0);
  const visible = sortItems(filterByStatus(items, statusFilter), sort);
  const isFiltered = Boolean(search.trim() || category || statusFilter !== 'all');
  const hasData = ready && !loadError;

  const stats = [
    { icon: 'fridge', label: 'In your fridge', value: ready ? inFridge : undefined, hint: 'Items not yet used', tone: 'mint' },
    { icon: 'clock', label: 'Expiring soon', value: ready ? counts.warning : undefined, hint: 'Use within 3 days', tone: 'amber' },
    { icon: 'alert', label: 'Expired', value: ready ? counts.danger : undefined, hint: 'Past their date', tone: 'rose' },
    { icon: 'check', label: 'Food saved', value: foodSaved ?? undefined, hint: 'Used before expiry', tone: 'sage' },
  ];

  return (
    <section className="page-enter">
      {burst > 0 && <div className="burst" key={burst} aria-hidden="true">{['🌱', '✨', '🍃', '🥬', '✨', '🌿', '🍅', '🍃'].map((emoji, index) => <span key={index} style={{ '--n': index }}>{emoji}</span>)}</div>}

      <div className="page-head">
        <div>
          <div className="workspace-label"><span className="status-dot" /> Fridge overview</div>
          <h1 className="page-title">{greeting()}.</h1>
          <p className="page-sub">{!hasData ? 'Loading your fridge…' : counts.warning ? `${counts.warning} item${counts.warning === 1 ? ' is' : 's are'} expiring soon. Let’s use ${counts.warning === 1 ? 'it' : 'them'} first.` : inFridge ? 'Everything looks fresh. Nice work.' : 'Your fridge is empty. Add something to get started.'}</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-outline-strong" to="/recipe"><Icon name="spark" size={17} /> Rescue Recipe</Link>
          <Link className="btn btn-success" to="/items/new"><Icon name="plus" size={18} /> Add item</Link>
        </div>
      </div>

      <div className="fridge-hero">
        <div className="hero-copy">
          <p className="eyebrow hero-kicker"><Icon name="leaf" size={15} /> Fridge to table</p>
          <h2>Your fridge, <em>fresher.</em></h2>
          <p>See what’s on hand, use what’s expiring, and make something good with it.</p>
          <Link className="btn btn-hero" to="/recipe"><Icon name="spark" size={18} /> Rescue Recipe <Icon name="arrow" size={16} /></Link>
        </div>
      </div>

      <div className="stat-grid" aria-live="polite">
        {stats.map(({ icon, label, value, hint, tone }) => <div className="metric" key={label}>
          <span className={`metric-icon ${tone}`}><Icon name={icon} size={21} /></span>
          <div><p className="metric-label">{label}</p><p className="metric-value"><AnimatedNumber value={value} /></p><p className="metric-hint">{hint}</p></div>
        </div>)}
      </div>

      <div className="insight-grid">
        <div className="panel">
          <div className="panel-head"><h2>Use these first</h2><Link to="/recipe" className="panel-link">Make a recipe <Icon name="arrow" size={14} /></Link></div>
          {!ready && <div className="skeleton-line" />}
          {hasData && urgent.length === 0 && <p className="panel-empty">Nothing is close to expiring. Add items to see what to use first.</p>}
          {hasData && urgent.length > 0 && <ul className="use-first">
            {urgent.map((item) => <li key={item._id} className={`item-${itemStatus(item).color}`}>
              <FoodTile name={item.name} category={item.category} photo={photos[item._id]} size="sm" />
              <div><strong className="text-break">{item.name}</strong><span>{daysLabel(item.expiryDate)}</span></div>
            </li>)}
          </ul>}
        </div>
        <div className="panel">
          <div className="panel-head"><h2>Fridge health</h2></div>
          <HealthRing fresh={counts.success} soon={counts.warning} expired={counts.danger} />
        </div>
        <div className="panel badge-panel">
          <div className="panel-head"><h2>Your impact</h2></div>
          <div className="badge-row"><span className="metric-icon sage"><Icon name="trophy" size={22} /></span><div><strong>{badge.name}</strong><span>{foodSaved ?? 0} item{foodSaved === 1 ? '' : 's'} saved</span></div></div>
          <div className="progress-track" role="img" aria-label={`${badge.progress}% to the next badge`}><span style={{ width: `${badge.progress}%` }} /></div>
          <p className="panel-note">{badge.next ? `${badge.next - (foodSaved ?? 0)} more to reach the next badge.` : 'You reached the top badge. Amazing!'}</p>
        </div>
      </div>

      <div className="inventory-heading">
        <div><p className="eyebrow section-kicker">Inventory</p><h2>What’s in your fridge</h2></div>
      </div>

      <div className="inventory-filters">
        <label className="filter-search"><Icon name="search" size={19} /><span className="visually-hidden">Search items</span>
          <input type="search" value={search} placeholder="Search food items…" maxLength={100} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <label className="filter-select"><span className="visually-hidden">Category</span>
          <select className="form-select" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {[...new Set([...categories, ...(category ? [category] : [])])].map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className="filter-select"><span className="visually-hidden">Sort by</span>
          <select className="form-select" value={sort} onChange={(event) => setSort(event.target.value)}>
            {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <div className="view-toggle" role="group" aria-label="Layout">
          <button type="button" aria-pressed={view === 'grid'} onClick={() => changeView('grid')} aria-label="Grid view"><Icon name="grid" size={18} /></button>
          <button type="button" aria-pressed={view === 'list'} onClick={() => changeView('list')} aria-label="List view"><Icon name="list" size={18} /></button>
        </div>
      </div>

      <div className="chip-row" role="group" aria-label="Filter by freshness">
        {CHIPS.map((chip) => <button type="button" key={chip.key} className={`chip chip-${chip.key}`} aria-pressed={statusFilter === chip.key} onClick={() => setStatusFilter(chip.key)}>
          {chip.label}<span>{counts[chip.key]}</span>
        </button>)}
      </div>

      {!ready && !loadError && <div className="item-grid" role="status"><span className="visually-hidden">Loading your fridge…</span>{[0, 1, 2].map((n) => <div className="fridge-item skeleton-card" key={n}><div className="skeleton-media" /><div className="skeleton-line" /><div className="skeleton-line short" /></div>)}</div>}
      {loadError && <div className="alert alert-danger" role="alert">{loadError} <button className="btn btn-sm btn-outline-danger" onClick={() => setRevision((value) => value + 1)}>Try again</button></div>}
      {hasData && visible.length === 0 && <div className="empty-panel" role="status">
        <span className="empty-emoji" aria-hidden="true">{isFiltered ? '🔎' : '🧊'}</span>
        <h3>{isFiltered ? 'No items match your filters.' : 'Your fridge is empty'}</h3>
        <p>{isFiltered ? 'Try a different search, category or freshness filter.' : 'Add your first food item to start tracking expiry dates.'}</p>
        {isFiltered && <button className="btn btn-outline-success" onClick={() => { setSearch(''); setCategory(''); setStatusFilter('all'); }}>Clear filters</button>}
        {!isFiltered && <Link className="btn btn-success" to="/items/new"><Icon name="plus" size={17} /> Add your first item</Link>}
      </div>}
      {hasData && visible.length > 0 && <div className={`item-grid ${view === 'list' ? 'view-list' : ''} ${loading ? 'is-refreshing' : ''}`} aria-busy={loading}>
        {visible.map((item, index) => <ItemCard key={item._id} item={item} index={index} photo={photos[item._id]} busy={busy} onEdit={() => navigate(`/items/${item._id}/edit`)} onUse={() => changeItem(item, false)} onDelete={() => changeItem(item, true)} />)}
      </div>}
    </section>
  );
}
