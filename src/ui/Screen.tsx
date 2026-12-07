import { useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from './Icon.tsx';

/** A routed screen: names itself for assistive tech, the tab title and the shot list. */
export function Screen({ name, title, children, className = '' }: { name: string; title: string; children: ReactNode; className?: string }) {
  useEffect(() => {
    document.title = title === 'Home Bar' ? title : `${title} · Home Bar`;
  }, [title]);
  return <div className={`screen screen--${name} ${className}`} data-screen={name}>{children}</div>;
}

/** The strip at the top of a page inside a section: the way back, and the page's own actions. */
export function BackBar({ to, label, children }: { to: string; label: string; children?: ReactNode }) {
  const navigate = useNavigate();
  // Inside the app, Back means back; arriving from a link, it means up.
  const back = () => ((window.history.state as { idx?: number } | null)?.idx ? navigate(-1) : navigate(to));
  return (
    <div className="backbar">
      <button type="button" className="backbar__back" onClick={back}><Icon name="back" size={20} />{label}</button>
      {children && <div className="backbar__actions">{children}</div>}
    </div>
  );
}

/** Says the outcome of an action to screen readers; sighted users see the page change. */
export function announce(message: string) {
  const region = document.getElementById('live');
  if (!region) return;
  region.textContent = '';
  window.setTimeout(() => { region.textContent = message; }, 50);
}

/** `lead` is for a screen whose empty state is its only heading. */
export function Empty({ title, lead = false, children }: { title: string; lead?: boolean; children: ReactNode }) {
  const Heading = lead ? 'h1' : 'h2';
  return (
    <div className="empty" data-empty="">
      <Heading className="empty__title">{title}</Heading>
      {children}
    </div>
  );
}
