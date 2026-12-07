/**
 * Curated collections. All but one are rules over the library's own data, so a newly
 * added recipe lands where it belongs without anyone editing a list.
 */
import type { Cocktail } from './schema.ts';

export interface Collection {
  id: string;
  name: string;
  blurb: string;
  has(c: Cocktail): boolean;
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
  { id: 'alcohol-free', name: 'Alcohol-Free', blurb: 'Proper drinks with nothing alcoholic in them.', has: (c) => c.strength === 'alcohol-free' },
  { id: 'forgotten-classics', name: 'Forgotten Classics', blurb: 'Old recipes that deserve another round.', has: (c) => c.era === 'forgotten-classic' },
];

export function collection(id: string): Collection | undefined {
  return COLLECTIONS.find((c) => c.id === id);
}
