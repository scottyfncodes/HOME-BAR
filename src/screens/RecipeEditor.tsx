import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { cocktail } from '../data/library.ts';
import { withAdjustments } from '../domain/batching.ts';
import {
  blankDraft, blankLine, checkDraft, draftOf, hasErrors, LIMITS, MY_UNIT_NAMES, MY_UNITS, NO_AMOUNT, newRecipeId, recipeFromDraft, variationOf,
  type Draft, type MyRecipe, type MyUnit,
} from '../domain/myRecipes.ts';
import { GLASSES, ICE } from '../domain/schema.ts';
import { GLASS_NAMES } from '../domain/search.ts';
import { dispatch, useAppState } from '../store/app.ts';
import { actions } from '../store/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { announce, Screen } from '../ui/Screen.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { ICE_NAMES } from '../ui/words.ts';
import { myRecipePath } from './MyRecipe.tsx';
import { NotFound } from './NotFound.tsx';

/** /bar/recipes/new, /bar/recipes/new?from=<library id> and /bar/recipes/<id>/edit. */
export function RecipeEditor() {
  const state = useAppState();
  const id = useParams().id;
  const from = useSearchParams()[0].get('from');
  // Worked out once: the editor owns its copy from here on, whatever else changes.
  const [start] = useState(() => {
    if (id) {
      const r = state.recipes.find((x) => x.id === id);
      return r ? { draft: draftOf(r), previous: r, title: 'Edit recipe' } : null;
    }
    const source = from ? cocktail(from) : undefined;
    if (from && !source) return null;
    if (source) return { draft: variationOf(source, state.units, withAdjustments(source, state.adjustments[source.id])), previous: undefined, title: 'New variation' };
    return { draft: blankDraft(state.units), previous: undefined, title: 'New recipe' };
  });
  if (!start) return <main className="solo"><NotFound what="That recipe" /></main>;
  return <Editor initial={start.draft} previous={start.previous} title={start.title} />;
}

let rowKeys = 0;
type Row = Draft['lines'][number] & { key: number };
const keyed = (lines: Draft['lines']): Row[] => lines.map((l) => ({ ...l, key: ++rowKeys }));

