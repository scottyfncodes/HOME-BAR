import { Link } from 'react-router-dom';
import { useState } from 'react';
import { CATEGORIES, INGREDIENTS, type IngredientDef } from '../domain/ingredients.ts';
import { LIBRARY } from '../data/library.ts';
import { createMatcher } from '../domain/matching.ts';
import { dispatch, store } from '../store/app.ts';
import { actions } from '../store/store.ts';
import { Byline, Mark } from '../ui/Brand.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { plural } from '../ui/words.ts';
import { firstCount } from './Make.tsx';

/** What most home shelves already hold: one tap ticks these, and anything missing can be unticked. */
const USUAL = ['london-dry-gin', 'vodka', 'bourbon', 'white-rum', 'tequila-blanco', 'triple-sec', 'sweet-vermouth', 'dry-vermouth', 'angostura-bitters', 'soda-water', 'tonic-water', 'lemon', 'lime', 'sugar'];

const STAPLES = INGREDIENTS.filter((d) => d.staple);
const GROUPS: { name: string; items: IngredientDef[] }[] = [
  ...CATEGORIES.map((cat) => ({ name: cat.name, items: INGREDIENTS.filter((d) => d.starter && !d.staple && d.category === cat.id) })).filter((g) => g.items.length > 0),
  { name: 'From the kitchen', items: STAPLES },
];

export function Welcome() {
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) => setPicked((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const usualOn = USUAL.every((id) => picked.has(id));
  const tickUsual = () => setPicked((prev) => {
    const next = new Set(prev);
    for (const id of USUAL) usualOn ? next.delete(id) : next.add(id);
    return next;
  });
  const finish = (ids: string[]) => {
    firstCount.pending = ids.length > 0;
    dispatch((s) => actions.finishOnboarding()(actions.addToBar(ids)(s)));
  };
  const matcher = createMatcher(picked);
  const ready = picked.size === 0 ? 0 : LIBRARY.filter((c) => matcher.cocktail(c).bucket === 'ready').length;

  return (
    <Screen name="welcome" title="Home Bar">
      <header className="welcome__head">
        <p className="welcome__brand"><Mark /><span>Home <em>Bar</em></span></p>
        <h1 data-ready="">What is on your shelf?</h1>
        {store.rejected() !== null && <p className="note note--warn">What this browser had saved for Home Bar could not be read. A copy has been kept; you can save it as a file from About once you are in.</p>}
        <p className="lead">Tick what you have and Home Bar shows the cocktails you can pour tonight. Near enough is fine; you can change it any time.</p>
        <button type="button" className="btn btn--quiet" aria-pressed={usualOn} onClick={tickUsual}>
          <Icon name={usualOn ? 'check' : 'plus'} size={20} />Tick the usual bottles
        </button>
      </header>

      {GROUPS.map((group) => (
        <fieldset className="pick" key={group.name}>
          <legend>{group.name}</legend>
          <div className="chips">
            {group.items.map((d) => {
              const on = picked.has(d.id);
              return (
                <button type="button" key={d.id} className={`chip chip--pick${on ? ' chip--on' : ''}`} aria-pressed={on} onClick={() => toggle(d.id)}>
                  {on && <Icon name="check" size={16} />}{d.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      <p className="welcome__more">There are {INGREDIENTS.filter((d) => !d.family && !d.derivedOnly && !d.always).length} ingredients in all. You can add the rest, and your own, in My Bar. Or <Link to="/explore">browse the library first</Link>.</p>
      <Byline />

      <div className="welcome__foot">
        <p className="welcome__tally" aria-live="polite">
          {picked.size === 0 ? 'Nothing ticked yet' : `${picked.size} ticked · ${plural(ready, 'drink')} ready to pour`}
        </p>
        <button type="button" className="btn btn--primary btn--wide" onClick={() => finish([...picked])}>Show what I can make</button>
        <button type="button" className="textbtn" onClick={() => finish([])}>Skip for now</button>
      </div>
    </Screen>
  );
}
