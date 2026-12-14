import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { saveToken } from '../api';
import { Brand } from './AppShell';
import Icon from './Icon';
import ThemeToggle from './ThemeToggle';
import usePageTitle from '../hooks/usePageTitle';

const STRENGTH = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];

function strengthOf(password) {
  if (password.length < 8) return 0;
  let score = 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(score, 4);
}

export default function AuthForm({ registering = false }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const title = registering ? 'Create an account' : 'Log in';
  const strength = strengthOf(form.password);
  usePageTitle(title);

  function update(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const credentials = { email: form.email.trim(), password: form.password };
      if (registering) {
        await api.post('/register', { ...credentials, name: form.name.trim() });
        navigate('/login?registered=1', { replace: true });
      } else {
        const { data } = await api.post('/login', credentials);
        saveToken(data.token);
        navigate('/dashboard', { replace: true });
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not reach the API. Check that your backend is running.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className="auth-layout">
      <aside className="auth-aside">
        <Brand />
        <div className="auth-pitch">
          <div className="floating-foods" aria-hidden="true">
            <span style={{ '--h': 205 }}>🥛</span><span style={{ '--h': 6 }}>🍅</span><span style={{ '--h': 130 }}>🥬</span><span style={{ '--h': 40 }}>🥚</span>
          </div>
          <p className="eyebrow">Fridge to table</p>
          <h2>Good food shouldn’t go to waste.</h2>
          <p>Track expiry dates and turn food you already have into your next meal.</p>
          <ul className="auth-points">
            <li><Icon name="bell" size={18} /> Colour-coded expiry at a glance</li>
            <li><Icon name="spark" size={18} /> AI recipes from what’s expiring</li>
            <li><Icon name="shield" size={18} /> Private, password-protected account</li>
          </ul>
        </div>
      </aside>
      <section className="auth-panel">
        <div className="auth-top"><div className="auth-mobile-brand"><Brand /></div><ThemeToggle /></div>
        <div className="auth-form">
          <p className="eyebrow section-kicker">{registering ? 'Get started' : 'Welcome back'}</p>
          <h1>{title}</h1>
          <p className="text-body-secondary mb-4">{registering ? 'Create your account to start tracking your fridge.' : 'Sign in to see what’s fresh and what to use next.'}</p>
          {!registering && params.has('registered') && <p role="status" className="alert alert-success">Account created. You can now log in.</p>}
          {!registering && params.has('expired') && <p role="status" className="alert alert-warning">Your session ended. Please log in again.</p>}
          {error && <p role="alert" className="alert alert-danger">{error}</p>}
          <form onSubmit={submit}>
            <fieldset disabled={loading}>
              {registering && <div className="mb-3">
                <label className="form-label" htmlFor="name">Name</label>
                <input className="form-control" id="name" name="name" value={form.name} onChange={update} required maxLength={100} autoComplete="name" />
              </div>}
              <div className="mb-3">
                <label className="form-label" htmlFor="email">Email</label>
                <input className="form-control" id="email" name="email" type="email" value={form.email} onChange={update} required maxLength={254} autoComplete="email" />
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="password">Password</label>
                <div className="password-field">
                  <input className="form-control" id="password" name="password" type={show ? 'text' : 'password'} value={form.password} onChange={update} required minLength={8} autoComplete={registering ? 'new-password' : 'current-password'} aria-describedby={registering ? 'password-help' : undefined} />
                  <button type="button" className="password-toggle" onClick={() => setShow((value) => !value)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}><Icon name={show ? 'eyeOff' : 'eye'} size={18} /></button>
                </div>
                {registering && <div id="password-help" className="strength">
                  <div className={`strength-bars level-${strength}`} aria-hidden="true"><span /><span /><span /><span /></div>
                  <small>{form.password ? STRENGTH[strength] : 'Use at least 8 characters'}</small>
                </div>}
              </div>
              <button className="btn btn-success btn-lg w-100" type="submit">{loading ? 'Please wait…' : title}{!loading && <Icon name="arrow" size={17} />}</button>
            </fieldset>
          </form>
          <p className="mt-4 mb-0">
            {registering ? 'Already registered? ' : 'New to FridgeSaver? '}
            <Link to={registering ? '/login' : '/register'}>{registering ? 'Log in' : 'Create an account'}</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
