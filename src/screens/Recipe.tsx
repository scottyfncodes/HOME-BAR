import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { cocktail, LIBRARY } from '../data/library.ts';
import { batchPlan, servesOf, servingScale, withAdjustments } from '../domain/batching.ts';
import { collectionsOf } from '../domain/collections.ts';
import type { LineMatch } from '../domain/matching.ts';
import { relatedTo } from '../domain/related.ts';
import type { Cocktail, Line } from '../domain/schema.ts';
import { FAMILY_NAMES, GLASS_NAMES } from '../domain/search.ts';
import { substitutionsFor } from '../domain/substitutions.ts';
import { formatMeasure, formatVolume, type UnitSystem } from '../domain/units.ts';
import { dispatch, useAppState, useShelf } from '../store/app.ts';
import { actions } from '../store/store.ts';
import { DrinkRow } from '../ui/DrinkRow.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Measure } from '../ui/Measure.tsx';
import { Plate } from '../ui/Plate.tsx';
import { announce, BackBar, Screen } from '../ui/Screen.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { toBuy } from '../ui/shopping.ts';
import { dayOf, DIFFICULTY_NAMES, ERA_NAMES, flavorName, ICE_NAMES, listOf, lower, METHOD_LONG, nameOf, plural, STRENGTH_NAMES } from '../ui/words.ts';
import { NotFound } from './NotFound.tsx';

/** The site a history note cites, by name. */
function sourceSite(url: string): string {
  const host = new URL(url).hostname;
  return host.endsWith('archive.org') ? 'Internet Archive' : host.endsWith('wikipedia.org') ? 'Wikipedia' : host.replace(/^www\./, '');
}

const IBA_LISTS = { unforgettables: 'The Unforgettables', contemporary: 'Contemporary Classics', 'new-era': 'New Era Drinks' } as const;

export function Recipe() {
  const c = cocktail(useParams().id);
  return c ? <RecipePage key={c.id} c={c} /> : <NotFound what="That recipe" />;
}

