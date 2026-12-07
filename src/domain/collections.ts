/**
 * Curated collections. All but one are rules over the library's own data, so a newly
 * added recipe lands where it belongs without anyone editing a list.
 */
import { perServing } from './batching.ts';
import { abvOf } from './ingredients.ts';
import type { Cocktail } from './schema.ts';
import { alcoholMl, lineVolume } from './strength.ts';

export interface Collection {
  id: string;
  name: string;
  blurb: string;
  /** A longer note for the collection's own page: what belongs here and why. */
  about?: string;
  has(c: Cocktail): boolean;
  /** Headed groups within the collection, in order; every member falls in exactly one. */
  sections?: { title: string; has(c: Cocktail): boolean }[];
}

/** Recipes taken as printed from the public-domain bar books on the Internet Archive. */
export function fromOldBooks(c: Cocktail): boolean {
  return c.via === 'manual' && (c.source.url?.startsWith('https://archive.org/') ?? false);
}

/** % ABV from which a bottle counts as spirit, Cointreau and Chartreuse included. */
const SPIRIT_STRENGTH = 30;
/** Half a measure: the most spirit-strength liquor a "low" drink may carry. */
const HALF_MEASURE_ML = 15;

/** One US standard drink (14 g of alcohol): the most pure alcohol a "low" drink may carry. */
export const LIGHT_ALCOHOL_ML = 17.7;

/**
 * Light by what is in it, not by how much ice melts into it: no more than one standard
 * drink of alcohol, no full measure of spirit, and not a shot.
 */
export function isLight(c: Cocktail): boolean {
  if (c.strength === 'alcohol-free') return true;
  if (c.family === 'shot') return false;
  const lines = perServing(c).filter((l) => !l.optional);
  // Everything at spirit strength (30% and up, strong liqueurs included), added together.
  const spiritMl = lines.filter((l) => abvOf(l.ingredient) >= SPIRIT_STRENGTH).reduce((sum, l) => sum + lineVolume(l), 0);
  return spiritMl <= HALF_MEASURE_ML && alcoholMl(lines) <= LIGHT_ALCOHOL_ML;
}

/** The short shelf: the drinks every other drink is measured against. */
const CANON = new Set([
  'old-fashioned', 'manhattan', 'martini', 'negroni', 'daiquiri', 'margarita', 'whiskey-sour', 'sidecar', 'tom-collins',
  'mojito', 'mint-julep', 'sazerac', 'americano', 'french-75', 'gimlet', 'martinez', 'aviation', 'last-word',
  'corpse-reviver-2', 'clover-club', 'bees-knees', 'boulevardier', 'mai-tai', 'pisco-sour', 'bloody-mary', 'moscow-mule',
  'gin-fizz', 'white-lady', 'rob-roy', 'vieux-carre', 'champagne-cocktail', 'caipirinha',
]);

const required = (c: Cocktail) => c.lines.filter((l) => !l.optional).length;

export const COLLECTIONS: readonly Collection[] = [
  { id: 'classics', name: 'The Classics', blurb: 'The short shelf every other drink is measured against.', has: (c) => CANON.has(c.id) },
  { id: 'refreshing', name: 'Refreshing', blurb: 'Tall, cold and easy to finish.', has: (c) => c.flavors.includes('refreshing') },
  { id: 'spirit-forward', name: 'Spirit Forward', blurb: 'Stirred, strong and unhurried.', has: (c) => c.strength === 'strong' && c.flavors.includes('boozy') },
  { id: 'bitter-and-bold', name: 'Bitter & Bold', blurb: 'For when sweet will not do.', has: (c) => c.flavors.includes('bitter') },
  { id: 'tropical', name: 'Tropical', blurb: 'Rum, fruit and a little theater.', has: (c) => c.family === 'tiki' || c.flavors.includes('tropical') },
  { id: 'after-dinner', name: 'After Dinner', blurb: 'Something to sit with once the plates are cleared.', has: (c) => c.occasions?.includes('after-dinner') ?? false },
  { id: 'three-ingredients', name: 'Easy Three-Ingredient Cocktails', blurb: 'Three things, one glass, no excuses.', has: (c) => required(c) <= 3 && c.difficulty <= 2 && c.strength !== 'alcohol-free' },
  {
    id: 'low-and-no',
    name: 'Low & No',
    blurb: 'Nothing alcoholic, or light drinks built on wine, beer, aperitifs and liqueurs.',
    about: 'Drinks with no alcohol at all, then light ones built on wine, beer, vermouth, sherry, amaro or a liqueur: never a full measure of spirit, and no more than one standard drink of alcohol in the glass.',
    has: isLight,
    sections: [
      { title: 'No alcohol', has: (c) => c.strength === 'alcohol-free' },
      { title: 'Low alcohol', has: (c) => c.strength !== 'alcohol-free' },
    ],
  },
  {
    id: 'forgotten-classics',
    name: 'Forgotten Classics',
    blurb: 'Old drinks that slipped out of fashion, as bartenders pour them today.',
    about: 'Recipes with a real past that fell out of everyday use and have been brought back, in the specifications working bartenders use now. The versions printed in the old books have a shelf of their own.',
    has: (c) => c.era === 'forgotten-classic' && !fromOldBooks(c),
  },
  {
    id: 'old-books',
    name: 'From the Old Books',
    blurb: 'Recipes as printed between 1862 and 1930.',
    about: 'Taken as written from four public-domain bar books: Jerry Thomas (1862), Hugo Ensslin (1917), Harry MacElhone (1923) and Harry Craddock\'s Savoy Cocktail Book (1930). Old measures are turned into millilitres, and each recipe page says how.',
    has: fromOldBooks,
  },
];

/** Collections that were renamed or folded into another keep their old addresses. */
const MOVED: Record<string, string> = { 'alcohol-free': 'low-and-no' };

export function collection(id: string): Collection | undefined {
  return COLLECTIONS.find((c) => c.id === (MOVED[id] ?? id));
}

/** The collections a drink belongs to, in the order Explore lists them. */
export function collectionsOf(c: Cocktail): Collection[] {
  return COLLECTIONS.filter((col) => col.has(c));
}
