import { Link, useSearchParams } from 'react-router-dom';
import { cocktail } from '../data/library.ts';
import type { Cocktail } from '../domain/schema.ts';
import { useAppState, useShelf } from '../store/app.ts';
import { DrinkRow } from '../ui/DrinkRow.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Plate } from '../ui/Plate.tsx';
import { Empty, Screen } from '../ui/Screen.tsx';
import { dayOf } from '../ui/words.ts';

const TABS = [
  { id: 'favorites', label: 'Favorites' },
  { id: 'want', label: 'Want to try' },
  { id: 'made', label: 'Made' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const known = (ids: string[]) => ids.map(cocktail).filter((c): c is Cocktail => c !== undefined);

export function Favorites() {
  const state = useAppState();
  const shelf = useShelf();
  const [params, setParams] = useSearchParams();
  const tab: TabId = TABS.find((t) => t.id === params.get('tab'))?.id ?? 'favorites';
  const favorites = known(state.favorites).sort((a, b) => a.name.localeCompare(b.name));
  const want = known(state.wantToTry).sort((a, b) => a.name.localeCompare(b.name));
  const made = state.made.filter((m) => cocktail(m.id));
  const counts: Record<TabId, number> = { favorites: favorites.length, want: want.length, made: made.length };

  return (
    <Screen name="favorites" title="Favorites">
      <header className="pagehead">
        <h1>Favorites</h1>
        <p className="pagehead__sub">The drinks you keep, the ones you mean to try, and what you have made.</p>
      </header>
      <div className="filters">
        <div className="filters__tabs" role="group" aria-label="Lists">
          {TABS.map((t) => (
            <button type="button" key={t.id} aria-pressed={tab === t.id} onClick={() => setParams(t.id === 'favorites' ? {} : { tab: t.id }, { replace: true })}>
              {t.label}{counts[t.id] > 0 && <span className="filters__count"> {counts[t.id]}</span>}
            </button>
          ))}
        </div>
      </div>

      {tab === 'favorites' && (favorites.length === 0 ? (
        <Empty title="No favorites yet">
          <p className="lead">Tap Favorite on any recipe and it is kept here, with a mark beside its name wherever it appears.</p>
          <p className="actions"><Link className="btn btn--primary" to="/">See what you can make</Link></p>
        </Empty>
      ) : <ul className="rows rows--two">{favorites.map((c) => <DrinkRow key={c.id} c={c} match={shelf.match(c)} variant="library" />)}</ul>)}

      {tab === 'want' && (want.length === 0 ? (
        <Empty title="Nothing waiting to be tried">
          <p className="lead">Mark a recipe Want to try and it waits here. Making it takes it off the list.</p>
          <p className="actions"><Link className="btn btn--primary" to="/explore">Browse the library</Link></p>
        </Empty>
      ) : <ul className="rows rows--two">{want.map((c) => <DrinkRow key={c.id} c={c} match={shelf.match(c)} variant="library" />)}</ul>)}

      {tab === 'made' && (made.length === 0 ? (
        <Empty title="Your log is empty">
          <p className="lead">When you finish a drink in Bartender Mode, or tap I made this on a recipe, it is entered here with the date.</p>
          <p className="actions"><Link className="btn btn--primary" to="/">Make something</Link></p>
        </Empty>
      ) : (
        <ul className="rows madelog">
          {made.map((m) => {
            const c = cocktail(m.id)!;
            const note = state.notes[m.id];
            return (
              <li className="row" key={m.at + m.id}>
                <Link to={`/drinks/${c.id}`} state={{ from: '/favorites' }}>
                  <span className="thumb"><Plate c={c} /></span>
                  <span className="row__what">
                    <span className="row__name">{c.name}</span>
                    <span className="row__of">{note?.text ? note.text : 'No notes yet'}</span>
                  </span>
                  <span className="row__meta">
                    <span>{dayOf(m.at)}</span>
                    {note?.rating && <span className="row__stars" aria-label={`Rated ${note.rating} out of 5`}>{Array.from({ length: note.rating }, (_, i) => <Icon key={i} name="star" size={12} filled />)}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ))}
    </Screen>
  );
}
