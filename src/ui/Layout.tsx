import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { useAppState } from '../store/app.ts';
import { Byline, Wordmark } from './Brand.tsx';
import { Icon, type IconName } from './Icon.tsx';

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/bar', label: 'My Bar', icon: 'bar' },
  { to: '/', label: 'Make', icon: 'make' },
  { to: '/explore', label: 'Explore', icon: 'explore' },
  { to: '/favorites', label: 'Favorites', icon: 'favorites' },
];

const TOP_LEVEL = new Set(TABS.map((t) => t.to));

/** Which section a page belongs to, so a recipe opened from Explore keeps Explore lit. */
function sectionOf(pathname: string, from: string | undefined): string {
  if (pathname.startsWith('/bar')) return '/bar';
  if (pathname.startsWith('/explore')) return '/explore';
  if (pathname.startsWith('/favorites')) return '/favorites';
  if (pathname.startsWith('/drinks') && from) return from;
  if (pathname.startsWith('/drinks') || pathname === '/') return '/';
  return '';
}

export function Layout() {
  const state = useAppState();
  const location = useLocation();
  const type = useNavigationType();
  const main = useRef<HTMLElement>(null);
  const welcome = !state.onboarded && location.pathname === '/';
  const section = sectionOf(location.pathname, (location.state as { from?: string } | null)?.from);

  // A new page starts at its top, with focus on the page; Back keeps the browser's restored position.
  // Only a change of page counts: a search or filter rewriting the query string must not steal focus.
  const arrivedBy = useRef(type);
  arrivedBy.current = type;
  useEffect(() => {
    if (arrivedBy.current === 'POP') return;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  if (welcome) return <main id="main" className="solo"><Outlet /><div id="live" className="vh" role="status" aria-live="polite" /></main>;

  return (
    <div className={`app${TOP_LEVEL.has(location.pathname) ? '' : ' app--sub'}`}>
      <a className="skip" href="#main">Skip to content</a>
      <div className="rail">
        <header className="masthead">
          <Wordmark />
          <Link className="masthead__count" to="/bar"><b>{state.bar.length}</b> in your bar</Link>
        </header>
        <nav className="tabs" aria-label="Sections">
          {TABS.map((t) => (
            <Link key={t.to} to={t.to} aria-current={section === t.to ? 'page' : undefined} className={section === t.to ? 'is-current' : ''}>
              <Icon name={t.icon} /><span>{t.label}</span>
            </Link>
          ))}
        </nav>
        <footer className="rail__foot">
          <Link to="/about">About and sources</Link>
          <Byline />
        </footer>
      </div>
      <main id="main" ref={main} tabIndex={-1}>
        <Outlet />
        <footer className="colophon">
          <Link to="/about">About and sources</Link>
          <Byline />
        </footer>
      </main>
      <div id="live" className="vh" role="status" aria-live="polite" />
    </div>
  );
}
