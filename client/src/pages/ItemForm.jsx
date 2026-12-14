import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import Icon from '../components/Icon';
import FoodTile from '../components/FoodTile';
import { useToast } from '../components/Toast';
import usePhotos from '../hooks/usePhotos';
import usePageTitle from '../hooks/usePageTitle';
import { daysLabel, expiryStatus } from '../utils/expiry.js';
import { CATEGORY_CHOICES, FOOD_SUGGESTIONS, getFoodArt } from '../utils/foodArt.js';
import { resizeImage } from '../utils/photos.js';

const empty = { name: '', quantity: '1', category: '', expiryDate: '' };
const QUICK_DATES = [{ label: 'Tomorrow', days: 1 }, { label: '3 days', days: 3 }, { label: '1 week', days: 7 }, { label: '2 weeks', days: 14 }, { label: '1 month', days: 30 }];
const inDays = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

export default function ItemForm() {
  const { id } = useParams();
  usePageTitle(id ? 'Edit item' : 'Add item');
  const navigate = useNavigate();
  const { notify } = useToast();
  const { photos, setPhoto, dropPhoto } = usePhotos();
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [photo, setPhotoState] = useState(null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [dragging, setDragging] = useState(false);
  const categoryTouched = useRef(Boolean(id));
  const fileInput = useRef(null);

  useEffect(() => {
    if (!id) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    async function loadItem() {
      try {
        // Phase 5 provides a list endpoint, so find this item in the user's list.
        const { data } = await api.get('/items', { signal });
        if (signal.aborted) return;
        const item = data.find((entry) => entry._id === id);
        if (!item || item.used) {
          setLoadError(item ? 'A used item cannot be edited.' : 'Item not found.');
          return;
        }
        setForm({ name: item.name, category: item.category, quantity: String(item.quantity), expiryDate: item.expiryDate.slice(0, 10) });
      } catch (requestError) {
        if (!signal.aborted) setLoadError(requestError.response?.data?.message || 'Could not load this item.');
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    loadItem();
    return () => controller.abort();
  }, [id]);

  const savedPhoto = id && !photoChanged ? photos[id] : null;
  const shownPhoto = photoChanged ? photo : savedPhoto;

  function update(event) {
    const { name, value } = event.target;
    setForm((previous) => {
      const next = { ...previous, [name]: value };
      if (name === 'name' && !categoryTouched.current) {
        const guess = getFoodArt(value).category;
        if (guess) next.category = guess;
      }
      if (name === 'category') categoryTouched.current = true;
      return next;
    });
  }

  function pickCategory(value) {
    categoryTouched.current = true;
    setForm((previous) => ({ ...previous, category: value }));
  }

  function stepQuantity(delta) {
    setForm((previous) => ({ ...previous, quantity: String(Math.max(1, (Number(previous.quantity) || 1) + delta)) }));
  }

  async function chooseFile(file) {
    setPhotoError('');
    if (!file) return;
    try {
      setPhotoState(await resizeImage(file));
      setPhotoChanged(true);
    } catch (problem) {
      setPhotoError(problem.message);
    }
  }

  function removeChosenPhoto() {
    setPhotoState(null);
    setPhotoChanged(true);
    if (fileInput.current) fileInput.current.value = '';
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setError('');
    setSaving(true);
    const fields = { ...form, name: form.name.trim(), category: form.category.trim(), quantity: Number(form.quantity) };
    try {
      let savedId = id;
      if (id) {
        await api.put(`/items/${id}`, fields);
      } else {
        const { data } = await api.post('/items', fields);
        savedId = data?._id || data?.item?._id;
      }
      let message = id ? `${fields.name} updated.` : `${fields.name} added to your fridge.`;
      if (photoChanged) {
        if (!photo && savedId) dropPhoto(savedId);
        else if (photo && (!savedId || !setPhoto(savedId, photo))) message += ' The photo could not be saved in this browser.';
      }
      notify(message);
      navigate('/dashboard', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save this item. Try again.');
    } finally {
      setSaving(false);
    }
  }

  const previewExpiry = form.expiryDate ? `${form.expiryDate}T23:59:59.999Z` : '';
  const previewStatus = previewExpiry ? expiryStatus(previewExpiry) : { label: 'Pick a date', color: 'secondary' };

  return (
    <section className="page-enter item-form-page">
      <div className="page-head">
        <div>
          <p className="eyebrow section-kicker">Inventory</p>
          <h1 className="page-title">{id ? 'Edit item' : 'Add item'}</h1>
          <p className="page-sub">{id ? 'Update the details or change the photo.' : 'Tell us what you bought and when it expires.'}</p>
        </div>
        <Link className="btn btn-outline-strong" to="/dashboard">Back to fridge</Link>
      </div>

      {loading && <p role="status" className="panel">Loading item…</p>}
      {(loadError || error) && <p className="alert alert-danger" role="alert">{loadError || error}</p>}

      {!loading && !loadError && <div className="form-layout">
        <form onSubmit={submit} className="panel form-panel">
          <fieldset disabled={saving}>
            <label htmlFor="name" className="form-label">Name</label>
            <input id="name" name="name" className="form-control" value={form.name} onChange={update} maxLength={100} required list="food-suggestions" placeholder="e.g. Milk, Spinach, Leftover rice" autoComplete="off" />
            <datalist id="food-suggestions">{FOOD_SUGGESTIONS.map((food) => <option key={food} value={food} />)}</datalist>

            <label htmlFor="category" className="form-label mt-4">Category</label>
            <input id="category" name="category" className="form-control" value={form.category} onChange={update} maxLength={50} required placeholder="Pick one below or type your own" />
            <div className="chip-row compact" role="group" aria-label="Suggested categories">
              {CATEGORY_CHOICES.map((choice) => <button type="button" key={choice} className="chip" aria-pressed={form.category.trim().toLowerCase() === choice.toLowerCase()} onClick={() => pickCategory(choice)}>{choice}</button>)}
            </div>

            <div className="form-row mt-4">
              <div>
                <label htmlFor="quantity" className="form-label">Quantity</label>
                <div className="stepper">
                  <button type="button" onClick={() => stepQuantity(-1)} aria-label="Decrease quantity"><Icon name="minus" size={16} /></button>
                  <input id="quantity" name="quantity" className="form-control" type="number" min="1" step="any" value={form.quantity} onChange={update} required />
                  <button type="button" onClick={() => stepQuantity(1)} aria-label="Increase quantity"><Icon name="plus" size={16} /></button>
                </div>
              </div>
              <div>
                <label htmlFor="expiryDate" className="form-label">Expiry date</label>
                <input id="expiryDate" name="expiryDate" className="form-control" type="date" value={form.expiryDate} onChange={update} required />
              </div>
            </div>
            <div className="chip-row compact" role="group" aria-label="Quick expiry dates">
              {QUICK_DATES.map((option) => <button type="button" key={option.days} className="chip" aria-pressed={form.expiryDate === inDays(option.days)} onClick={() => setForm((previous) => ({ ...previous, expiryDate: inDays(option.days) }))}>{option.label}</button>)}
            </div>
            <p className="form-text">Expiry is at the end of this date in UTC.</p>

            <p className="form-label mt-4 mb-2">Photo <span className="optional">(optional)</span></p>
            <div className={`dropzone ${dragging ? 'is-dragging' : ''}`}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files?.[0]); }}>
              <FoodTile name={form.name} category={form.category} photo={shownPhoto} size="sm" />
              <div className="dropzone-text">
                <strong>{shownPhoto ? 'Photo added' : 'Add a photo'}</strong>
                <span>Drag an image here or choose one. Saved in this browser only.</span>
                <div className="dropzone-buttons">
                  <label className="btn btn-sm btn-outline-strong mb-0"><Icon name="camera" size={15} /> {shownPhoto ? 'Change' : 'Choose photo'}
                    <input ref={fileInput} className="visually-hidden" type="file" accept="image/*" onChange={(event) => chooseFile(event.target.files?.[0])} />
                  </label>
                  {shownPhoto && <button type="button" className="btn btn-sm btn-ghost delete-item" onClick={removeChosenPhoto}><Icon name="trash" size={15} /> Remove</button>}
                </div>
              </div>
            </div>
            {photoError && <p className="alert alert-danger mt-2 mb-0" role="alert">{photoError}</p>}

            <div className="form-actions">
              <button type="submit" className="btn btn-success btn-lg">{saving ? 'Saving…' : id ? 'Save changes' : 'Save item'}</button>
              <Link className="btn btn-link" to="/dashboard">Cancel</Link>
            </div>
          </fieldset>
        </form>

        <aside className="preview-column" aria-label="Live preview">
          <p className="eyebrow section-kicker">Live preview</p>
          <article className={`fridge-item preview-card item-${previewStatus.color}`}>
            <div className="item-media">
              <FoodTile name={form.name} category={form.category} photo={shownPhoto} size="card" />
              <span className="item-status"><span />{previewStatus.label}</span>
            </div>
            <div className="item-body">
              <h3 className="text-break">{form.name.trim() || 'Food name'}</h3>
              <p className="item-meta text-break">{form.category.trim() || 'Category'} <span>·</span> Qty {form.quantity || 1}</p>
              <p className="item-expiry"><Icon name="clock" size={15} /> {previewExpiry ? daysLabel(previewExpiry) : 'Choose an expiry date'}</p>
            </div>
          </article>
          <p className="preview-tip"><Icon name="info" size={16} /> A matching food picture is chosen automatically from the name.</p>
        </aside>
      </div>}
    </section>
  );
}
