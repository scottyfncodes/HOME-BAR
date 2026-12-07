import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, INGREDIENTS, STOCKABLE, type CategoryId, type IngredientDef } from '../domain/ingredients.ts';
import { ingredientsLine } from '../domain/myRecipes.ts';
import { normalize } from '../domain/search.ts';
import { dispatch, store, useAppState, useShelf } from '../store/app.ts';
import type { CustomIngredient } from '../store/state.ts';
import { actions } from '../store/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { announce, Screen } from '../ui/Screen.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { myRecipePath } from './MyRecipe.tsx';
import { nameOf, plural } from '../ui/words.ts';

const STAPLES = INGREDIENTS.filter((d) => d.staple).map((d) => d.id);

interface Item { id: string; name: string; hint?: string; category: CategoryId; custom?: true; words: string }

const TAXONOMY: Item[] = STOCKABLE.map((d: IngredientDef) => ({ id: d.id, name: d.name, hint: d.hint, category: d.category, words: normalize([d.name, ...(d.aliases ?? [])].join(' ')) }));

export function Bar() {
  const state = useAppState();
  const shelf = useShelf();
  const [text, setText] = useState('');
  const [open, setOpen] = useState<ReadonlySet<CategoryId>>(new Set());
  const [adding, setAdding] = useState<string | null>(null);

  const items = useMemo<Item[]>(() => [
    ...TAXONOMY,
    ...state.custom.map((c): Item => ({ id: c.id, name: c.name, category: c.category as CategoryId, custom: true, hint: c.countsAs ? `Yours · counts as ${nameOf(c.countsAs).toLowerCase()}` : 'Yours', words: normalize(c.name) })),
  ], [state.custom]);
  const owned = new Set(state.bar);
  const query = normalize(text);
  const tokens = query.split(' ').filter(Boolean);
  const results = tokens.length === 0 ? [] : items
    .filter((it) => tokens.every((t) => it.words.split(' ').some((w) => w.startsWith(t))))
    .sort((a, b) => Number(normalize(b.name).startsWith(query)) - Number(normalize(a.name).startsWith(query)) || a.name.localeCompare(b.name));
  const exact = results.some((r) => normalize(r.name) === query);
  const staplesOn = STAPLES.every((id) => owned.has(id));

  const toggle = (it: Item) => {
    dispatch(actions.toggleBar(it.id));
    announce(owned.has(it.id) ? `${it.name} taken off your shelf.` : `${it.name} is on your shelf.`);
  };
  const row = (it: Item) => (
    <li key={it.id} className="check">
      <label>
        <input type="checkbox" checked={owned.has(it.id)} onChange={() => toggle(it)} />
        <span className="check__name">{it.name}{it.hint && <small>{it.hint}</small>}</span>
      </label>
      <Link className="check__more" to={`/bar/ingredient/${it.id}`} aria-label={`About ${it.name}`}><Icon name="forward" size={20} /></Link>
    </li>
  );

  return (
    <Screen name="bar" title="My Bar">
      <header className="pagehead">
        <h1>My Bar</h1>
        <p className="pagehead__sub">{state.bar.length === 0 ? 'Nothing on the shelf yet. Tick what you have.' : `${state.bar.length} on the shelf · ${plural(shelf.ready.length, 'drink')} ready to pour`}</p>
      </header>

      {!store.persisted() && <p className="note note--warn">This browser is not letting Home Bar save. Your shelf will be forgotten when you close the tab; private browsing is the usual cause.</p>}

      <label className="searchbox">
        <Icon name="search" size={20} />
        <input type="search" aria-label="Search ingredients" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search ingredients to add" autoComplete="off" enterKeyHint="search" />
      </label>

      {tokens.length > 0 ? (
        <section aria-label="Search results">
          <ul className="checks">{results.slice(0, 30).map(row)}</ul>
          {results.length === 0 && <p className="note">Nothing in the taxonomy matches “{text.trim()}”.</p>}
          {!exact && <button type="button" className="btn btn--quiet btn--wide" onClick={() => setAdding(text.trim())}><Icon name="plus" size={20} />Add “{text.trim()}” as your own ingredient</button>}
        </section>
      ) : (
        <>
          <nav className="barlinks" aria-label="More for your bar">
            <Link to="/bar/expand"><span><b>Expand your bar</b><small>Which bottle opens the most new drinks</small></span><Icon name="forward" size={20} /></Link>
            <Link to="/bar/shopping"><span><b>Shopping list</b><small>{state.shopping.length === 0 ? 'Nothing on it yet' : plural(state.shopping.length, 'item')}</small></span><Icon name="forward" size={20} /></Link>
          </nav>

          <MyRecipes />

          <div data-shelf="">
            {CATEGORIES.map((cat) => {
              const inCat = items.filter((it) => it.category === cat.id);
              const mine = inCat.filter((it) => owned.has(it.id));
              const rest = inCat.filter((it) => !owned.has(it.id));
              const expanded = open.has(cat.id);
              return (
                <section key={cat.id} className="shelf">
                  <div className="sec"><h2>{cat.name}</h2><span>{mine.length} of {inCat.length}</span></div>
                  <ul className="checks">{mine.map(row)}{expanded && rest.map(row)}</ul>
                  {rest.length > 0 && (
                    <button type="button" className="shelf__more" aria-expanded={expanded} onClick={() => setOpen((prev) => {
                      const next = new Set(prev);
                      if (expanded) next.delete(cat.id);
                      else next.add(cat.id);
                      return next;
                    })}>
                      <Icon name={expanded ? 'minus' : 'plus'} size={20} />{expanded ? 'Show only what I have' : `Add ${cat.name.toLowerCase()} (${rest.length} more)`}
                    </button>
                  )}
                </section>
              );
            })}
          </div>

          <section className="slip">
            <h2>Kitchen staples</h2>
            <p>Sugar, honey, salt, pepper, eggs, milk, coffee, tea and vanilla: the things most kitchens already have.</p>
            {staplesOn
              ? <p className="have"><Icon name="check" size={18} />All on your shelf</p>
              : <button type="button" className="btn btn--quiet" onClick={() => { dispatch(actions.addToBar(STAPLES)); announce('Kitchen staples are on your shelf.'); }}>I have all of these</button>}
          </section>

          <p className="actions"><button type="button" className="btn btn--quiet" onClick={() => setAdding('')}><Icon name="plus" size={20} />Add your own ingredient</button></p>
        </>
      )}

      <CustomSheet key={adding ?? 'closed'} name={adding} onClose={() => setAdding(null)} onSaved={() => { setAdding(null); setText(''); }} taken={items} />
    </Screen>
  );
}

