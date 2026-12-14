import { Link, Navigate } from 'react-router-dom';
import { getToken } from '../api';
import { hasActiveSession } from '../utils/session.js';
import { Brand } from '../components/AppShell';
import FoodTile from '../components/FoodTile';
import Icon from '../components/Icon';
import ThemeToggle from '../components/ThemeToggle';
import usePageTitle from '../hooks/usePageTitle';

const FEATURES = [
  { icon: 'bell', title: 'Expiry at a glance', text: 'Every item is colour-coded as fresh, expiring soon or expired, with a clear countdown.' },
  { icon: 'image', title: 'Visual fridge', text: 'Items get a smart food illustration automatically, or add your own photo.' },
  { icon: 'spark', title: 'AI Rescue Recipes', text: 'One tap turns the food that is about to expire into a recipe you can cook tonight.' },
  { icon: 'search', title: 'Search and filters', text: 'Find anything fast by name, category or freshness, and sort by what to use first.' },
  { icon: 'trophy', title: 'Food saved tracker', text: 'Mark items as used and watch your saved count and badges grow.' },
  { icon: 'shield', title: 'Private by design', text: 'Hashed passwords and token-protected routes keep your fridge yours alone.' },
];

const STEPS = [
  { n: '1', title: 'Add what you have', text: 'Type a food name, pick an expiry date and optionally add a photo. It takes seconds.' },
  { n: '2', title: 'Watch the clock', text: 'See what is fresh and what needs eating soon, sorted so the urgent items come first.' },
  { n: '3', title: 'Rescue it', text: 'Generate a recipe from the expiring items, cook it, then mark the food as saved.' },
];

const DEMO = [
  { name: 'Milk', category: 'Dairy', label: '2 days left', tone: 'warning', status: 'Expiring soon' },
  { name: 'Spinach', category: 'Vegetables', label: '9 days left', tone: 'success', status: 'Fresh' },
  { name: 'Leftover curry', category: 'Leftovers', label: 'Expires today', tone: 'warning', status: 'Expiring soon' },
];

export default function Landing() {
  usePageTitle('');
  if (hasActiveSession(getToken())) return <Navigate to="/dashboard" replace />;

  return <div className="landing" id="main-content" tabIndex={-1}>
    <header className="landing-nav">
      <Brand />
      <nav aria-label="Site">
        <a href="#features">Features</a>
        <a href="#how">How it works</a>
      </nav>
      <div className="landing-actions">
        <ThemeToggle />
        <Link className="btn btn-ghost-strong" to="/login">Log in</Link>
        <Link className="btn btn-success" to="/register">Get started</Link>
      </div>
    </header>

    <section className="landing-hero">
      <div className="landing-copy">
        <p className="eyebrow hero-kicker"><Icon name="leaf" size={15} /> Fridge to table</p>
        <h1>Stop throwing food away. <em>Start cooking with it.</em></h1>
        <p className="lead-text">FridgeSaver keeps track of what is in your fridge, warns you before it expires, and uses AI to turn the food you already have into your next meal.</p>
        <div className="landing-cta">
          <Link className="btn btn-success btn-lg" to="/register">Create free account <Icon name="arrow" size={18} /></Link>
          <Link className="btn btn-outline-strong btn-lg" to="/login">I have an account</Link>
        </div>
        <ul className="trust-row"><li><Icon name="check" size={16} /> Free to use</li><li><Icon name="check" size={16} /> Works on phone and desktop</li><li><Icon name="check" size={16} /> Light and dark mode</li></ul>
      </div>
      <div className="landing-visual" aria-hidden="true">
        <div className="visual-photo" />
        <div className="demo-stack">
          {DEMO.map((item, index) => <div className={`demo-card item-${item.tone}`} key={item.name} style={{ '--i': index }}>
            <FoodTile name={item.name} category={item.category} size="sm" />
            <div><strong>{item.name}</strong><span>{item.label}</span></div>
            <em className="item-status"><span />{item.status}</em>
          </div>)}
          <div className="demo-recipe"><Icon name="spark" size={18} /> Rescue Recipe ready: <strong>Creamy spinach curry</strong></div>
        </div>
      </div>
    </section>

    <section className="landing-section" id="features"><div className="landing-inner">
      <p className="eyebrow section-kicker">Features</p>
      <h2>Everything you need to waste less</h2>
      <div className="feature-grid">
        {FEATURES.map((feature) => <article className="feature-card" key={feature.title}>
          <span className="metric-icon mint"><Icon name={feature.icon} size={22} /></span>
          <h3>{feature.title}</h3>
          <p>{feature.text}</p>
        </article>)}
      </div>
    </div></section>

    <section className="landing-section landing-alt" id="how"><div className="landing-inner">
      <p className="eyebrow section-kicker">How it works</p>
      <h2>From fridge to table in three steps</h2>
      <ol className="step-grid">
        {STEPS.map((step) => <li key={step.n}><span className="step-number">{step.n}</span><h3>{step.title}</h3><p>{step.text}</p></li>)}
      </ol>
    </div></section>

    <section className="landing-inner landing-band-wrap">
      <div className="landing-band">
        <h2>Ready to save some food?</h2>
        <p>Set up your fridge in a minute and let FridgeSaver do the remembering.</p>
        <Link className="btn btn-hero btn-lg" to="/register">Get started free <Icon name="arrow" size={18} /></Link>
      </div>
    </section>

    <footer className="landing-footer">
      <Brand />
      <p>Built with MongoDB, Express, React and Node.js. Recipes generated with Gemini.</p>
    </footer>
  </div>;
}
