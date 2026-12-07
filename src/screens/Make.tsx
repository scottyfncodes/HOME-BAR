import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LIBRARY } from '../data/library.ts';
import { collection } from '../domain/collections.ts';
import type { Cocktail } from '../domain/schema.ts';
import { useAppState, useShelf, type Shelf } from '../store/app.ts';
import { DrinkRow } from '../ui/DrinkRow.tsx';
import { applyQuery, FilterBar, useFilters } from '../ui/Filters.tsx';
import { Empty, Screen } from '../ui/Screen.tsx';
import { nameOf, plural } from '../ui/words.ts';

/** Set by Welcome: the next count rolls up from zero. */
export const firstCount = { pending: false };
/** The count last shown, so a changed shelf rolls from the old number to the new one. */
let lastShown: number | null = null;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The oxblood number and its headline: rolls once to a new value, then holds still. */
function Count({ value }: { value: number }) {
  const [start] = useState(() => (firstCount.pending ? 0 : lastShown ?? value));
  const [shown, setShown] = useState(start);
  const rolling = start !== value && !reducedMotion();
  useEffect(() => {
    firstCount.pending = false;
    lastShown = value;
    if (!rolling) { setShown(value); return; }
    const began = performance.now();
    const duration = 420 + Math.min(380, Math.abs(value - start) * 24);
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - began) / duration);
      setShown(Math.round(start + (value - start) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, start, rolling]);
  // The noun follows the number on screen, so the line never reads "1 drinks" mid-roll.
  return (
    <>
      <span className="lede__num" data-count={value} data-settled={shown === value ? 'true' : 'false'} aria-hidden="true">{shown}</span>
      <h1><span className="vh">{value} </span>{shown === 1 ? 'drink' : 'drinks'} <em>ready</em> to pour</h1>
    </>
  );
}

const ALMOST_SHOWN = 8;

export function Make() {
  const state = useAppState();
  const shelf = useShelf();
  const filters = useFilters();
  const [allAlmost, setAllAlmost] = useState(false);

  if (state.bar.length === 0) return <EmptyShelf shelf={shelf} />;

  const pool = [...shelf.ready, ...shelf.twist, ...shelf.almost];
  const filtered = filters.active.length > 0;
  const ready = applyQuery(shelf.ready, filters.query);
  const twist = applyQuery(shelf.twist, filters.query);
  const almost = applyQuery(shelf.almost, filters.query);
  const n = shelf.ready.length;
  const rows = (list: Cocktail[]) => list.map((c) => <DrinkRow key={c.id} c={c} match={shelf.match(c)} variant="make" />);

  return (
    <Screen name="make" title="Make">
      <section className="lede">
        <Count value={n} />
        <p>{n > 0 ? 'Made entirely from what is on your shelf tonight.' : 'Nothing is complete yet, but you are close. See what is one bottle away below.'}</p>
      </section>

      <FilterBar pool={pool} filters={filters} keys={['flavor', 'method', 'difficulty', 'family', 'strength']} />

      <div className="make__cols">
        <div className="make__main">
          {filtered && <p className="tally">{plural(ready.length, 'drink')} of {n} ready to pour match.</p>}
          {ready.length > 0 && <ul className="rows rows--two" aria-label="Ready to pour">{rows(ready)}</ul>}
          {n > 0 && ready.length === 0 && <p className="note">Nothing ready to pour matches these filters. <button type="button" className="textbtn" onClick={filters.clear}>Clear filters</button></p>}
        </div>

        <div className="make__side">
          {twist.length > 0 && (
            <section>
              <div className="sec"><h2>With a twist</h2><span>a fair swap</span></div>
              <ul className="rows">{rows(twist)}</ul>
            </section>
          )}
          {almost.length > 0 && (
            <section>
              <div className="sec"><h2>Almost there</h2><span>one or two short</span></div>
              <ul className="rows">{rows(allAlmost ? almost : almost.slice(0, ALMOST_SHOWN))}</ul>
              {almost.length > ALMOST_SHOWN && !allAlmost && <button type="button" className="btn btn--quiet btn--wide" onClick={() => setAllAlmost(true)}>Show all {almost.length}</button>}
            </section>
          )}
          <ExpandSlip shelf={shelf} />
        </div>
      </div>
    </Screen>
  );
}

/** The best next bottles, as a slip tucked into the page. Every number is computed from the shelf. */
function ExpandSlip({ shelf }: { shelf: Shelf }) {
  const top = shelf.suggestions().filter((u) => u.unlocks.length > 0).slice(0, 3);
  if (top.length === 0) return null;
  return (
    <section className="slip">
      <h2>Expand your bar</h2>
      <p>One bottle, the most new drinks.</p>
      <ol>
        {top.map((u) => (
          <li key={u.ingredient}><Link to="/bar/expand" state={{ open: u.ingredient }}><span>{nameOf(u.ingredient)}</span><b>+{plural(u.unlocks.length, 'drink')}</b></Link></li>
        ))}
      </ol>
      <Link className="slip__all" to="/bar/expand">See every suggestion</Link>
    </section>
  );
}

function EmptyShelf({ shelf }: { shelf: Shelf }) {
  // The drinks that ask for the least: a place to start before anything is ticked.
  const classics = collection('classics')!;
  const simplest = LIBRARY.filter((c) => classics.has(c)).sort((a, b) => a.lines.filter((l) => !l.optional).length - b.lines.filter((l) => !l.optional).length || a.name.localeCompare(b.name)).slice(0, 3);
  return (
    <Screen name="make" title="Make">
      <Empty lead title="Nothing on the shelf yet">
        <p className="lead">Tell Home Bar which bottles you have and this page becomes the list of cocktails you can pour tonight.</p>
        <p className="actions">
          <Link className="btn btn--primary" to="/bar">Stock my bar</Link>
          <Link className="btn btn--quiet" to="/explore">Browse the library</Link>
        </p>
      </Empty>
      <section>
        <div className="sec"><h2>Easy places to start</h2><span>few bottles needed</span></div>
        <ul className="rows">{simplest.map((c) => <DrinkRow key={c.id} c={c} match={shelf.match(c)} variant="library" />)}</ul>
      </section>
    </Screen>
  );
}
