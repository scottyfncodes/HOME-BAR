/**
 * Everything a person tells Home Bar, as one versioned, validated document.
 * It lives in the browser (see store.ts). There is no account and no server.
 */
import { z } from 'zod';
import { CATEGORIES, hasIngredient, ingredient, isStockable } from '../domain/ingredients.ts';
import { myRecipeSchema } from '../domain/myRecipes.ts';

// The site's content policy forbids eval; without this zod probes for it on every load.
z.config({ jitless: true });

const categoryIds = CATEGORIES.map((c) => c.id) as [string, ...string[]];

export const customIngredientSchema = z.object({
  /** Always prefixed "custom-", so it can never collide with the taxonomy. */
  id: z.string().regex(/^custom-[a-z0-9-]+$/),
  name: z.string().min(1).max(60),
  category: z.enum(categoryIds),
  /** The taxonomy ingredient this bottle should be treated as when matching recipes. */
  countsAs: z.string().optional(),
});
export type CustomIngredient = z.infer<typeof customIngredientSchema>;

/**
 * Version 2 added `recipes`. Loose, so fields written by a newer Home Bar survive a round trip
 * through this one instead of being stripped.
 */
export const stateSchema = z.looseObject({
  version: z.literal(2),
  onboarded: z.boolean(),
  /** Ingredient ids on the shelf: taxonomy ids and custom ids. */
  bar: z.array(z.string()),
  custom: z.array(customIngredientSchema),
  shopping: z.array(z.string()),
  units: z.enum(['oz', 'ml']),
  favorites: z.array(z.string()),
  wantToTry: z.array(z.string()),
  /** Newest first. */
  made: z.array(z.object({ id: z.string(), at: z.string() })),
  notes: z.record(z.string(), z.object({ rating: z.number().int().min(1).max(5).optional(), text: z.string().max(2000).optional() })),
  /** Personal measures: cocktail id -> line index -> amount, in the line's own unit. The recipe itself is never changed. */
  adjustments: z.record(z.string(), z.record(z.string(), z.number().positive())),
  /** My Recipes: the person's own drinks. Never part of the library. */
  recipes: z.array(myRecipeSchema).refine((list) => new Set(list.map((r) => r.id)).size === list.length, { message: 'two recipes share an id' }),
});
export type AppState = z.infer<typeof stateSchema>;

export function initialState(units: AppState['units'] = 'oz'): AppState {
  return { version: 2, onboarded: false, bar: [], custom: [], shopping: [], units, favorites: [], wantToTry: [], made: [], notes: {}, adjustments: {}, recipes: [] };
}

/**
 * Bring data saved by an earlier version up to this one. Each step only adds what the
 * newer version expects; nothing already there is changed or dropped.
 */
export function migrate(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return raw;
  const doc = raw as Record<string, unknown>;
  if (doc.version === 1) return { ...doc, version: 2, recipes: doc.recipes ?? [] };
  return raw;
}

/** Parse stored or imported data. Ids that are not something a shelf can hold are dropped rather than trusted. */
export function parseState(raw: unknown): AppState {
  const state = stateSchema.parse(migrate(raw));
  const custom = new Map(state.custom.map((c) => [c.id, c]));
  const known = (id: string) => (hasIngredient(id) ? isStockable(ingredient(id)) : custom.has(id));
  return {
    ...state,
    custom: state.custom.map((c) => (c.countsAs && !hasIngredient(c.countsAs) ? { ...c, countsAs: undefined } : c)),
    bar: [...new Set(state.bar.filter(known))],
    shopping: [...new Set(state.shopping.filter(known))],
    favorites: [...new Set(state.favorites)],
    wantToTry: [...new Set(state.wantToTry)],
  };
}

const ownedCache = new WeakMap<AppState, string[]>();

/** The bar in the matcher's terms: taxonomy ids only, with custom bottles standing in for what they count as. */
export function ownedIngredients(state: AppState): string[] {
  let owned = ownedCache.get(state);
  if (!owned) {
    const custom = new Map(state.custom.map((c) => [c.id, c]));
    owned = [...new Set(state.bar.flatMap((id) => (hasIngredient(id) ? [id] : custom.get(id)?.countsAs ? [custom.get(id)!.countsAs!] : [])))];
    ownedCache.set(state, owned);
  }
  return owned;
}
