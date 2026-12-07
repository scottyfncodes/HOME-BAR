import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cocktail } from '../data/library.ts';
import { ingredient } from '../domain/ingredients.ts';
import type { Unlock } from '../domain/unlocks.ts';
import { dispatch, useAppState, useShelf } from '../store/app.ts';
import { actions } from '../store/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Plate } from '../ui/Plate.tsx';
import { announce, BackBar, Screen } from '../ui/Screen.tsx';
import { nameOf, plural } from '../ui/words.ts';

const SHOWN = 12;

function Drinks({ ids }: { ids: string[] }) {
  return (
    <ul className="minis">
      {ids.map((id) => {
        const c = cocktail(id)!;
        return <li key={id}><Link to={`/drinks/${id}`} state={{ from: '/bar' }}><span className="thumb thumb--s"><Plate c={c} /></span>{c.name}</Link></li>;
      })}
    </ul>
  );
}

export function Expand() {
  const state = useAppState();
  const shelf = useShelf();
  const wanted = (useLocation().state as { open?: string } | null)?.open;
  const [added, setAdded] = useState<{ id: string; unlocked: string[] } | null>(null);
  const [all, setAll] = useState(false);

  const suggestions = shelf.suggestions();
  const unlockers = suggestions.filter((u) => u.unlocks.length > 0);
  const closer = suggestions.filter((u) => u.unlocks.length === 0 && u.bringsCloser.length > 0).slice(0, 8);
  const versatile = [...suggestions].sort((a, b) => b.usedIn - a.usedIn).slice(0, 10);
  const empty = state.bar.length === 0;

  const add = (u: Unlock) => {
    dispatch(actions.addToBar([u.ingredient]));
    setAdded({ id: u.ingredient, unlocked: u.unlocks });
    announce(`${nameOf(u.ingredient)} is on your shelf. ${plural(u.unlocks.length, 'more drink')} ready to pour.`);
  };
  const undo = () => {
    if (!added) return;
    dispatch(actions.removeFromBar([added.id]));
    setAdded(null);
  };

  const item = (u: Unlock, lead: string, drinks: string[], open: boolean) => {
    const def = ingredient(u.ingredient);
    const listed = state.shopping.includes(u.ingredient);
    return (
      <li key={u.ingredient} className="suggestion" data-suggestion="">
        <details open={open}>
          <summary>
            <span className="suggestion__name">{def.name}{(def.hint || listed) && <small>{[def.hint, listed && 'On your list'].filter(Boolean).join(' · ')}</small>}</span>
            <b className="suggestion__n">{lead}</b>
          </summary>
          {drinks.length > 0 && <Drinks ids={drinks} />}
          <p className="suggestion__use">Used in {plural(u.usedIn, 'recipe')} in the library.</p>
          <p className="suggestion__actions">
            <button type="button" className="btn btn--quiet" aria-pressed={listed} onClick={() => dispatch(actions.toggleShopping(u.ingredient))}><Icon name={listed ? 'check' : 'list'} size={20} />{listed ? 'On your list' : 'Add to list'}</button>
            <button type="button" className="btn btn--quiet" data-action="add-to-bar" onClick={() => add(u)}><Icon name="plus" size={20} />I have this</button>
          </p>
        </details>
      </li>
    );
  };

  return (
    <Screen name="expand" title="Expand your bar">
      <BackBar to="/bar" label="My Bar" />
      <header className="pagehead">
        <h1>Expand your bar</h1>
        <p className="pagehead__sub">{empty ? 'With an empty shelf no single bottle makes a drink, so these are the most useful to own.' : 'What one more bottle would let you pour, worked out from your shelf and every recipe in the library.'}</p>
      </header>

      {added && (
        <section className="unlocked" data-unlocked="" aria-live="polite">
          <p className="unlocked__line"><Icon name="check" size={20} /><span><b>{nameOf(added.id)}</b>, now on your shelf.</span><button type="button" className="textbtn" onClick={undo}>Undo</button></p>
          <h2>{added.unlocked.length === 0 ? 'Nothing new yet, but you are closer.' : `${plural(added.unlocked.length, 'more drink')} ready to pour`}</h2>
          {added.unlocked.length > 0 && <p className="unlocked__sum">That makes {shelf.ready.length} in all, up from {shelf.ready.length - added.unlocked.length}.</p>}
          <Drinks ids={added.unlocked} />
        </section>
      )}

      {unlockers.length > 0 && (
        <section>
          <div className="sec"><h2>One bottle away</h2><span>most new drinks first</span></div>
          <ol className="suggestions">
            {(all ? unlockers : unlockers.slice(0, SHOWN)).map((u, i) => item(u, `+${plural(u.unlocks.length, 'drink')}`, u.unlocks, wanted ? wanted === u.ingredient : i === 0 && !added))}
          </ol>
          {unlockers.length > SHOWN && !all && <button type="button" className="btn btn--quiet btn--wide" onClick={() => setAll(true)}>Show all {unlockers.length}</button>}
        </section>
      )}

      {!empty && closer.length > 0 && (
        <section>
          <div className="sec"><h2>Getting closer</h2><span>leaves drinks one short</span></div>
          <ol className="suggestions">{closer.map((u) => item(u, `${u.bringsCloser.length} closer`, u.bringsCloser, false))}</ol>
        </section>
      )}

      {empty && (
        <section>
          <div className="sec"><h2>The most useful bottles</h2><span>by recipes that use them</span></div>
          <ol className="suggestions">{versatile.map((u) => item(u, plural(u.usedIn, 'recipe'), [], false))}</ol>
        </section>
      )}

      {!empty && unlockers.length === 0 && closer.length === 0 && <p className="note">Your shelf already makes everything it can reach in one step. Impressive.</p>}
    </Screen>
  );
}
