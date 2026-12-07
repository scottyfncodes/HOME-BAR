/**
 * Serving more than one: what to mix ahead, what to hold back, and how much water
 * stands in for the ice the drink would have met in a shaker or mixing glass.
 */
import { ingredient } from './ingredients.ts';
import type { Cocktail, Line } from './schema.ts';
import { dilutionShare, lineVolume } from './strength.ts';

export interface BatchPlan {
  /** Ingredients to combine ahead of time. */
  ahead: string[];
  /** Ingredients added to each glass at the last moment. */
  perGlass: string[];
  /** Water to add to the batch in place of shaking or stirring, in ml. 0 when it does not apply. */
  waterMl: number;
  /** How much of the finished batch to pour per glass, in ml. */
  pourMl: number;
  notes: string[];
}

const FRESH_CITRUS = new Set(['lemon-juice', 'lime-juice', 'orange-juice', 'grapefruit-juice']);
const FOAMERS = new Set(['egg-white', 'aquafaba', 'egg']);
const DAIRY = new Set(['cream', 'milk']);
/** Things that are muddled or dropped in whole, and so belong in the glass, fresh. */
const FRESH = new Set(['herbs', 'juices']);

/** How many people a recipe's measures serve: more than one for a bowl or a jug. */
export function servesOf(recipe: Pick<Cocktail, 'serves'>): number {
  return recipe.serves ?? 1;
}

/** The multiplier that turns a recipe's measures into `servings` servings. */
export function servingScale(recipe: Pick<Cocktail, 'serves'>, servings: number): number {
  return servings / servesOf(recipe);
}

/** The recipe's lines for a single serving. */
export function perServing(recipe: Pick<Cocktail, 'serves' | 'lines'>): Line[] {
  const n = servesOf(recipe);
  if (n === 1) return recipe.lines;
  return recipe.lines.map((l) => ({ ...l, amount: l.amount === undefined ? undefined : l.amount / n, max: l.max === undefined ? undefined : l.max / n }));
}

/** Guidance from four servings up; below that, making them one or two at a time is the better advice. */
export const BATCH_FROM = 4;

export function batchPlan(recipe: Cocktail, servings: number): BatchPlan | null {
  // A bowl or jug recipe already says how to make its own servings at once.
  if (servings < BATCH_FROM || servings <= servesOf(recipe)) return null;
  const required = perServing(recipe).filter((l) => !l.optional);
  const notes: string[] = [];

  if (recipe.method === 'layered') {
    return { ahead: [], perGlass: required.map((l) => l.ingredient), waterMl: 0, pourMl: 0, notes: ['Layered drinks are built one glass at a time; set out the bottles in pouring order.'] };
  }
  if (recipe.method === 'blended') {
    return { ahead: required.map((l) => l.ingredient), perGlass: [], waterMl: 0, pourMl: 0, notes: ['Blend in rounds your blender can handle, usually two or three servings, and serve each round at once.'] };
  }

  const fizzy = required.filter((l) => ingredient(l.ingredient).carbonated);
  const foamers = required.filter((l) => FOAMERS.has(l.ingredient));
  // Counted and free-text lines (a sugar cube, a salt rim, a sprig) and rinses are done glass by glass.
  const byGlass = required.filter((l) => !foamers.includes(l) && !fizzy.includes(l) && (l.unit === 'count' || l.unit === 'text' || l.unit === 'rinse'));
  const muddled = byGlass.filter((l) => l.ingredient !== 'salt' && FRESH.has(ingredient(l.ingredient).category));
  const still = required.filter((l) => !fizzy.includes(l) && !foamers.includes(l) && !byGlass.includes(l));

  const stillMl = still.reduce((sum, l) => sum + lineVolume(l), 0) * servings;
  const hot = recipe.family === 'toddy' || recipe.glass === 'mug';
  // Only drinks that are shaken or stirred and then strained need their ice melt replaced.
  const share = hot || recipe.method === 'built' || recipe.method === 'swizzled' ? 0 : dilutionShare(recipe.method, recipe.ice);
  const waterMl = Math.round((stillMl * share) / 5) * 5;
  const pourMl = Math.round(((stillMl + waterMl) / servings) / 5) * 5;

  if (waterMl > 0) {
    notes.push(`The cold water stands in for the ice melt of ${recipe.method === 'shaken' ? 'shaking' : 'stirring'}. Chill the batch for at least two hours, then pour without ice in the shaker.`);
  } else if (recipe.method === 'built' || recipe.method === 'swizzled') {
    notes.push('Mix the still ingredients in a jug and keep it cold; the ice in each glass does the diluting.');
  }
  if (hot) notes.push('Keep the batch hot in a pan or a flask rather than reheating it; add the spirit off the heat.');
  if (fizzy.length) notes.push('Anything sparkling goes into each glass at the last moment, never into the batch, or it goes flat.');
  if (still.some((l) => FRESH_CITRUS.has(l.ingredient))) notes.push('Fresh citrus fades: squeeze it the same day and mix the batch no more than four hours ahead.');
  if (foamers.length) {
    const egg = foamers[0]!.ingredient === 'egg' ? (foamers[0]!.label === 'yolk' ? 'egg yolk' : 'whole egg') : ingredient(foamers[0]!.ingredient).name.toLowerCase();
    notes.push(`${egg[0]!.toUpperCase()}${egg.slice(1)} does not batch. Shake each serving with its share of the batch and fresh ${egg}${egg === 'egg white' || egg === 'aquafaba' ? ', or leave it out' : ''}.`);
  }
  if (still.some((l) => DAIRY.has(l.ingredient))) notes.push('Cream can split when it sits with citrus or spirit: add it just before serving and shake those servings briefly.');
  if (muddled.length) notes.push('Muddle fresh herbs and fruit in each glass (or in the jug just before serving) so they stay bright.');
  if (recipe.method === 'shaken' && !foamers.length && waterMl > 0) notes.push('For the texture of a shaken drink, give each pour a few seconds in a shaker with one or two ice cubes.');

  return {
    ahead: still.map((l) => l.ingredient),
    perGlass: [...byGlass, ...foamers, ...fizzy].map((l) => l.ingredient),
    waterMl,
    pourMl,
    notes,
  };
}

/** A person's own measures laid over the recipe's; the recipe itself is never changed. */
export function withAdjustments(c: Cocktail, mine: Record<string, number> | undefined): Line[] {
  if (!mine) return c.lines;
  return c.lines.map((l, i) => (mine[i] === undefined ? l : { ...l, amount: mine[i], max: undefined }));
}