function RecipePage({ c }: { c: Cocktail }) {
  const state = useAppState();
  const shelf = useShelf();
  const [servings, setServings] = useState(servesOf(c));
  const [adjusting, setAdjusting] = useState(false);
  const [pressed, setPressed] = useState(false);

  const match = shelf.match(c);
  const stocked = state.bar.length > 0;
  const mine = state.adjustments[c.id];
  const lines = withAdjustments(c, mine);
  const units = state.units;
  const favorite = state.favorites.includes(c.id);
  const wanted = state.wantToTry.includes(c.id);
  const made = state.made.filter((m) => m.id === c.id);
  const lastMade = made[0];
  const note = state.notes[c.id];
  const plan = batchPlan({ ...c, lines }, servings);
  const related = relatedTo(c, LIBRARY);
  const inCollections = collectionsOf(c);
  const variations = state.recipes.filter((r) => r.basedOn?.id === c.id);
  const missingToBuy = [...new Set(match.missing.flatMap(toBuy))];
  const allListed = missingToBuy.length > 0 && missingToBuy.every((id) => state.shopping.includes(id));

  const stamp = useRef<HTMLSpanElement>(null);
  // The stamp lands on the plate at the top of the page; bring it into view so the press is seen.
  useEffect(() => {
    if (pressed) stamp.current?.parentElement?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [pressed]);
  const logMade = () => {
    dispatch(actions.logMade(c.id, new Date().toISOString()));
    setPressed(true);
    announce(`${c.name} added to your log.`);
  };
  const addMissing = () => {
    dispatch((s) => ({ ...s, shopping: [...new Set([...s.shopping, ...missingToBuy])] }));
    announce(`${listOf(missingToBuy.map(nameOf))} added to your shopping list.`);
  };

  return (
    <Screen name="recipe" title={c.name}>
      <BackBar to="/" label="Back">
        <button type="button" className={`toggle${favorite ? ' toggle--on' : ''}`} aria-pressed={favorite} onClick={() => dispatch(actions.toggleFavorite(c.id))}>
          <Icon name="favorites" size={20} filled={favorite} />Favorite
        </button>
        <button type="button" className={`toggle${wanted ? ' toggle--on' : ''}`} aria-pressed={wanted} onClick={() => dispatch(actions.toggleWantToTry(c.id))}>
          <Icon name={wanted ? 'check' : 'clock'} size={20} />Want to try
        </button>
      </BackBar>

      <div className="recipe">
        <header className="recipe__head">
          <div className="recipe__plate">
            <Plate c={c} />
            {lastMade && <span ref={stamp} className={`stamp${pressed ? ' stamp--press' : ''}`} data-stamp="">Made<b>{dayOf(lastMade.at, false)}</b></span>}
          </div>
          <div>
            <h1>{c.name}</h1>
            {c.aka && c.aka.length > 0 && <p className="recipe__aka">Also called {listOf(c.aka)}</p>}
            {c.via === 'original' && <p className="recipe__mark" data-original="">Home Bar Original</p>}
            <p className="lead">{c.description}</p>
            <p className="recipe__facts">
              {[METHOD_LONG[c.method], GLASS_NAMES[c.glass], `${c.minutes} min`, DIFFICULTY_NAMES[c.difficulty]].join(' · ')}
            </p>
          </div>
        </header>

        <div className="recipe__body">
          <div className="recipe__main">
          {stocked && (
            <p className={`verdict verdict--${match.bucket}`}>
              {match.bucket === 'ready' && <><b>Ready to pour.</b> Everything it needs is on your shelf.</>}
              {match.bucket === 'twist' && <><b>With a twist.</b> You can make it by using {listOf(match.swaps.map((s) => `${listOf(s.using.map(lower))} for the ${lower(s.want)}`))}. It will not be the exact recipe.</>}
              {(match.bucket === 'almost' || match.bucket === 'out-of-reach') && (
                <>
                  <b>{match.bucket === 'almost' ? 'Almost there.' : 'Not yet.'}</b> You need {listOf([...new Set(match.missing)].map(lower))}.{' '}
                  {missingToBuy.length > 0 && (allListed
                    ? <Link to="/bar/shopping">On your shopping list</Link>
                    : <button type="button" className="textbtn" onClick={addMissing}>Add to shopping list</button>)}
                </>
              )}
            </p>
          )}

          <section aria-labelledby="ingredients">
            <div className="sec sec--tools">
              <h2 id="ingredients">Ingredients</h2>
              <div className="tools">
                <div className="stepper" role="group" aria-label="Servings">
                  <button type="button" onClick={() => setServings((n) => Math.max(1, n - 1))} disabled={servings === 1} aria-label="Fewer servings"><Icon name="minus" size={20} /></button>
                  <output aria-live="polite">{plural(servings, 'serving')}</output>
                  <button type="button" onClick={() => setServings((n) => Math.min(24, n + 1))} disabled={servings === 24} aria-label="More servings"><Icon name="plus" size={20} /></button>
                </div>
                <div className="seg" role="group" aria-label="Units">
                  {(['oz', 'ml'] as const).map((u) => <button type="button" key={u} aria-pressed={units === u} onClick={() => dispatch(actions.setUnits(u))}>{u}</button>)}
                </div>
              </div>
            </div>
            <ul className="measures" data-measures="">
              {lines.map((line, i) => <IngredientLine key={i} line={line} match={match.lines[i]!} units={units} scale={servingScale(c, servings)} stocked={stocked} adjusted={mine?.[i] !== undefined} />)}
            </ul>
            <p className="measures__foot">
              {mine ? <>These are your measures. <button type="button" className="textbtn" onClick={() => dispatch(actions.clearAdjustments(c.id))}>Back to the recipe</button> · </> : null}
              <button type="button" className="textbtn" onClick={() => setAdjusting(true)}>{mine ? 'Adjust again' : 'Adjust to your taste'}</button>
              <Link className="textbtn" to={`/bar/recipes/new?from=${c.id}`} data-action="variation">Save as my variation</Link>
            </p>
            {plan && (
              <div className="batch">
                <h3>Making {servings} at once</h3>
                {plan.ahead.length > 0 && <p><b>Mix ahead:</b> {listOf([...new Set(plan.ahead)].map(lower))}{plan.waterMl > 0 && `, plus ${formatVolume(plan.waterMl, units)} of cold water`}.</p>}
                {plan.pourMl > 0 && plan.ahead.length > 0 && <p><b>Pour per glass:</b> about {formatVolume(plan.pourMl, units)} of the batch.</p>}
                {plan.perGlass.length > 0 && <p><b>Add to each glass:</b> {listOf([...new Set(plan.perGlass)].map(lower))}.</p>}
                <ul>{plan.notes.map((n) => <li key={n}>{n}</li>)}</ul>
              </div>
            )}
          </section>

          <section aria-labelledby="method">
            <div className="sec"><h2 id="method">Method</h2><span>{c.minutes} min</span></div>
            <ol className="steps">{c.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
            <p className="actions">
              <Link className="btn btn--primary" to={`/drinks/${c.id}/make${servings !== servesOf(c) ? `?servings=${servings}` : ''}`}>Start Bartender Mode</Link>
              {lastMade && dayOf(lastMade.at) === dayOf(new Date().toISOString())
                ? <span className="made-today"><Icon name="check" size={20} />Made today <button type="button" className="textbtn" onClick={() => { dispatch(actions.removeMade(c.id, lastMade.at)); setPressed(false); }}>Undo</button></span>
                : <button type="button" className="btn btn--quiet" data-action="made" onClick={logMade}>I made this</button>}
            </p>
          </section>

          <StandIns c={c} />
          </div>

          <div className="recipe__side">
          <section aria-labelledby="service">
            <div className="sec"><h2 id="service">Service</h2></div>
            <dl className="facts">
              <div><dt>Glass</dt><dd>{GLASS_NAMES[c.glass]}</dd></div>
              <div><dt>Ice</dt><dd>{ICE_NAMES[c.ice]}</dd></div>
              <div><dt>Garnish</dt><dd>{c.garnish.length === 0 ? 'None' : c.garnish.map((g, i) => (
                <span key={i} className="garnish">{g.text}{stocked && match.garnish[i] === 'missing' && <small> (not on your shelf)</small>}</span>
              ))}</dd></div>
              <div><dt>Flavor</dt><dd>{c.flavors.map(flavorName).join(', ')}</dd></div>
              <div><dt>Style</dt><dd><Link to={`/explore?family=${c.family}`}>{FAMILY_NAMES[c.family]}</Link> · {ERA_NAMES[c.era]}</dd></div>
              {inCollections.length > 0 && (
                <div><dt>Collections</dt><dd>{inCollections.map((col, i) => <span key={col.id}>{i > 0 && ' · '}<Link to={`/explore/collection/${col.id}`}>{col.name}</Link></span>)}</dd></div>
              )}
              <div><dt>Strength</dt><dd>{STRENGTH_NAMES[c.strength]}{c.abv > 0 && (c.abv < 1.5 ? ': a trace, from the bitters' : `, about ${Math.round(c.abv)}% ABV as served`)}</dd></div>
            </dl>
          </section>

          {c.history && (
            <section aria-labelledby="history">
              <div className="sec"><h2 id="history">History</h2></div>
              <p className="history">{c.history.text}</p>
              <p className="source">Source: <a href={c.history.source} rel="noopener" target="_blank">{sourceSite(c.history.source)}</a></p>
            </section>
          )}

          <section aria-labelledby="yours">
            <div className="sec"><h2 id="yours">Your notes</h2>{made.length > 0 && <span>made {made.length === 1 ? 'once' : `${made.length} times`}</span>}</div>
            <div className="rating" role="group" aria-label="Your rating">
              {[1, 2, 3, 4, 5].map((n) => {
                const on = (note?.rating ?? 0) >= n;
                return (
                  <button type="button" key={n} aria-pressed={note?.rating === n} aria-label={`${n} out of 5`} className={on ? 'is-on' : ''} onClick={() => dispatch(actions.setRating(c.id, note?.rating === n ? undefined : n))}>
                    <Icon name="star" size={26} filled={on} />
                  </button>
                );
              })}
            </div>
            <label className="field">
              <span>Tasting notes</span>
              <textarea rows={3} maxLength={2000} value={note?.text ?? ''} placeholder="What you thought, what you would change" onChange={(e) => dispatch(actions.setNote(c.id, e.target.value))} />
            </label>
            {variations.length > 0 && (
              <p className="variations" data-variations="">Your {variations.length === 1 ? 'variation' : 'variations'}: {variations.map((v, i) => <span key={v.id}>{i > 0 && ', '}<Link to={`/bar/recipes/${v.id}`}>{v.name}</Link></span>)}</p>
            )}
            {made.length > 0 && (
              <ul className="log">
                {made.map((m) => (
                  <li key={m.at}><span>Made {dayOf(m.at)}</span><button type="button" className="iconbtn" aria-label={`Remove the entry for ${dayOf(m.at)}`} onClick={() => dispatch(actions.removeMade(c.id, m.at))}><Icon name="close" size={18} /></button></li>
                ))}
              </ul>
            )}
          </section>

          </div>

          {related.length > 0 && (
            <section className="recipe__wide" aria-labelledby="related">
              <div className="sec"><h2 id="related">Related drinks</h2></div>
              <ul className="rows rows--two">{related.map((r) => <DrinkRow key={r.id} c={r} match={shelf.match(r)} variant="library" />)}</ul>
            </section>
          )}

          <footer className="provenance recipe__wide">
            <p>
              {c.via === 'original' ? (
                <>Recipe: a Home Bar original, created for this handbook and not taken from any published source. Measures, description and method by Home Bar.</>
              ) : (
                <>
                  Recipe: {c.source.url ? <a href={c.source.url} rel="noopener" target="_blank">{c.source.name}</a> : c.source.name}
                  {c.iba && <>. An official IBA cocktail ({IBA_LISTS[c.iba]})</>}
                  {c.via === 'bar-assistant' && <>. Data via Bar Assistant (MIT)</>}. Description and method written by Home Bar.
                </>
              )}
            </p>
            {c.corrections && c.corrections.length > 0 && (
              <details>
                <summary>Notes on this recipe</summary>
                <ul>{c.corrections.map((n) => <li key={n}>{n}</li>)}</ul>
              </details>
            )}
          </footer>
        </div>
      </div>

      <AdjustSheet c={c} open={adjusting} onClose={() => setAdjusting(false)} units={units} mine={mine} />
    </Screen>
  );
}

function IngredientLine({ line, match, units, scale, stocked, adjusted }: { line: Line; match: LineMatch; units: UnitSystem; scale: number; stocked: boolean; adjusted: boolean }) {
  const state = useAppState();
  const buy = toBuy(line.ingredient);
  const listed = buy.length > 0 && buy.every((id) => state.shopping.includes(id));
  let status = null;
  if (stocked) {
    if (match.status === 'have') {
      status = (
        <span className="have"><Icon name="check" size={18} />
          {match.how === 'exact' && <span className="vh">On your shelf</span>}
          {match.how === 'kind' && <>your {lower(match.using)}</>}
          {match.how === 'made' && <>from your {listOf(match.using.map(lower))}</>}
        </span>
      );
    } else if (match.status === 'swap') {
      status = <span className="swap"><Icon name="swap" size={18} />Use your {listOf(match.using.map(lower))}. {match.note}</span>;
    } else if (line.optional) {
      status = <span className="skip-it">Not on your shelf; leave it out</span>;
    } else {
      status = (
        <span className="need">Not on your shelf
          {buy.length > 0 && (listed
            ? <span className="listed"> · on your list</span>
            : <button type="button" className="textbtn" onClick={() => dispatch((s) => ({ ...s, shopping: [...new Set([...s.shopping, ...buy])] }))}>Add to list</button>)}
        </span>
      );
    }
  }
  return (
    <li className={`mline mline--${match.status}`}>
      <Measure className="mline__amt" text={formatMeasure(line, units, scale)} />
      <span className="mline__what">
        <Link to={`/bar/ingredient/${line.ingredient}`}>{line.as ?? nameOf(line.ingredient)}</Link>
        {line.optional && <i> optional</i>}{adjusted && <i> your measure</i>}
        {line.note && <small>{line.note}</small>}
        {status}
      </span>
    </li>
  );
}

/** Every stand-in Home Bar is willing to suggest for this recipe, whether or not it is on the shelf. */
function StandIns({ c }: { c: Cocktail }) {
  const seen = new Set<string>();
  const items = c.lines.filter((l) => !seen.has(l.ingredient) && seen.add(l.ingredient)).map((l) => ({
    line: l,
    options: l.strict ? [] : [...(l.subs ?? []).map((s) => ({ use: [s.use], note: s.note ?? 'Named by the source as a stand-in.' })), ...substitutionsFor(l.ingredient)],
  }));
  const strict = items.filter((i) => i.line.strict);
  const withOptions = items.filter((i) => i.options.length > 0);
  if (strict.length === 0 && withOptions.length === 0) return null;
  return (
    <section aria-labelledby="standins">
      <div className="sec"><h2 id="standins">Stand-ins</h2><span>if you are missing something</span></div>
      <ul className="standins">
        {withOptions.map(({ line, options }) => (
          <li key={line.ingredient}>
            <b>No {lower(line.ingredient)}?</b>
            {options.map((o) => <span key={o.use.join('+')}>Use {listOf(o.use.map(lower))}. {o.note}</span>)}
          </li>
        ))}
        {strict.map(({ line }) => <li key={line.ingredient}><b>{nameOf(line.ingredient)}</b><span>No stand-in: it defines the drink.</span></li>)}
      </ul>
    </section>
  );
}

const STEP: Partial<Record<Line['unit'], number>> = { dash: 1, drop: 1, pinch: 1, count: 1, barspoon: 0.5, tsp: 0.5 };

function AdjustSheet({ c, open, onClose, units, mine }: { c: Cocktail; open: boolean; onClose: () => void; units: UnitSystem; mine: Record<string, number> | undefined }) {
  const lines = withAdjustments(c, mine);
  return (
    <Sheet open={open} onClose={onClose} title="Adjust to your taste" footer={
      <>
        <button type="button" className="textbtn" disabled={!mine} onClick={() => dispatch(actions.clearAdjustments(c.id))}>Back to the recipe</button>
        <button type="button" className="btn btn--primary" onClick={onClose}>Done</button>
      </>
    }>
      <p className="note">Your measures are kept for you alone. The recipe itself does not change.</p>
      <ul className="adjust">
        {lines.map((line, i) => {
          if (line.amount === undefined || line.unit === 'top') return null;
          const step = line.unit === 'ml' || line.unit === 'float' ? (units === 'oz' ? 7.5 : 5) : STEP[line.unit] ?? 1;
          const original = c.lines[i]!.amount!;
          const set = (amount: number) => dispatch(actions.setAdjustment(c.id, i, Math.abs(amount - original) < 0.01 ? null : amount));
          return (
            <li key={i}>
              <span>{line.as ?? nameOf(line.ingredient)}</span>
              <div className="stepper">
                <button type="button" aria-label={`Less ${lower(line.ingredient)}`} disabled={line.amount - step <= 0} onClick={() => set(line.amount! - step)}><Icon name="minus" size={20} /></button>
                <output><Measure text={formatMeasure({ ...line, max: undefined }, units)} /></output>
                <button type="button" aria-label={`More ${lower(line.ingredient)}`} onClick={() => set(line.amount! + step)}><Icon name="plus" size={20} /></button>
              </div>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
