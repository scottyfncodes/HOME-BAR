import { Link, useNavigate, useParams } from 'react-router-dom';
import { LIBRARY } from '../data/library.ts';
import { ancestorsOf, CATEGORIES, hasIngredient, ingredient, isStockable, kindsOf } from '../domain/ingredients.ts';
import { SUBSTITUTIONS, substitutionsFor } from '../domain/substitutions.ts';
import { usesOf } from '../domain/unlocks.ts';
import { dispatch, useAppState, useShelf } from '../store/app.ts';
import { actions } from '../store/store.ts';
import { DrinkRow } from '../ui/DrinkRow.tsx';
import { Icon } from '../ui/Icon.tsx';
import { announce, BackBar, Screen } from '../ui/Screen.tsx';
import { listOf, lower, nameOf, plural } from '../ui/words.ts';
import { NotFound } from './NotFound.tsx';

export function Ingredient() {
  const id = useParams().id ?? '';
  const state = useAppState();
  const shelf = useShelf();
  const navigate = useNavigate();
  const custom = state.custom.find((c) => c.id === id);

  if (custom) {
    const owned = state.bar.includes(custom.id);
    const uses = custom.countsAs ? usesOf(custom.countsAs, LIBRARY) : [];
    return (
      <Screen name="ingredient" title={custom.name}>
        <BackBar to="/bar" label="My Bar" />
        <header className="pagehead">
          <h1>{custom.name}</h1>
          <p className="pagehead__sub">Your own ingredient · {CATEGORIES.find((c) => c.id === custom.category)?.name}</p>
        </header>
        <p className="lead">{custom.countsAs ? <>Recipes treat it as <Link to={`/bar/ingredient/${custom.countsAs}`}>{lower(custom.countsAs)}</Link>.</> : 'It is kept on your shelf, but no recipe in the library asks for it.'}</p>
        <p className="actions">
          <button type="button" className="btn btn--quiet" aria-pressed={owned} onClick={() => dispatch(actions.toggleBar(custom.id))}><Icon name={owned ? 'check' : 'plus'} size={20} />{owned ? 'On my shelf' : 'Put on my shelf'}</button>
          <button type="button" className="btn btn--quiet" onClick={() => { dispatch(actions.removeCustom(custom.id)); announce(`${custom.name} deleted.`); navigate('/bar', { replace: true }); }}><Icon name="trash" size={20} />Delete</button>
        </p>
        {uses.length > 0 && (
          <section>
            <div className="sec"><h2>Used in</h2><span>{plural(uses.length, 'drink')}</span></div>
            <ul className="rows rows--two">{uses.map((c) => <DrinkRow key={c.id} c={c} match={shelf.match(c)} variant="library" />)}</ul>
          </section>
        )}
      </Screen>
    );
  }

  if (!hasIngredient(id)) return <NotFound what="That ingredient" />;
  const def = ingredient(id);
  const stockable = isStockable(def);
  const owned = state.bar.includes(id);
  const listed = state.shopping.includes(id);
  const have = shelf.matcher.have(id);
  const uses = usesOf(id, LIBRARY);
  const parents = ancestorsOf(id);
  const kinds = kindsOf(id);
  const standIns = substitutionsFor(id);
  const standsInFor = SUBSTITUTIONS.filter((r) => r.use.length === 1 && r.use[0] === id);

  return (
    <Screen name="ingredient" title={def.name}>
      <BackBar to="/bar" label="My Bar" />
      <header className="pagehead">
        <h1>{def.name}</h1>
        <p className="pagehead__sub">{CATEGORIES.find((c) => c.id === def.category)?.name}{def.hint && ` · ${def.hint}`}</p>
      </header>

      <div className="prose">
        {def.aliases && def.aliases.length > 0 && <p>Also called {listOf(def.aliases)}.</p>}
        {parents.length > 0 && <p>A kind of <Link to={`/bar/ingredient/${parents[0]}`}>{lower(parents[0]!)}</Link>: any recipe that asks for {lower(parents[0]!)} accepts it.</p>}
        {def.family && <p>A family, not a bottle. Any of these counts: {listOf(kinds.map(lower))}.{def.usual && <> When a recipe just says {lower(id)}, {lower(def.usual)} is the usual choice.</>}</p>}
        {def.from && <p>Made on the spot from {listOf(def.from.all.map(lower))}: {def.from.how}</p>}
        {def.always && <p>Assumed to be in every kitchen, so it is never asked for.</p>}
        {!stockable && !def.always && have && <p className="have"><Icon name="check" size={18} />{have.how === 'kind' ? `You have ${lower(have.using)}.` : have.how === 'made' ? `You can make it from your ${listOf(have.using.map(lower))}.` : 'You have it.'}</p>}
      </div>

      {stockable && (
        <p className="actions">
          <button type="button" className={`btn ${owned ? 'btn--quiet' : 'btn--primary'}`} aria-pressed={owned} onClick={() => { dispatch(actions.toggleBar(id)); announce(owned ? `${def.name} taken off your shelf.` : `${def.name} is on your shelf.`); }}>
            <Icon name={owned ? 'check' : 'plus'} size={20} />{owned ? 'On my shelf' : 'Put on my shelf'}
          </button>
          {!owned && <button type="button" className="btn btn--quiet" aria-pressed={listed} onClick={() => dispatch(actions.toggleShopping(id))}><Icon name={listed ? 'check' : 'list'} size={20} />{listed ? 'On your list' : 'Add to shopping list'}</button>}
        </p>
      )}

      {(standIns.length > 0 || standsInFor.length > 0) && (
        <section>
          <div className="sec"><h2>Stand-ins</h2></div>
          <ul className="standins">
            {standIns.map((r) => <li key={`a${r.use.join('+')}`}><b>In its place:</b><span>{listOf(r.use.map(nameOf))}. {r.note}</span></li>)}
            {standsInFor.map((r) => <li key={`b${r.want}`}><b>Can stand in for {lower(r.want)}.</b><span>{r.note}</span></li>)}
          </ul>
        </section>
      )}

      <section>
        <div className="sec"><h2>Used in</h2><span>{plural(uses.length, 'drink')}</span></div>
        {uses.length === 0
          ? <p className="note">No recipe in the library asks for it yet. It may still be a garnish.</p>
          : <ul className="rows rows--two">{uses.map((c) => <DrinkRow key={c.id} c={c} match={shelf.match(c)} variant="library" />)}</ul>}
      </section>
    </Screen>
  );
}
