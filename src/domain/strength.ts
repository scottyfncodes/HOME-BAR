/**
 * How strong a drink is as served: an estimate from the recipe's own measures, the
 * typical strength of each ingredient and the water that shaking, stirring or
 * building over ice adds. It is a guide for comparing drinks, not a lab figure.
 */
import { abvOf, baseOf, ingredient, type BaseId } from './ingredients.ts';
import type { Ice, Line, Method, Strength } from './schema.ts';

/** Millilitres a line contributes to the glass. Unmeasured top-ups use a typical pour. */
export function lineVolume(line: Line): number {
  const n = line.amount ?? 1;
  switch (line.unit) {
    case 'ml': return n;
    case 'top': return line.amount ?? 90;
    case 'dash': return n * 0.9;
    case 'drop': return n * 0.05;
    case 'barspoon':
    case 'tsp': return n * 5;
    case 'splash': return 10;
    case 'float': return line.amount ?? 15;
    case 'rinse': return 1;
    case 'count': return line.ingredient === 'egg' ? n * (line.label === 'yolk' ? 18 : 50) : 0;
    case 'pinch':
    case 'text': return 0;
  }
}

/** Millilitres of pure alcohol in the required lines. */
export function alcoholMl(lines: Line[]): number {
  return lines.filter((l) => !l.optional).reduce((sum, l) => sum + (lineVolume(l) * abvOf(l.ingredient)) / 100, 0);
}

/** Water added by the ice, as a share of what went in before any carbonated top-up. */
const DILUTION: Record<Method, number> = { shaken: 0.25, stirred: 0.2, built: 0.1, swizzled: 0.25, blended: 0.6, layered: 0 };

export function dilutionShare(method: Method, ice: Ice): number {
  if (method === 'built' && ice === 'none') return 0;
  return DILUTION[method];
}

export interface StrengthEstimate {
  /** % ABV as served. */
  abv: number;
  strength: Strength;
  /** The spirit group that contributes the most alcohol, if any. */
  base: BaseId | null;
}

export function estimateStrength(lines: Line[], method: Method, ice: Ice): StrengthEstimate {
  const required = lines.filter((l) => !l.optional);
  let alcohol = 0;
  let still = 0;
  let fizzy = 0;
  const byBase = new Map<BaseId, number>();
  for (const line of required) {
    const volume = lineVolume(line);
    const pure = (volume * abvOf(line.ingredient)) / 100;
    alcohol += pure;
    if (ingredient(line.ingredient).carbonated) fizzy += volume;
    else still += volume;
    const base = baseOf(line.ingredient);
    if (base && pure > 0) byBase.set(base, (byBase.get(base) ?? 0) + pure);
  }
  const total = still * (1 + dilutionShare(method, ice)) + fizzy;
  const abv = total > 0 ? Math.round((alcohol / total) * 1000) / 10 : 0;
  const alcoholFree = required.every((l) => abvOf(l.ingredient) === 0);
  const strength: Strength = alcoholFree ? 'alcohol-free' : abv < 9 ? 'low' : abv < 20 ? 'medium' : 'strong';
  const base = [...byBase.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { abv, strength, base };
}
