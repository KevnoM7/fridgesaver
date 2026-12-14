import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { clearToken } from '../api';
import Icon from './Icon';
import ThemeToggle from './ThemeToggle';

export function Brand({ to = '/' }) {
  return <Link to={to} className="brand"><span className="brand-mark"><Icon name="leaf" size={19} /></span>FridgeSaver</Link>;
}

export default function AppShell() {
  const navigate = useNavigate();
  function logout() {
    clearToken();
    navigate('/login', { replace: true });
  }

  return <div className="app-frame">
    <aside className="app-sidebar">
      <Brand to="/dashboard" />
      <div className="sidebar-navigation">
        <p className="eyebrow nav-caption">Workspace</p>
        <nav aria-label="Main navigation">
          <NavLink to="/dashboard"><Icon name="fridge" /> My fridge</NavLink>
          <NavLink to="/items/new"><Icon name="plus" /> Add item</NavLink>
          <NavLink to="/recipe"><Icon name="spark" /> Rescue Recipe</NavLink>
        </nav>
      </div>
      <div className="sidebar-bottom">
        <div className="sidebar-note"><Icon name="leaf" /><span><strong>Waste less.</strong><br />Make the most of what you have.</span></div>
        <div className="sidebar-tools">
          <ThemeToggle className="icon-button-wide" />
          <button type="button" className="logout-button" onClick={logout}><Icon name="logout" /> Log out</button>
        </div>
      </div>
    </aside>

    <header className="mobile-bar">
      <Brand to="/dashboard" />
      <div className="mobile-tools">
        <ThemeToggle />
        <button type="button" className="icon-button" onClick={logout} aria-label="Log out"><Icon name="logout" size={19} /></button>
      </div>
    </header>

    <main className="workspace" id="main-content" tabIndex={-1}><Outlet /></main>

    <nav className="bottom-nav" aria-label="Quick navigation">
      <NavLink to="/dashboard"><Icon name="fridge" /><span>Fridge</span></NavLink>
      <NavLink to="/items/new" className="bottom-add" aria-label="Add item"><Icon name="plus" size={24} /></NavLink>
      <NavLink to="/recipe"><Icon name="spark" /><span>Recipe</span></NavLink>
    </nav>
  </div>;
}
