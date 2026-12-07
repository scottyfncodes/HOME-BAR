/**
 * Serving more than one: what to mix ahead, what to hold back, and how much water
 * stands in for the ice the drink would have met in a shaker or mixing glass.
 */
import { ingredient } from './ingredients.ts';
import type { Cocktail } from './schema.ts';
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

/** Guidance from four servings up; below that, making them one or two at a time is the better advice. */
export const BATCH_FROM = 4;

export function batchPlan(recipe: Cocktail, servings: number): BatchPlan | null {
  if (servings < BATCH_FROM) return null;
  const required = recipe.lines.filter((l) => !l.optional);
  const notes: string[] = [];

  if (recipe.method === 'layered') {
    return { ahead: [], perGlass: required.map((l) => l.ingredient), waterMl: 0, pourMl: 0, notes: ['Layered drinks are built one glass at a time; set out the bottles in pouring order.'] };
  }
  if (recipe.method === 'blended') {
    return { ahead: required.map((l) => l.ingredient), perGlass: [], waterMl: 0, pourMl: 0, notes: ['Blend in rounds your blender can handle, usually two or three servings, and serve each round at once.'] };
  }

  const fizzy = required.filter((l) => ingredient(l.ingredient).carbonated);
  const foamers = required.filter((l) => FOAMERS.has(l.ingredient));
  const muddled = required.filter((l) => l.unit === 'count' || l.unit === 'text');
  const still = required.filter((l) => !fizzy.includes(l) && !foamers.includes(l) && !muddled.includes(l));

  const stillMl = still.reduce((sum, l) => sum + lineVolume(l), 0) * servings;
  const hot = recipe.family === 'toddy' || recipe.glass === 'mug';
  // Only drinks that are shaken or stirred and then strained need their ice melt replaced.
  const share = hot || recipe.method === 'built' || recipe.method === 'swizzled' ? 0 : dilutionShare(recipe.method, recipe.ice);
  const waterMl = Math.round((stillMl * share) / 5) * 5;
  const pourMl = Math.round(((stillMl + waterMl) / servings) / 5) * 5;

  if (waterMl > 0) {
    notes.push(`Stir in ${waterMl} ml of cold water: it stands in for the ice melt of ${recipe.method === 'shaken' ? 'shaking' : 'stirring'}. Chill the batch for at least two hours, then pour without ice in the shaker.`);
  } else if (recipe.method === 'built' || recipe.method === 'swizzled') {
    notes.push('Mix the still ingredients in a jug and keep it cold; the ice in each glass does the diluting.');
  }
  if (hot) notes.push('Keep the batch hot in a pan or a flask rather than reheating it; add the spirit off the heat.');
  if (fizzy.length) notes.push('Anything sparkling goes into each glass at the last moment, never into the batch, or it goes flat.');
  if (still.some((l) => FRESH_CITRUS.has(l.ingredient))) notes.push('Fresh citrus fades: squeeze it the same day and mix the batch no more than four hours ahead.');
  if (foamers.length) notes.push('Egg white does not batch. Shake each serving with its share of the batch and a fresh white, or leave it out.');
  if (still.some((l) => DAIRY.has(l.ingredient))) notes.push('Cream can split when it sits with citrus or spirit: add it just before serving and shake those servings briefly.');
  if (muddled.length) notes.push('Muddle fresh herbs and fruit in each glass (or in the jug just before serving) so they stay bright.');
  if (recipe.method === 'shaken' && !foamers.length && waterMl > 0) notes.push('For the texture of a shaken drink, give each pour a few seconds in a shaker with one or two ice cubes.');

  return {
    ahead: still.map((l) => l.ingredient),
    perGlass: [...muddled, ...foamers, ...fizzy].map((l) => l.ingredient),
    waterMl,
    pourMl,
    notes,
  };
}
