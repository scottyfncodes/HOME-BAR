/**
 * Search and filtering over the library.
 *
 * One structured `Query` drives Make's filters, Explore's search and the collections.
 * It is also the seam for a future conversational bartender: a language model would
 * only have to turn a sentence into a `Query` (and a bar into `owned`), and everything
 * it answered would come from this function over the same validated library.
 */
import { fromOldBooks } from './collections.ts';
import { BASES, ingredient, type BaseId } from './ingredients.ts';
import type { Cocktail, Era, Family, Flavor, Glass, Method, Strength } from './schema.ts';

export interface Query {
  text?: string;
  base?: BaseId;
  flavor?: Flavor;
  family?: Family;
  method?: Method;
  glass?: Glass;
  strength?: Strength;
  difficulty?: 1 | 2 | 3;
  era?: Era;
  /** Only drinks whose recipe names this ingredient (or a family it belongs to). */
  ingredient?: string;
}

export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const STRENGTH_WORDS: Record<Strength, string> = {
  'alcohol-free': 'alcohol free non alcoholic nonalcoholic mocktail virgin zero proof spirit free',
  low: 'low alcohol light session',
  medium: '',
  strong: 'strong stiff',
};

export const FAMILY_NAMES: Record<Family, string> = {
  'old-fashioned': 'Old Fashioneds', manhattan: 'Manhattans', martini: 'Martinis', negroni: 'Negronis', sour: 'Sours',
  daisy: 'Daisies', collins: 'Collinses', fizz: 'Fizzes', highball: 'Highballs', mule: 'Mules', spritz: 'Spritzes',
  sparkling: 'Sparkling', tiki: 'Tiki', flip: 'Flips', cream: 'Cream drinks', julep: 'Juleps', smash: 'Smashes',
  swizzle: 'Swizzles', toddy: 'Hot drinks', duo: 'Two-bottle drinks', savory: 'Savory', punch: 'Punches', shot: 'Shots',
};

export const GLASS_NAMES: Record<Glass, string> = {
  coupe: 'Coupe', martini: 'Martini glass', 'nick-and-nora': 'Nick & Nora', rocks: 'Rocks glass', highball: 'Highball',
  flute: 'Flute', wine: 'Wine glass', mug: 'Mug', 'copper-mug': 'Copper mug', julep: 'Julep cup', hurricane: 'Hurricane glass',
  tiki: 'Tiki mug', shot: 'Shot glass', pint: 'Pint glass',
};

interface Doc {
  name: string;
  nameWords: string[];
  aka: string[];
  ingredients: string[];
  tags: string[];
}

const docs = new WeakMap<Cocktail, Doc>();

function docFor(c: Cocktail): Doc {
  let doc = docs.get(c);
  if (!doc) {
    const words = (parts: (string | undefined)[]) => [...new Set(normalize(parts.filter(Boolean).join(' ')).split(' ').filter(Boolean))];
    const base = BASES.find((b) => b.id === c.base)?.name;
    doc = {
      name: normalize(c.name),
      nameWords: words([c.name]),
      aka: words(c.aka ?? []),
      ingredients: words(c.lines.flatMap((l) => { const d = ingredient(l.ingredient); return [d.name, l.as, ...(d.aliases ?? [])]; })),
      tags: words([
        base, ...c.flavors, FAMILY_NAMES[c.family], c.family, GLASS_NAMES[c.glass], c.method, c.era, STRENGTH_WORDS[c.strength], ...(c.occasions ?? []),
        // Where the recipe comes from, when that is something people look for.
        c.via === 'original' ? 'home bar original house' : undefined,
        fromOldBooks(c) ? `old books ${c.source.name}` : undefined,
      ]),
    };
    docs.set(c, doc);
  }
  return doc;
}

/** 0 means "does not match". Every word of the query has to land somewhere. */
function score(c: Cocktail, text: string): number {
  const doc = docFor(c);
  const tokens = text.split(' ').filter((t) => t.length > 1 || /\d/.test(t));
  if (tokens.length === 0) return 1;
  let total = doc.name.startsWith(text) ? 100 : 0;
  for (const token of tokens) {
    const starts = (list: string[]) => list.some((w) => w.startsWith(token));
    if (starts(doc.nameWords)) total += 40;
    else if (starts(doc.aka)) total += 30;
    else if (starts(doc.ingredients)) total += 12;
    else if (starts(doc.tags)) total += 8;
    else return 0;
  }
  return total;
}

function wants(c: Cocktail, id: string): boolean {
  return c.lines.some((l) => {
    if (l.ingredient === id) return true;
    let parent = ingredient(l.ingredient).parent;
    while (parent) {
      if (parent === id) return true;
      parent = ingredient(parent).parent;
    }
    // A line that names the family ("gin") is a use of each of its kinds.
    let up = ingredient(id).parent;
    while (up) {
      if (up === l.ingredient) return true;
      up = ingredient(up).parent;
    }
    return false;
  });
}

export function search(library: readonly Cocktail[], query: Query): Cocktail[] {
  const text = query.text ? normalize(query.text) : '';
  const hits: { c: Cocktail; s: number }[] = [];
  for (const c of library) {
    if (query.base && c.base !== query.base) continue;
    if (query.flavor && !c.flavors.includes(query.flavor)) continue;
    if (query.family && c.family !== query.family) continue;
    if (query.method && c.method !== query.method) continue;
    if (query.glass && c.glass !== query.glass) continue;
    if (query.strength && c.strength !== query.strength) continue;
    if (query.difficulty && c.difficulty !== query.difficulty) continue;
    if (query.era && c.era !== query.era) continue;
    if (query.ingredient && !wants(c, query.ingredient)) continue;
    const s = text ? score(c, text) : 1;
    if (s > 0) hits.push({ c, s });
  }
  return hits.sort((a, b) => b.s - a.s || a.c.name.localeCompare(b.c.name)).map((h) => h.c);
}
