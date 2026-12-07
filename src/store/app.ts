/**
 * The running app's store, and everything derived from the shelf: what each drink's
 * match is, the three Make lists, and the Expand Your Bar ranking.
 */
import { useSyncExternalStore } from 'react';
import { LIBRARY } from '../data/library.ts';
import { collection } from '../domain/collections.ts';
import { createMatcher, type CocktailMatch, type Matcher } from '../domain/matching.ts';
import type { Cocktail } from '../domain/schema.ts';
import { suggestPurchases, type Unlock } from '../domain/unlocks.ts';
import { ownedIngredients, type AppState } from './state.ts';
import { createStore, STORAGE_KEY, type StorageLike } from './store.ts';

function browserStorage(): StorageLike | null {
  try {
    const probe = 'home-bar/probe';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Ounces where bars measure in ounces, millilitres everywhere else. Changeable in About. */
function defaultUnits(): AppState['units'] {
  return /^en-(US|LR)\b|^my\b/i.test(navigator.language) ? 'oz' : 'ml';
}

export const store = createStore(browserStorage(), defaultUnits());
export const dispatch = store.set;

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) store.reload();
});

export function useAppState(): AppState {
  return useSyncExternalStore(store.subscribe, store.get);
}

export interface Shelf {
  owned: readonly string[];
  matcher: Matcher;
  match(c: Cocktail): CocktailMatch;
  ready: Cocktail[];
  twist: Cocktail[];
  almost: Cocktail[];
  /** Ranked purchases; computed the first time it is asked for. */
  suggestions(): Unlock[];
}

const classics = collection('classics')!;
const familiarFirst = (a: Cocktail, b: Cocktail) => Number(classics.has(b)) - Number(classics.has(a)) || a.name.localeCompare(b.name);

function build(owned: readonly string[]): Shelf {
  const matcher = createMatcher(owned);
  const matches = new Map(LIBRARY.map((c) => [c.id, matcher.cocktail(c)]));
  const match = (c: Cocktail) => matches.get(c.id) ?? matcher.cocktail(c);
  const bucket = (name: CocktailMatch['bucket']) => LIBRARY.filter((c) => match(c).bucket === name).sort(familiarFirst);
  let suggestions: Unlock[] | undefined;
  return {
    owned,
    matcher,
    match,
    ready: bucket('ready'),
    twist: bucket('twist'),
    almost: bucket('almost').sort((a, b) => match(a).missing.length - match(b).missing.length || familiarFirst(a, b)),
    suggestions: () => (suggestions ??= suggestPurchases(owned, LIBRARY)),
  };
}

let last: { key: string; shelf: Shelf } | undefined;

/** The shelf only changes when the set of owned ingredients does, so one entry is cache enough. */
export function shelfOf(state: AppState): Shelf {
  const owned = ownedIngredients(state);
  const key = [...owned].sort().join(' ');
  if (last?.key !== key) last = { key, shelf: build(owned) };
  return last.shelf;
}

export function useShelf(): Shelf {
  return shelfOf(useAppState());
}