function Editor({ initial, previous, title }: { initial: Draft; previous: MyRecipe | undefined; title: string }) {
  const state = useAppState();
  const navigate = useNavigate();
  const uid = useId();
  const [draft, setDraft] = useState(initial);
  const [rows, setRows] = useState<Row[]>(() => keyed(initial.lines));
  const [checked, setChecked] = useState(false);
  const saved = useRef(false);
  const focusNext = useRef<string | null>(null);

  const current: Draft = useMemo(() => ({ ...draft, lines: rows.map(({ key: _key, ...l }) => l) }), [draft, rows]);
  const baseline = useMemo(() => JSON.stringify(initial), [initial]);
  const dirty = JSON.stringify(current) !== baseline;
  const errors = checkDraft(current);
  const shown = checked ? errors : { lines: {} };

  // Leaving with unsaved changes asks first: in-app links and Back by the router, closing the tab by the browser.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saved.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => { window.scrollTo(0, 0); }, []);
  useEffect(() => {
    if (!focusNext.current) return;
    document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setRow = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addRow = () => {
    const row = { ...blankLine(state.units), key: ++rowKeys };
    setRows((rs) => [...rs, row]);
    focusNext.current = `${uid}-amt-${row.key}`;
  };
  const removeRow = (index: number) => {
    const next = rows[index + 1] ?? rows[index - 1];
    setRows((rs) => rs.filter((_, i) => i !== index));
    focusNext.current = next ? `${uid}-name-${next.key}` : `${uid}-add`;
    announce(`Ingredient ${index + 1} removed.`);
  };
  const move = (index: number, by: -1 | 1) => {
    const to = index + by;
    if (to < 0 || to >= rows.length) return;
    setRows((rs) => {
      const next = [...rs];
      [next[index], next[to]] = [next[to]!, next[index]!];
      return next;
    });
    focusNext.current = `${uid}-${by < 0 ? 'up' : 'down'}-${rows[index]!.key}`;
    announce(`Moved to position ${to + 1}.`);
  };
  const setUnit = (row: Row, unit: MyUnit) => setRow(row.key, NO_AMOUNT.has(unit) ? { unit, amount: '' } : { unit });

  const cancel = () => {
    if ((window.history.state as { idx?: number } | null)?.idx) navigate(-1);
    else navigate(previous ? myRecipePath(previous.id) : '/bar');
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setChecked(true);
    if (hasErrors(errors)) {
      const first = errors.name ? `${uid}-name` : `${uid}-name-${rows[Number(Object.keys(errors.lines)[0])]!.key}`;
      document.getElementById(first)?.focus();
      announce('Some things need fixing before this can be saved.');
      return;
    }
    const id = previous?.id ?? newRecipeId(state.recipes.map((r) => r.id));
    const recipe = recipeFromDraft(current, new Date().toISOString(), id, previous);
    saved.current = true;
    dispatch(actions.saveRecipe(recipe));
    announce(`${recipe.name} saved.`);
    navigate(myRecipePath(id), { replace: true });
  };

  const errorCount = (shown.name ? 1 : 0) + Object.keys(shown.lines).length;

  return (
    <main className="solo editor-page">
      <Screen name="editor" title={title}>
        <form className="editor" onSubmit={save} noValidate>
          <header className="editor__top">
            <button type="button" className="textbtn" onClick={cancel}>Cancel</button>
            <p className="editor__title">{title}</p>
            <button type="submit" className="btn btn--primary btn--small" data-action="save">Save</button>
          </header>

          {draft.basedOn && <p className="editor__from" data-lineage="">A variation of {draft.basedOn.name}. The library recipe stays as it is.</p>}
          {errorCount > 0 && <p className="note note--warn" role="alert">{errorCount === 1 ? 'One thing needs fixing' : `${errorCount} things need fixing`} before this can be saved.</p>}

          <label className="nb nb--title">
            <span className="vh">Name</span>
            <input id={`${uid}-name`} type="text" value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="Name your drink" maxLength={LIMITS.name}
              autoComplete="off" autoCapitalize="words" enterKeyHint="next" aria-invalid={shown.name ? true : undefined} aria-describedby={`${uid}-name-error`} autoFocus={!previous && !draft.basedOn} />
          </label>
          <p id={`${uid}-name-error`} className="field__error">{shown.name}</p>
          <label className="nb nb--lead">
            <span className="vh">Short description, optional</span>
            <textarea rows={1} value={draft.description} onChange={(e) => set('description', e.target.value)} placeholder="A line about it (optional)" maxLength={LIMITS.description} />
          </label>

          <section aria-labelledby={`${uid}-ing`}>
            <div className="sec"><h2 id={`${uid}-ing`}>Ingredients</h2><span>amount, unit, what</span></div>
            <ol className="edlines">
              {rows.map((row, i) => {
                const n = i + 1;
                const err = shown.lines[i];
                const noAmount = NO_AMOUNT.has(row.unit);
                return (
                  <li key={row.key} className={`edline${err ? ' edline--error' : ''}`} data-line={n}>
                    <div className="edline__main">
                      <input id={`${uid}-amt-${row.key}`} className="edline__amt" type="text" inputMode="decimal" value={row.amount} disabled={noAmount}
                        onChange={(e) => setRow(row.key, { amount: e.target.value })} placeholder={noAmount ? '–' : ''} aria-label={`Amount, ingredient ${n}`} autoComplete="off" enterKeyHint="next" />
                      <select className="edline__unit" value={row.unit} onChange={(e) => setUnit(row, e.target.value as MyUnit)} aria-label={`Unit, ingredient ${n}`}>
                        {MY_UNITS.map((u) => <option key={u} value={u}>{MY_UNIT_NAMES[u]}</option>)}
                      </select>
                      <input id={`${uid}-name-${row.key}`} className="edline__name" type="text" value={row.name} onChange={(e) => setRow(row.key, { name: e.target.value })}
                        placeholder="Ingredient" maxLength={LIMITS.lineName} aria-label={`Ingredient ${n}`} aria-invalid={err ? true : undefined} aria-describedby={err ? `${uid}-err-${row.key}` : undefined}
                        autoComplete="off" autoCapitalize="sentences" enterKeyHint="next" />
                    </div>
                    <div className="edline__tools">
                      <label className="edline__opt"><input type="checkbox" checked={row.optional} onChange={(e) => setRow(row.key, { optional: e.target.checked })} />Optional</label>
                      <button type="button" id={`${uid}-up-${row.key}`} className="iconbtn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ingredient ${n} up`}><Icon name="up" size={20} /></button>
                      <button type="button" id={`${uid}-down-${row.key}`} className="iconbtn" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move ingredient ${n} down`}><Icon name="down" size={20} /></button>
                      <button type="button" className="iconbtn" onClick={() => removeRow(i)} aria-label={`Remove ingredient ${n}`}><Icon name="trash" size={20} /></button>
                    </div>
                    {err && <p id={`${uid}-err-${row.key}`} className="field__error">{err}</p>}
                  </li>
                );
              })}
            </ol>
            {rows.length < LIMITS.lines && <button type="button" id={`${uid}-add`} className="edlines__add" data-action="add-line" onClick={addRow}><Icon name="plus" size={20} />Add an ingredient</button>}
          </section>

          <section aria-labelledby={`${uid}-method`}>
            <div className="sec"><h2 id={`${uid}-method`}>Method</h2><span>one step per line</span></div>
            <label className="nb nb--area">
              <span className="vh">Method, one step per line</span>
              <textarea rows={5} value={draft.method} onChange={(e) => set('method', e.target.value)} maxLength={LIMITS.method} placeholder={'Stir with ice until very cold.\nStrain into a chilled coupe.'} />
            </label>
          </section>

          <section aria-labelledby={`${uid}-service`}>
            <div className="sec"><h2 id={`${uid}-service`}>Service</h2></div>
            <div className="edservice">
              <label className="field">
                <span>Glass</span>
                <select value={draft.glass} onChange={(e) => set('glass', e.target.value)}>
                  <option value="">Not set</option>
                  {GLASSES.map((g) => <option key={g} value={g}>{GLASS_NAMES[g]}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Ice</span>
                <select value={draft.ice} onChange={(e) => set('ice', e.target.value)}>
                  <option value="">Not set</option>
                  {ICE.map((x) => <option key={x} value={x}>{ICE_NAMES[x]}</option>)}
                </select>
              </label>
            </div>
            <label className="field">
              <span>Garnish</span>
              <input type="text" value={draft.garnish} onChange={(e) => set('garnish', e.target.value)} maxLength={LIMITS.garnish} placeholder="An orange twist" autoComplete="off" />
            </label>
            <div className="field">
              <span id={`${uid}-serves`}>Makes</span>
              <div className="stepper" role="group" aria-labelledby={`${uid}-serves`}>
                <button type="button" onClick={() => set('serves', Math.max(1, draft.serves - 1))} disabled={draft.serves === 1} aria-label="Fewer servings"><Icon name="minus" size={20} /></button>
                <output aria-live="polite">{draft.serves === 1 ? '1 drink' : `${draft.serves} drinks`}</output>
                <button type="button" onClick={() => set('serves', Math.min(LIMITS.serves, draft.serves + 1))} disabled={draft.serves === LIMITS.serves} aria-label="More servings"><Icon name="plus" size={20} /></button>
              </div>
            </div>
          </section>

          <section aria-labelledby={`${uid}-notes`}>
            <div className="sec"><h2 id={`${uid}-notes`}>Notes</h2><span>just for you</span></div>
            <label className="nb nb--area">
              <span className="vh">Personal notes</span>
              <textarea rows={3} value={draft.notes} onChange={(e) => set('notes', e.target.value)} maxLength={LIMITS.notes} placeholder="What to try next time" />
            </label>
          </section>

          <p className="actions editor__foot">
            <button type="submit" className="btn btn--primary btn--wide">{previous ? 'Save changes' : 'Save recipe'}</button>
          </p>
        </form>
      </Screen>

      <Sheet open={blocker.state === 'blocked'} onClose={() => blocker.reset?.()} title="Leave without saving?" footer={
        <>
          <button type="button" className="btn btn--quiet" onClick={() => blocker.reset?.()}>Keep editing</button>
          <button type="button" className="btn btn--danger" data-action="discard" onClick={() => blocker.proceed?.()}>Discard changes</button>
        </>
      }>
        <p className="note">Your changes to {draft.name.trim() || 'this recipe'} have not been saved.</p>
      </Sheet>
      <div id="live" className="vh" role="status" aria-live="polite" />
    </main>
  );
}
