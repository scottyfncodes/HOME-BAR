/** The words the interface uses for recipe data, in one place. */
import { ingredient } from '../domain/ingredients.ts';
import type { CocktailMatch } from '../domain/matching.ts';
import type { Cocktail, Era, Flavor, Ice, Method, Strength } from '../domain/schema.ts';

export const METHOD_NAMES: Record<Method, string> = { shaken: 'Shaken', stirred: 'Stirred', built: 'Built', blended: 'Blended', swizzled: 'Swizzled', layered: 'Layered' };
export const METHOD_LONG: Record<Method, string> = { shaken: 'Shaken', stirred: 'Stirred', built: 'Built in the glass', blended: 'Blended', swizzled: 'Swizzled', layered: 'Layered' };
export const ICE_NAMES: Record<Ice, string> = { none: 'No ice', cubes: 'Ice cubes', 'large-cube': 'One large cube', crushed: 'Crushed ice', blended: 'Blended with ice' };
export const DIFFICULTY_NAMES: Record<1 | 2 | 3, string> = { 1: 'Easy', 2: 'A little technique', 3: 'Takes practice' };
export const STRENGTH_NAMES: Record<Strength, string> = { 'alcohol-free': 'Alcohol-free', low: 'Low alcohol', medium: 'Medium strength', strong: 'Strong' };
export const ERA_NAMES: Record<Era, string> = { classic: 'Classic', 'forgotten-classic': 'Forgotten classic', 'modern-classic': 'Modern classic', contemporary: 'Contemporary' };
export const flavorName = (f: Flavor) => f[0]!.toUpperCase() + f.slice(1);

/** First words that keep their capital in the middle of a sentence. */
const PROPER = new Set([
  'London', 'Old', 'Irish', 'Jamaican', 'Demerara', 'Cognac', 'Campari', 'Aperol', 'Cynar', 'Fernet', 'Amaro', 'Suze', 'Bénédictine',
  'Drambuie', 'Galliano', 'Licor', 'Pimm\'s', 'Amer', 'Lillet', 'Cocchi', 'Angostura', 'Peychaud\'s', 'Worcestershire', 'Clamato',
]);

/** "Sweet vermouth" -> "sweet vermouth", "Campari" stays. */
export function inSentence(name: string): string {
  const first = name.split(' ')[0]!;
  return PROPER.has(first) ? name : name[0]!.toLowerCase() + name.slice(1);
}

export const nameOf = (id: string) => ingredient(id).name;
export const lower = (id: string) => inSentence(nameOf(id));

/** "a, b and c" */
export function listOf(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

const cap = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** "Gin, Campari, sweet vermouth": the required ingredients, as an index line. */
export function ingredientLine(c: Cocktail): string {
  const names = [...new Set(c.lines.filter((l) => !l.optional).map((l) => lower(l.ingredient)))];
  return cap(names.join(', '));
}

export function needsLine(m: CocktailMatch): string {
  return `Needs ${listOf([...new Set(m.missing)].map(lower))}`;
}

export function swapLine(m: CocktailMatch): string {
  const first = m.swaps[0];
  if (!first) return '';
  const text = `${cap(listOf(first.using.map(lower)))} in place of ${lower(first.want)}`;
  return m.swaps.length > 1 ? `${text}, and ${m.swaps.length - 1} more` : text;
}

export function statusLabel(m: CocktailMatch): string {
  switch (m.bucket) {
    case 'ready': return 'Ready';
    case 'twist': return 'Twist';
    default: return `${m.missing.length} missing`;
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "7 Dec 2026" (the year is dropped for the stamp). */
export function dayOf(iso: string, withYear = true): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ''}`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