/** The person's own recipes: newest change first, each one a ruled line like the rest of My Bar. */
function MyRecipes() {
  const recipes = [...useAppState().recipes].sort((a, b) => b.updated.localeCompare(a.updated));
  return (
    <section className="myrecipes" aria-labelledby="my-recipes" data-my-recipes="">
      <div className="sec"><h2 id="my-recipes">My Recipes</h2>{recipes.length > 0 && <span>{plural(recipes.length, 'recipe')}</span>}</div>
      {recipes.length === 0 ? (
        <p className="myrecipes__empty" data-empty="">Write down drinks of your own, or open any recipe in the library and save your variation of it. They stay on this device.</p>
      ) : (
        <ul className="barlinks myrecipes__list">
          {recipes.map((r) => (
            <li key={r.id}>
              <Link to={myRecipePath(r.id)}>
                <span>
                  <b>{r.name}</b>
                  <small>{r.basedOn ? <>Variation of {r.basedOn.name} · </> : null}{ingredientsLine(r)}</small>
                </span>
                <Icon name="forward" size={20} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="actions"><Link className="btn btn--quiet" to="/bar/recipes/new" data-action="create-recipe"><Icon name="plus" size={20} />Create a recipe</Link></p>
    </section>
  );
}

function CustomSheet({ name, onClose, onSaved, taken }: { name: string | null; onClose: () => void; onSaved: () => void; taken: Item[] }) {
  const [value, setValue] = useState(name ?? '');
  const [category, setCategory] = useState<CategoryId>('other');
  const [countsAs, setCountsAs] = useState('');
  const trimmed = value.trim().replace(/\s+/g, ' ');
  const slug = normalize(trimmed).replace(/ /g, '-');
  const clash = taken.find((it) => normalize(it.name) === normalize(trimmed));
  const error = trimmed.length === 0 ? null : slug.length === 0 ? 'Use letters or numbers in the name.' : clash ? `${clash.name} is already in the list.` : null;
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed || error) return;
    const item: CustomIngredient = { id: `custom-${slug}`, name: trimmed.slice(0, 60), category, ...(countsAs ? { countsAs } : {}) };
    dispatch(actions.addCustom(item));
    announce(`${item.name} is on your shelf.`);
    onSaved();
  };
  return (
    <Sheet open={name !== null} onClose={onClose} title="Your own ingredient">
      <form className="form" onSubmit={save} noValidate>
        <label className="field">
          <span>Name</span>
          <input type="text" value={value} onChange={(e) => setValue(e.target.value)} maxLength={60} required aria-invalid={error ? true : undefined} aria-describedby="custom-error" autoComplete="off" />
          <span id="custom-error" className="field__error" role="alert">{error}</span>
        </label>
        <label className="field">
          <span>Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Counts as <small>(optional)</small></span>
          <select value={countsAs} onChange={(e) => setCountsAs(e.target.value)}>
            <option value="">Nothing in the library</option>
            {[...STOCKABLE].sort((a, b) => a.name.localeCompare(b.name)).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <small className="field__help">Choose one if recipes should treat this bottle as that ingredient: a house orgeat counts as orgeat. Otherwise it is kept on your shelf but matches no recipe.</small>
        </label>
        <p className="actions"><button type="submit" className="btn btn--primary" disabled={!trimmed || Boolean(error)}>Add to my shelf</button></p>
      </form>
    </Sheet>
  );
}
