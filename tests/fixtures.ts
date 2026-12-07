import { cocktailSchema, type Cocktail, type Line } from '../src/domain/schema.ts';
import { estimateStrength } from '../src/domain/strength.ts';

/** A minimal valid cocktail for engine tests: only the parts the engine reads vary. */
export function drink(id: string, lines: Line[], over: Partial<Cocktail> = {}): Cocktail {
  const method = over.method ?? 'shaken';
  const ice = over.ice ?? 'none';
  return cocktailSchema.parse({
    id,
    name: id.replace(/(^|-)([a-z])/g, (_m, sep: string, ch: string) => (sep ? ' ' : '') + ch.toUpperCase()),
    source: { name: 'Test', url: null },
    via: 'manual',
    lines,
    description: 'A fixture drink used only by the engine tests, nothing more.',
    steps: ['Combine everything and serve it cold.'],
    glass: 'coupe',
    ice,
    method,
    family: 'sour',
    flavors: ['bright', 'sweet'],
    era: 'classic',
    difficulty: 1,
    minutes: 3,
    garnish: [],
    look: { color: '#ece4b4', body: 'cloudy', garnish: 'none' },
    ...estimateStrength(lines, method, ice),
    ...over,
  });
}

export const ml = (ingredient: string, amount: number, extra: Partial<Line> = {}): Line => ({ ingredient, amount, unit: 'ml', ...extra });

export const negroni = drink('negroni', [ml('gin', 30), ml('campari', 30), ml('sweet-vermouth', 30)], { method: 'built', ice: 'cubes', family: 'negroni', flavors: ['bitter', 'boozy'] });
export const boulevardier = drink('boulevardier', [ml('bourbon', 45), ml('campari', 30), ml('sweet-vermouth', 30)], { method: 'stirred', family: 'negroni', flavors: ['bitter', 'boozy'], riffOn: 'negroni' });
export const daiquiri = drink('daiquiri', [ml('white-rum', 60), ml('lime-juice', 20), { ingredient: 'sugar', amount: 2, unit: 'barspoon' }]);
export const sidecar = drink('sidecar', [ml('cognac', 50), ml('triple-sec', 20), ml('lemon-juice', 20)], { family: 'daisy' });
export const caipirinha = drink('caipirinha', [ml('cachaca', 60, { strict: true }), { ingredient: 'lime', amount: 1, unit: 'count', label: 'lime' }, { ingredient: 'sugar', amount: 4, unit: 'tsp' }], { method: 'built', ice: 'crushed' });
export const whiskeySour = drink('whiskey-sour', [ml('bourbon', 45), ml('lemon-juice', 25), ml('simple-syrup', 20), ml('egg-white', 15, { optional: true })]);
export const tuxedo = drink('tuxedo', [ml('old-tom-gin', 30), ml('dry-vermouth', 30), { ingredient: 'orange-bitters', amount: 3, unit: 'dash' }], { method: 'stirred', family: 'martini' });
export const frenchSeventyFive = drink('french-75', [ml('gin', 30), ml('lemon-juice', 15), ml('simple-syrup', 15), ml('sparkling-wine', 60, { as: 'Champagne' })], { family: 'sparkling', glass: 'flute' });
export const arnoldPalmer = drink('arnold-palmer', [ml('tea', 180), ml('lemonade', 60)], { method: 'built', ice: 'cubes', family: 'highball', glass: 'highball' });
export const paloma = drink('paloma', [ml('tequila-blanco', 45), ml('lime-juice', 15), ml('grapefruit-soda', 120), { ingredient: 'salt', amount: 1, unit: 'pinch' }], { method: 'built', ice: 'cubes', family: 'highball', glass: 'highball' });

export const LIBRARY = [negroni, boulevardier, daiquiri, sidecar, caipirinha, whiskeySour, tuxedo, frenchSeventyFive, arnoldPalmer, paloma];
