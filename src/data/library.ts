/**
 * The cocktail library as the app sees it. cocktails.json is generated and validated
 * by scripts/build-data.ts (which runs before every build), so it is trusted here.
 */
import type { Cocktail } from '../domain/schema.ts';
import raw from './cocktails.json';

export const LIBRARY = raw as unknown as readonly Cocktail[];

const byId = new Map(LIBRARY.map((c) => [c.id, c]));

export function cocktail(id: string | undefined): Cocktail | undefined {
  return id === undefined ? undefined : byId.get(id);
}
