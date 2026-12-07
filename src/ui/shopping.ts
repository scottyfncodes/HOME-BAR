import { ingredient, isStockable } from '../domain/ingredients.ts';

/**
 * What to actually buy for a recipe line: a family ("gin") becomes its usual bottle,
 * something prepared (lime juice) becomes what it is prepared from.
 */
export function toBuy(id: string): string[] {
  const def = ingredient(id);
  if (isStockable(def)) return [id];
  if (def.family && def.usual) return [def.usual];
  if (def.from) return [...new Set(def.from.all.flatMap(toBuy))];
  return [];
}
