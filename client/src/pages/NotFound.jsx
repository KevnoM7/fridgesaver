import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import usePageTitle from '../hooks/usePageTitle';

export default function NotFound() {
  usePageTitle('Page not found');
  return <main id="main-content" tabIndex={-1} className="not-found">
    <div className="not-found-emoji" aria-hidden="true">🥫</div>
    <p className="eyebrow section-kicker">Error 404</p>
    <h1>This page has expired.</h1>
    <p>The page you are looking for does not exist or has been moved.</p>
    <Link className="btn btn-success btn-lg" to="/dashboard"><Icon name="home" size={18} /> Back to my fridge</Link>
  </main>;
}
