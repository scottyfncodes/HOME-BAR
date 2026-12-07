/**
 * The store: one immutable AppState, persisted to the browser on every change.
 *
 * This file is the single seam for persistence. Syncing between devices later means
 * giving `createStore` a different `StorageLike` (or mirroring `subscribe`); nothing in
 * the UI or the domain would change.
 */
import type { MyRecipe } from '../domain/myRecipes.ts';
import { initialState, parseState, type AppState, type CustomIngredient } from './state.ts';

export const STORAGE_KEY = 'home-bar/v1';
const REJECTED_KEY = 'home-bar/v1.rejected';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface Store {
  get(): AppState;
  subscribe(listener: () => void): () => void;
  set(next: (state: AppState) => AppState): void;
  /** Re-read from storage (another tab changed it). */
  reload(): void;
  /** False when the browser refused to save (private mode, full disk). The app keeps working in memory. */
  persisted(): boolean;
  /** Saved data that could not be read and was set aside, as it was found; null when there is none. */
  rejected(): string | null;
  discardRejected(): void;
}

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export function createStore(storage: StorageLike | null, defaultUnits: AppState['units'] = 'oz'): Store {
  let saved = true;

  function load(): AppState {
    let raw: string | null = null;
    try {
      raw = storage?.getItem(STORAGE_KEY) ?? null;
    } catch {
      saved = false;
    }
    if (raw === null) return initialState(defaultUnits);
    try {
      return parseState(JSON.parse(raw));
    } catch {
      // Unreadable data is set aside, not destroyed, and the app starts clean.
      // An earlier set-aside copy is the older, more likely real one: keep it.
      try { if (storage?.getItem(REJECTED_KEY) == null) storage?.setItem(REJECTED_KEY, raw); } catch { /* nothing more to do */ }
      return initialState(defaultUnits);
    }
  }

  let state = load();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  return {
    get: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set(next) {
      const updated = next(state);
      if (updated === state) return;
      state = updated;
      try {
        storage?.setItem(STORAGE_KEY, JSON.stringify(state));
        saved = storage !== null;
      } catch {
        saved = false;
      }
      emit();
    },
    reload() {
      state = load();
      emit();
    },
    persisted: () => saved && storage !== null,
    rejected() {
      try { return storage?.getItem(REJECTED_KEY) ?? null; } catch { return null; }
    },
    discardRejected() {
      try { storage?.removeItem(REJECTED_KEY); } catch { /* nothing more to do */ }
    },
  };
}

/** Every change the app can make, as plain functions from state to state. */
export const actions = {
  toggleBar: (id: string) => (s: AppState): AppState => ({ ...s, bar: toggle(s.bar, id), shopping: s.bar.includes(id) ? s.shopping : s.shopping.filter((x) => x !== id) }),
  addToBar: (ids: string[]) => (s: AppState): AppState => ({ ...s, bar: [...new Set([...s.bar, ...ids])], shopping: s.shopping.filter((x) => !ids.includes(x)) }),
  removeFromBar: (ids: string[]) => (s: AppState): AppState => ({ ...s, bar: s.bar.filter((x) => !ids.includes(x)) }),
  addCustom: (item: CustomIngredient) => (s: AppState): AppState => ({ ...s, custom: [...s.custom.filter((c) => c.id !== item.id), item], bar: [...new Set([...s.bar, item.id])] }),
  removeCustom: (id: string) => (s: AppState): AppState => ({ ...s, custom: s.custom.filter((c) => c.id !== id), bar: s.bar.filter((x) => x !== id), shopping: s.shopping.filter((x) => x !== id) }),
  toggleShopping: (id: string) => (s: AppState): AppState => ({ ...s, shopping: toggle(s.shopping, id) }),
  clearShopping: () => (s: AppState): AppState => ({ ...s, shopping: [] }),
  setUnits: (units: AppState['units']) => (s: AppState): AppState => ({ ...s, units }),
  finishOnboarding: () => (s: AppState): AppState => ({ ...s, onboarded: true }),
  toggleFavorite: (id: string) => (s: AppState): AppState => ({ ...s, favorites: toggle(s.favorites, id) }),
  toggleWantToTry: (id: string) => (s: AppState): AppState => ({ ...s, wantToTry: toggle(s.wantToTry, id) }),
  /** Making a drink you wanted to try takes it off that list. */
  logMade: (id: string, at: string) => (s: AppState): AppState => ({ ...s, made: [{ id, at }, ...s.made], wantToTry: s.wantToTry.filter((x) => x !== id) }),
  removeMade: (id: string, at: string) => (s: AppState): AppState => ({ ...s, made: s.made.filter((m) => !(m.id === id && m.at === at)) }),
  setRating: (id: string, rating: number | undefined) => (s: AppState): AppState => ({ ...s, notes: prune({ ...s.notes, [id]: { ...s.notes[id], rating } }) }),
  setNote: (id: string, text: string) => (s: AppState): AppState => ({ ...s, notes: prune({ ...s.notes, [id]: { ...s.notes[id], text: text.trim() ? text : undefined } }) }),
  setAdjustment: (id: string, lineIndex: number, amount: number | null) => (s: AppState): AppState => {
    const mine = { ...s.adjustments[id] };
    if (amount === null) delete mine[lineIndex];
    else mine[lineIndex] = amount;
    const adjustments = { ...s.adjustments, [id]: mine };
    if (Object.keys(mine).length === 0) delete adjustments[id];
    return { ...s, adjustments };
  },
  clearAdjustments: (id: string) => (s: AppState): AppState => {
    const adjustments = { ...s.adjustments };
    delete adjustments[id];
    return { ...s, adjustments };
  },
  /** Adds a recipe, or replaces the saved one with the same id where it stands. */
  saveRecipe: (recipe: MyRecipe) => (s: AppState): AppState => ({
    ...s,
    recipes: s.recipes.some((r) => r.id === recipe.id) ? s.recipes.map((r) => (r.id === recipe.id ? recipe : r)) : [...s.recipes, recipe],
  }),
  deleteRecipe: (id: string) => (s: AppState): AppState => (s.recipes.some((r) => r.id === id) ? { ...s, recipes: s.recipes.filter((r) => r.id !== id) } : s),
  replaceAll: (next: AppState) => (): AppState => next,
};

function prune(notes: AppState['notes']): AppState['notes'] {
  return Object.fromEntries(Object.entries(notes).filter(([, n]) => n.rating !== undefined || n.text !== undefined));
}
