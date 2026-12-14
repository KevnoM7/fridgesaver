import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Icon from '../components/Icon';
import FoodTile from '../components/FoodTile';
import { useToast } from '../components/Toast';
import usePhotos from '../hooks/usePhotos';
import usePageTitle from '../hooks/usePageTitle';
import { daysLabel } from '../utils/expiry.js';
import { soonestFirst } from '../utils/items.js';

const MESSAGES = ['Checking your fridge…', 'Asking Gemini for ideas…', 'Balancing the flavours…', 'Plating up your recipe…'];

export default function Recipe() {
  usePageTitle('Rescue Recipe');
  const { notify } = useToast();
  const { photos } = usePhotos();
  const [recipe, setRecipe] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [expiring, setExpiring] = useState(null);
  const [haveIngredients, setHaveIngredients] = useState(() => new Set());
  const [doneSteps, setDoneSteps] = useState(() => new Set());
  const result = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    api.get('/items', { signal: controller.signal })
      .then(({ data }) => setExpiring(soonestFirst(data.filter((item) => new Date(item.expiryDate).getTime() - Date.now() <= 3 * 86400000), 8)))
      .catch(() => setExpiring(null)); // The list is a nice extra; the recipe button still works without it.
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!loading) return undefined;
    const timer = setInterval(() => setStep((value) => (value + 1) % MESSAGES.length), 1800);
    return () => clearInterval(timer);
  }, [loading]);

  useEffect(() => { if (recipe) result.current?.focus(); }, [recipe]);

  async function rescue() {
    if (loading) return;
    setLoading(true);
    setStep(0);
    setError('');
    setRecipe(null);
    setHaveIngredients(new Set());
    setDoneSteps(new Set());
    try {
      const { data } = await api.post('/recipe', null, { timeout: 25000 });
      setRecipe({ title: data.title, ingredients: Array.isArray(data.ingredients) ? data.ingredients : [], steps: Array.isArray(data.steps) ? data.steps : [] });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load a recipe. Check the API and try again.');
    } finally {
      setLoading(false);
    }
  }

  function toggle(setter, index) {
    setter((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index); else next.add(index);
      return next;
    });
  }

  async function copyRecipe() {
    const text = `${recipe.title}\n\nIngredients\n${recipe.ingredients.map((entry) => `- ${entry}`).join('\n')}\n\nSteps\n${recipe.steps.map((entry, index) => `${index + 1}. ${entry}`).join('\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      notify('Recipe copied to clipboard.');
    } catch {
      notify('Could not copy. Select the text and copy it manually.', 'danger');
    }
  }

  return (
    <section className="page-enter recipe-page">
      <div className="page-head">
        <div>
          <p className="eyebrow section-kicker">Fridge to table</p>
          <h1 className="page-title">Rescue Recipe</h1>
          <p className="page-sub">One recipe using ingredients that expire within the next three days. Expired and used items are skipped.</p>
        </div>
        <Link className="btn btn-outline-strong" to="/dashboard">Back to fridge</Link>
      </div>

      <div className="recipe-layout">
        <div className="panel recipe-intro">
          <span className="metric-icon mint mb-3"><Icon name="chef" size={23} /></span>
          <h2>Ready to rescue</h2>
          {expiring === null && <p className="panel-note">Checking what is expiring…</p>}
          {expiring && expiring.length === 0 && <p className="panel-note">Nothing is expiring in the next three days. You can still try, but the recipe needs items that are close to their date.</p>}
          {expiring && expiring.length > 0 && <ul className="use-first compact-list">
            {expiring.map((item) => <li key={item._id} className="item-warning">
              <FoodTile name={item.name} category={item.category} photo={photos[item._id]} size="sm" />
              <div><strong className="text-break">{item.name}</strong><span>{daysLabel(item.expiryDate)}</span></div>
            </li>)}
          </ul>}
          <button type="button" className="btn btn-success btn-lg w-100 mt-3" onClick={rescue} disabled={loading}>
            <Icon name="spark" size={18} /> {loading ? 'Generating…' : recipe ? 'Try another recipe' : 'Generate recipe'}
          </button>
        </div>

        <div className="recipe-result" aria-live="polite">
          {!loading && !recipe && !error && <div className="empty-panel"><span className="empty-emoji" aria-hidden="true">👩‍🍳</span><h3>Your recipe will appear here</h3><p>Press Generate recipe and we’ll cook something up from your expiring food.</p></div>}
          {loading && <div className="panel generating" role="status"><span className="spinner" aria-hidden="true" /><p>{MESSAGES[step]}</p><div className="skeleton-line" /><div className="skeleton-line short" /><div className="skeleton-line" /></div>}
          {error && <p role="alert" className="alert alert-danger">{error}</p>}
          {recipe && <article className="panel recipe-card" ref={result} tabIndex={-1}>
            <div className="recipe-card-head">
              <div><p className="eyebrow section-kicker">AI-generated</p><h2>{recipe.title}</h2></div>
              <div className="recipe-tools">
                <button type="button" className="icon-button" onClick={copyRecipe} aria-label="Copy recipe" title="Copy"><Icon name="copy" size={18} /></button>
                <button type="button" className="icon-button" onClick={() => window.print()} aria-label="Print recipe" title="Print"><Icon name="print" size={18} /></button>
              </div>
            </div>
            <div className="recipe-columns">
              <div>
                <h3>Ingredients <small>{haveIngredients.size}/{recipe.ingredients.length} ready</small></h3>
                <ul className="checklist">
                  {recipe.ingredients.map((ingredient, index) => <li key={index}>
                    <label className={haveIngredients.has(index) ? 'is-done' : ''}><input type="checkbox" checked={haveIngredients.has(index)} onChange={() => toggle(setHaveIngredients, index)} /><span>{ingredient}</span></label>
                  </li>)}
                </ul>
              </div>
              <div>
                <h3>Steps <small>{doneSteps.size}/{recipe.steps.length} done</small></h3>
                <ol className="step-list">
                  {recipe.steps.map((entry, index) => <li key={index} className={doneSteps.has(index) ? 'is-done' : ''}>
                    <button type="button" onClick={() => toggle(setDoneSteps, index)} aria-pressed={doneSteps.has(index)}><span className="step-badge">{doneSteps.has(index) ? <Icon name="check" size={15} /> : index + 1}</span><span>{entry}</span></button>
                  </li>)}
                </ol>
              </div>
            </div>
            <p className="small text-body-secondary mb-0">AI-generated recipe. Use only ingredients that are safe to eat and have been stored properly.</p>
          </article>}
        </div>
      </div>
    </section>
  );
}
