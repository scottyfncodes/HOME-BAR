/**
 * My Recipes: the person's own drinks, kept in their saved state and never in the library.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIBRARY, cocktail } from '../src/data/library.ts';
import { withAdjustments } from '../src/domain/batching.ts';
import { COLLECTIONS } from '../src/domain/collections.ts';
import {
  asLine, blankDraft, checkDraft, draftOf, hasErrors, newRecipeId, parseAmount, recipeFromDraft, stepsOf, variationOf, type Draft, type MyRecipe,
} from '../src/domain/myRecipes.ts';
import { cocktailSchema } from '../src/domain/schema.ts';
import { search } from '../src/domain/search.ts';
import { linesByStepNamed } from '../src/domain/steps.ts';
import { formatMeasure } from '../src/domain/units.ts';
import { initialState, migrate, parseState, type AppState } from '../src/store/state.ts';
import { actions, createStore, STORAGE_KEY, type StorageLike } from '../src/store/store.ts';

function memory(seed: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...seed };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, removeItem: (k) => { delete data[k]; } };
}

const AT = '2026-12-07T18:30:00.000Z';
const LATER = '2026-12-09T09:00:00.000Z';

function draft(over: Partial<Draft> = {}): Draft {
  return {
    ...blankDraft('oz'),
    name: 'Porch Swing',
    lines: [
      { name: 'Rye whiskey', amount: '2', unit: 'oz', optional: false },
      { name: "Grandma's plum shrub", amount: '¾', unit: 'oz', optional: false },
      { name: 'Orange bitters', amount: '2', unit: 'dash', optional: true },
      { name: '', amount: '', unit: 'oz', optional: false },
    ],
    method: 'Stir the rye and the plum shrub with ice.\n\nStrain into a chilled coupe.',
    glass: 'coupe',
    garnish: 'Lemon twist',
    ...over,
  };
}

const porchSwing = () => recipeFromDraft(draft(), AT, 'mine-abc123def4');

describe('amounts as people type them', () => {
  it('reads whole numbers, decimals, commas, fractions and kitchen glyphs', () => {
    expect(parseAmount('2')).toBe(2);
    expect(parseAmount('0.75')).toBe(0.75);
    expect(parseAmount('0,75')).toBe(0.75);
    expect(parseAmount('.5')).toBe(0.5);
    expect(parseAmount('3/4')).toBe(0.75);
    expect(parseAmount('1 1/2')).toBe(1.5);
    expect(parseAmount('1½')).toBe(1.5);
    expect(parseAmount('¾')).toBe(0.75);
  });

  it('refuses what is not a number', () => {
    for (const text of ['', 'a dash', '1/0', '2 oz', '-1', '1..2']) expect(parseAmount(text), text).toBeUndefined();
  });
});

describe('creating a recipe', () => {
  it('saves what was written, dropping empty rows and blank method lines', () => {
    const r = porchSwing();
    expect(r).toMatchObject({ id: 'mine-abc123def4', name: 'Porch Swing', glass: 'coupe', garnish: 'Lemon twist', serves: 1, created: AT, updated: AT });
    expect(r.lines).toEqual([
      { name: 'Rye whiskey', amount: 2, unit: 'oz' },
      { name: "Grandma's plum shrub", amount: 0.75, unit: 'oz' },
      { name: 'Orange bitters', amount: 2, unit: 'dash', optional: true },
    ]);
    expect(stepsOf(r)).toEqual(['Stir the rye and the plum shrub with ice.', 'Strain into a chilled coupe.']);
    expect('description' in r).toBe(false);
  });

  it('takes ingredients the taxonomy has never heard of, without adding them to it', () => {
    const r = porchSwing();
    expect(r.lines[1]!.name).toBe("Grandma's plum shrub");
    expect(search(LIBRARY, { text: 'plum shrub' })).toEqual([]);
  });

  it('measures in ounces or millilitres, whichever the person typed, and shows either', () => {
    const r = recipeFromDraft(draft({ lines: [{ name: 'Gin', amount: '45', unit: 'ml', optional: false }, { name: 'Tonic', amount: '', unit: 'top', optional: false }] }), AT, 'mine-abc123def4');
    expect(formatMeasure(asLine(r.lines[0]!), 'oz')).toBe('1½ oz');
    expect(formatMeasure(asLine(r.lines[0]!), 'ml')).toBe('45 ml');
    expect(formatMeasure(asLine(porchSwing().lines[1]!), 'ml')).toBe('22.5 ml');
    expect(formatMeasure(asLine(r.lines[1]!), 'oz')).toBe('Top up');
    expect(r.lines[1]).toEqual({ name: 'Tonic', unit: 'top' });
  });

  it('says what needs fixing before saving', () => {
    expect(hasErrors(checkDraft(draft()))).toBe(false);
    expect(checkDraft(draft({ name: '   ' })).name).toBe('Give the drink a name.');
    const e = checkDraft(draft({ lines: [
      { name: '', amount: '2', unit: 'oz', optional: false },
      { name: 'Gin', amount: '', unit: 'oz', optional: false },
      { name: 'Lime', amount: 'lots', unit: 'oz', optional: false },
      { name: 'Salt', amount: '', unit: 'taste', optional: false },
      { name: '', amount: '', unit: 'oz', optional: false },
    ] }));
    expect(Object.keys(e.lines)).toEqual(['0', '1', '2']);
  });

  it('lines up a person\'s own steps with their own ingredient names in Bartender Mode', () => {
    const r = porchSwing();
    expect(linesByStepNamed(stepsOf(r), r.lines)).toEqual([[0, 1], []]);
  });
});

describe('stable ids', () => {
  it('mints ids that are new, and in the house format', () => {
    const taken = ['mine-aaaaaaaa'];
    let calls = 0;
    const random = (b: Uint8Array) => b.fill(calls++ === 0 ? 10 : 11); // the first try collides
    expect(newRecipeId(taken, random)).toBe('mine-bbbbbbbb');
    expect(newRecipeId()).toMatch(/^mine-[a-z0-9]{8}$/);
  });

  it('keeps the id, creation date and lineage through an edit and a rename', () => {
    const r = porchSwing();
    const edited = recipeFromDraft({ ...draftOf(r), name: 'Porch Swing No. 2', basedOn: { id: 'negroni', name: 'Negroni' } }, LATER, 'mine-different00', r);
    expect(edited.id).toBe(r.id);
    expect(edited.created).toBe(AT);
    expect(edited.updated).toBe(LATER);
    expect(edited.basedOn).toBeUndefined();
    expect(edited.name).toBe('Porch Swing No. 2');
  });

  it('opens a saved recipe in the editor exactly as it was written', () => {
    const r = porchSwing();
    expect(recipeFromDraft(draftOf(r), AT, 'ignored', r)).toEqual(r);
  });
});

describe('a variation of a library recipe', () => {
  const negroni = cocktail('negroni')!;
  const before = JSON.stringify(LIBRARY);

  it('starts from the library recipe and remembers where it came from', () => {
    const d = variationOf(negroni, 'oz');
    expect(d.name).toBe('My Negroni');
    expect(d.basedOn).toEqual({ id: 'negroni', name: 'Negroni' });
    expect(d.lines.map((l) => `${l.amount} ${l.unit} ${l.name}`)).toEqual(['1 oz Gin', '1 oz Campari', '1 oz Sweet vermouth']);
    expect(d.method).toBe(negroni.steps.join('\n'));
    expect(d.glass).toBe(negroni.glass);
    const r = recipeFromDraft({ ...d, name: 'Bitter Porch', lines: d.lines.map((l, i) => (i === 0 ? { ...l, amount: '1½' } : l)) }, AT, 'mine-variation1');
    expect(r.basedOn).toEqual({ id: 'negroni', name: 'Negroni' });
    expect(r.lines[0]).toEqual({ name: 'Gin', amount: 1.5, unit: 'oz' });
  });

  it('carries the person\'s adjusted measures, in millilitres if that is how they measure', () => {
    const d = variationOf(negroni, 'ml', withAdjustments(negroni, { 0: 45 }));
    expect(d.lines[0]).toEqual({ name: 'Gin', amount: '45', unit: 'ml', optional: false });
  });

  it('writes counted, noted and free-text lines the way a person would', () => {
    const names = (id: string) => variationOf(cocktail(id)!, 'oz').lines.map((l) => `${l.amount} ${l.unit} ${l.name}`);
    expect(names('mojito')).toContain('6 count Fresh mint sprigs');
    expect(names('mojito')).toContain(' top Soda water');
    expect(names('dalgona-coffee')).toContain('3 tsp Water, hot');
    // A long source note is already in the method; the count label is not repeated.
    expect(names('caipirinha')).toContain('1 count Lime');
    // Under a quarter ounce, teaspoons, as the handbook itself shows it.
    expect(names('zombie')).toContain('1 tsp Cinnamon syrup');
  });

  it('never changes the library', () => {
    for (const c of LIBRARY.slice(0, 60)) recipeFromDraft({ ...variationOf(c, 'oz'), name: 'Mine' }, AT, 'mine-zzzzzzzz');
    expect(JSON.stringify(LIBRARY)).toBe(before);
  });
});

describe('My Recipes in the saved state', () => {
  it('adds, replaces in place and deletes', () => {
    const r = porchSwing();
    const other = recipeFromDraft(draft({ name: 'Night Cap' }), AT, 'mine-zzzzzzzz');
    let s = [actions.saveRecipe(r), actions.saveRecipe(other)].reduce((st, f) => f(st), initialState());
    expect(s.recipes.map((x) => x.id)).toEqual([r.id, other.id]);
    s = actions.saveRecipe({ ...r, name: 'Renamed' })(s);
    expect(s.recipes.map((x) => x.name)).toEqual(['Renamed', 'Night Cap']);
    s = actions.deleteRecipe(r.id)(s);
    expect(s.recipes.map((x) => x.id)).toEqual([other.id]);
    expect(actions.deleteRecipe('mine-nothere00')(s)).toBe(s);
  });

  it('persists and comes back after a reload', () => {
    const storage = memory();
    createStore(storage).set(actions.saveRecipe(porchSwing()));
    expect(createStore(storage).get().recipes).toEqual([porchSwing()]);
  });

  it('survives a backup and restore round trip, and erase clears it', () => {
    const s = actions.saveRecipe(porchSwing())({ ...initialState(), bar: ['campari'], favorites: ['negroni'] });
    const restored = parseState(JSON.parse(JSON.stringify(s, null, 2)));
    expect(restored).toEqual(s);
    expect(initialState().recipes).toEqual([]);
  });

  it('brings a version 1 save up to date without losing anything', () => {
    const v1 = { version: 1, onboarded: true, bar: ['campari', 'custom-plum-shrub'], custom: [{ id: 'custom-plum-shrub', name: 'Plum shrub', category: 'syrups' }], shopping: [], units: 'ml', favorites: ['negroni'], wantToTry: ['bamboo'], made: [{ id: 'negroni', at: AT }], notes: { negroni: { rating: 5, text: 'Perfect' } }, adjustments: { negroni: { 0: 45 } } };
    const storage = memory({ [STORAGE_KEY]: JSON.stringify(v1) });
    const store = createStore(storage);
    expect(store.get()).toEqual({ ...v1, version: 2, recipes: [] });
    expect(store.rejected()).toBeNull();
    store.set(actions.saveRecipe(porchSwing()));
    expect(JSON.parse(storage.data[STORAGE_KEY]!).version).toBe(2);
    expect(migrate({ version: 2, recipes: [] })).toEqual({ version: 2, recipes: [] });
  });

  it('keeps fields it does not recognise instead of stripping them', () => {
    const s = parseState({ ...initialState(), fromTheFuture: { keep: true }, recipes: [{ ...porchSwing(), colour: 'amber' }] });
    expect((s as AppState & { fromTheFuture: unknown }).fromTheFuture).toEqual({ keep: true });
    expect((s.recipes[0] as MyRecipe & { colour: string }).colour).toBe('amber');
  });

  it('sets malformed saved recipes aside, untouched, instead of loading or deleting them', () => {
    const bad = JSON.stringify({ ...initialState(), recipes: [{ ...porchSwing(), name: '' }] });
    const storage = memory({ [STORAGE_KEY]: bad });
    const store = createStore(storage);
    expect(store.get().recipes).toEqual([]);
    expect(store.rejected()).toBe(bad);
    store.set(actions.toggleBar('campari'));
    expect(store.rejected()).toBe(bad);
  });

  it('refuses a malformed backup, so a restore never half-happens', () => {
    const r = porchSwing();
    const cases = [
      { ...initialState(), recipes: [r, r] },
      { ...initialState(), recipes: [{ ...r, id: 'negroni' }] },
      { ...initialState(), recipes: [{ ...r, lines: [{ name: 'Gin', unit: 'oz' }] }] },
      { ...initialState(), recipes: [{ ...r, serves: 0 }] },
      { ...initialState(), recipes: 'none' },
    ];
    for (const c of cases) expect(() => parseState(c)).toThrow();
  });
});

describe('the library stays the library', () => {
  it('keeps its published count and collections whatever is saved', () => {
    const shipped = JSON.parse(readFileSync(new URL('../src/data/cocktails.json', import.meta.url), 'utf8')) as unknown[];
    const counts = COLLECTIONS.map((col) => LIBRARY.filter(col.has).length);
    const store = createStore(memory());
    for (let i = 0; i < 5; i++) store.set(actions.saveRecipe(recipeFromDraft(draft({ name: `Mine ${i}` }), AT, `mine-0000000${i}`)));
    expect(LIBRARY).toHaveLength(shipped.length);
    expect(COLLECTIONS.map((col) => LIBRARY.filter(col.has).length)).toEqual(counts);
    expect(LIBRARY.some((c) => c.id.startsWith('mine-'))).toBe(false);
  });

  it('could never pass for a library recipe', () => {
    expect(cocktailSchema.safeParse(porchSwing()).success).toBe(false);
  });
});
