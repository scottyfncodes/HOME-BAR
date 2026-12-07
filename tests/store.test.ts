import { describe, expect, it } from 'vitest';
import { initialState, ownedIngredients, parseState } from '../src/store/state.ts';
import { actions, createStore, STORAGE_KEY, type StorageLike } from '../src/store/store.ts';

function memory(seed: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...seed };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, removeItem: (k) => { delete data[k]; } };
}

describe('the store', () => {
  it('starts empty and saves every change', () => {
    const storage = memory();
    const store = createStore(storage);
    expect(store.get()).toEqual(initialState());
    store.set(actions.toggleBar('campari'));
    expect(JSON.parse(storage.data[STORAGE_KEY]!).bar).toEqual(['campari']);
    expect(createStore(storage).get().bar).toEqual(['campari']);
  });

  it('tells subscribers, and only when something changed', () => {
    const store = createStore(memory());
    let calls = 0;
    const stop = store.subscribe(() => calls++);
    store.set(actions.toggleFavorite('negroni'));
    store.set((s) => s);
    stop();
    store.set(actions.toggleFavorite('negroni'));
    expect(calls).toBe(1);
  });

  it('sets unreadable data aside instead of crashing or destroying it', () => {
    const storage = memory({ [STORAGE_KEY]: '{"version":7,"bar":"gin"}' });
    const store = createStore(storage);
    expect(store.get()).toEqual(initialState());
    expect(storage.data['home-bar/v1.rejected']).toBe('{"version":7,"bar":"gin"}');
    expect(store.rejected()).toBe('{"version":7,"bar":"gin"}');
  });

  it('never overwrites an earlier set-aside copy, and lets it be discarded', () => {
    const storage = memory({ [STORAGE_KEY]: 'broken again', 'home-bar/v1.rejected': 'the first copy' });
    const store = createStore(storage);
    expect(store.rejected()).toBe('the first copy');
    store.discardRejected();
    expect(store.rejected()).toBeNull();
  });

  it('keeps working in memory when the browser refuses to save', () => {
    const store = createStore({ getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); }, removeItem: () => {} });
    store.set(actions.toggleBar('campari'));
    expect(store.get().bar).toEqual(['campari']);
    expect(store.persisted()).toBe(false);
  });

  it('drops ids that are not something a shelf can hold', () => {
    const s = parseState({ ...initialState(), bar: ['gin', 'lime-juice', 'campari'] });
    expect(s.bar).toEqual(['campari']);
  });

  it('drops ingredient ids it does not know', () => {
    const s = parseState({ ...initialState(), bar: ['campari', 'unobtainium', 'campari'], shopping: ['nope'] });
    expect(s.bar).toEqual(['campari']);
    expect(s.shopping).toEqual([]);
  });
});

describe('actions', () => {
  const run = (...steps: ((s: ReturnType<typeof initialState>) => ReturnType<typeof initialState>)[]) => steps.reduce((s, step) => step(s), initialState());

  it('takes a bought ingredient off the shopping list', () => {
    const s = run(actions.toggleShopping('campari'), actions.toggleBar('campari'));
    expect(s.bar).toEqual(['campari']);
    expect(s.shopping).toEqual([]);
  });

  it('lets a custom bottle count as a taxonomy ingredient', () => {
    const s = run(actions.addCustom({ id: 'custom-house-orgeat', name: 'House orgeat', category: 'syrups', countsAs: 'orgeat' }), actions.addCustom({ id: 'custom-shrub', name: 'Plum shrub', category: 'syrups' }));
    expect(s.bar).toEqual(['custom-house-orgeat', 'custom-shrub']);
    expect(ownedIngredients(s)).toEqual(['orgeat']);
    expect(run(() => s, actions.removeCustom('custom-house-orgeat')).bar).toEqual(['custom-shrub']);
  });

  it('logs a made drink newest first and clears it from want-to-try', () => {
    const s = run(actions.toggleWantToTry('negroni'), actions.logMade('daiquiri', '2026-01-01T20:00:00Z'), actions.logMade('negroni', '2026-01-02T20:00:00Z'));
    expect(s.made.map((m) => m.id)).toEqual(['negroni', 'daiquiri']);
    expect(s.wantToTry).toEqual([]);
  });

  it('keeps ratings and notes together and forgets empty ones', () => {
    let s = run(actions.setRating('negroni', 5), actions.setNote('negroni', 'More gin next time.'));
    expect(s.notes.negroni).toEqual({ rating: 5, text: 'More gin next time.' });
    s = actions.setNote('negroni', '  ')(actions.setRating('negroni', undefined)(s));
    expect(s.notes).toEqual({});
  });

  it('stores personal measures beside the recipe, never in it', () => {
    let s = run(actions.setAdjustment('negroni', 0, 45));
    expect(s.adjustments).toEqual({ negroni: { 0: 45 } });
    s = actions.setAdjustment('negroni', 0, null)(s);
    expect(s.adjustments).toEqual({});
  });
});
