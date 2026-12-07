import { Link, useParams } from 'react-router-dom';
import { LIBRARY } from '../data/library.ts';
import { collection, COLLECTIONS } from '../domain/collections.ts';
import { search } from '../domain/search.ts';
import { useShelf } from '../store/app.ts';
import { DrinkRow } from '../ui/DrinkRow.tsx';
import { FilterBar, useFilters, type FilterKey } from '../ui/Filters.tsx';
import { Icon } from '../ui/Icon.tsx';
import { BackBar, Empty, Screen } from '../ui/Screen.tsx';
import { plural } from '../ui/words.ts';
import { NotFound } from './NotFound.tsx';

const COUNT_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

const KEYS: FilterKey[] = ['flavor', 'method', 'difficulty', 'family', 'strength', 'glass', 'era'];

export function Explore() {
  const shelf = useShelf();
  const filters = useFilters();
  const { query, set, params } = filters;
  const text = query.text ?? '';
  const browsing = !text.trim() && filters.active.length === 0 && !params.has('all');
  const results = browsing ? [] : search(LIBRARY, query);
  const ready = results.filter((c) => shelf.match(c).bucket === 'ready').length;

  return (
    <Screen name="explore" title="Explore">
      <header className="pagehead">
        <h1>Explore</h1>
        <p className="pagehead__sub">{LIBRARY.length} cocktails, whatever is on your shelf.</p>
      </header>

      <label className="searchbox">
        <Icon name="search" size={20} />
        <input type="search" aria-label="Search the library" value={text} onChange={(e) => set('q', e.target.value || undefined)} placeholder="Name, ingredient, style, glass…" autoComplete="off" enterKeyHint="search" />
      </label>

      <FilterBar pool={LIBRARY} filters={filters} keys={KEYS} />

      {browsing ? (
        <>
          <section data-collections="">
            <div className="sec"><h2>Collections</h2><span>{COUNT_WORDS[COLLECTIONS.length] ?? COLLECTIONS.length} ways in</span></div>
            <ul className="toc">
              {COLLECTIONS.map((col) => {
                const n = LIBRARY.filter(col.has).length;
                return (
                  <li key={col.id}>
                    <Link to={`/explore/collection/${col.id}`}>
                      <span className="toc__name">{col.name}<small>{col.blurb}</small></span>
                      <span className="toc__n">{n}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
          <p className="actions"><button type="button" className="btn btn--quiet btn--wide" onClick={() => set('all', '1')}>Browse all {LIBRARY.length}, A to Z</button></p>
        </>
      ) : (
        <section data-results="">
          <p className="tally">
            {plural(results.length, 'drink')}{results.length > 0 && shelf.owned.length > 0 && `, ${ready} ready to pour`}
            {params.has('all') && <> · <button type="button" className="textbtn" onClick={() => set('all', undefined)}>Back to collections</button></>}
          </p>
          {results.length === 0 ? (
            <Empty title={text.trim() ? `Nothing matches “${text.trim()}”` : 'Nothing matches those filters'}>
              <p className="lead">Try a different spelling, an ingredient instead of a name, or fewer filters.</p>
              <p className="actions"><button type="button" className="btn btn--quiet" onClick={() => { filters.clear(); set('q', undefined); }}>Start again</button></p>
            </Empty>
          ) : (
            <ul className="rows rows--two">{results.map((c) => <DrinkRow key={c.id} c={c} match={shelf.match(c)} variant="library" />)}</ul>
          )}
        </section>
      )}
    </Screen>
  );
}

export function Collection() {
  const col = collection(useParams().id ?? '');
  const shelf = useShelf();
  if (!col) return <NotFound what="That collection" />;
  const drinks = LIBRARY.filter(col.has).sort((a, b) => a.name.localeCompare(b.name));
  const ready = drinks.filter((c) => shelf.match(c).bucket === 'ready').length;
  return (
    <Screen name="collection" title={col.name}>
      <BackBar to="/explore" label="Explore" />
      <header className="pagehead">
        <h1>{col.name}</h1>
        <p className="pagehead__sub">{col.blurb}</p>
      </header>
      {col.about && <p className="collection__about">{col.about}</p>}
      <p className="tally">{plural(drinks.length, 'drink')}{shelf.owned.length > 0 && `, ${ready} ready to pour`}</p>
      {col.sections ? col.sections.map((sec) => {
        const group = drinks.filter(sec.has);
        return group.length === 0 ? null : (
          <section key={sec.title} data-section="">
            <div className="sec"><h2>{sec.title}</h2><span>{plural(group.length, 'drink')}</span></div>
            <ul className="rows rows--two">{group.map((c) => <DrinkRow key={c.id} c={c} match={shelf.match(c)} variant="library" />)}</ul>
          </section>
        );
      }) : (
        <ul className="rows rows--two">{drinks.map((c) => <DrinkRow key={c.id} c={c} match={shelf.match(c)} variant="library" />)}</ul>
      )}
    </Screen>
  );
}
