/**
 * Matching: what can be made from a bar, and exactly why.
 *
 * Deterministic and explainable by construction. A recipe line is satisfied only by:
 *   exact   the bar holds the ingredient the line names
 *   kind    the bar holds a declared kind of it (London dry for "gin")
 *   made    it can be prepared from things the bar holds (lime juice from limes)
 *   swap    a listed substitution applies (shown as a twist, never as the recipe)
 * Anything else is missing. There is no fuzzy or name-based matching anywhere.
 */
import { ingredient, kindsOf } from './ingredients.ts';
import type { Cocktail, Line } from './schema.ts';
import { substitutionsFor } from './substitutions.ts';

export type Have =
  | { how: 'exact' }
  /** A kind of what was asked for; `using` is the bottle on the shelf. */
  | { how: 'kind'; using: string }
  /** Prepared on the spot from `using`. */
  | { how: 'made'; using: string[]; recipe: string };

export type LineMatch =
  | ({ status: 'have' } & Have)
  | { status: 'swap'; using: string[]; note: string }
  | { status: 'missing' };

export type Bucket = 'ready' | 'twist' | 'almost' | 'out-of-reach';

export interface CocktailMatch {
  /** One entry per recipe line, in order. */
  lines: LineMatch[];
  /** One entry per garnish item; a garnish never holds a drink back. */
  garnish: ('have' | 'missing' | 'untracked')[];
  /** Required ingredients the bar lacks. */
  missing: string[];
  /** Required lines that are being stood in for. */
  swaps: { want: string; using: string[]; note: string }[];
  bucket: Bucket;
  /** Required lines covered, 0 to 1. */
  completeness: number;
}

export interface Matcher {
  have(id: string): Have | null;
  /** `taken` holds bottles already standing in for another line of the same recipe. */
  line(line: Line, recipe: Cocktail, taken?: ReadonlySet<string>): LineMatch;
  cocktail(recipe: Cocktail): CocktailMatch;
}

/**
 * `owned` holds taxonomy ingredient ids. A custom ingredient that "counts as" a
 * taxonomy ingredient should be passed as that ingredient's id.
 */
export function createMatcher(owned: Iterable<string>): Matcher {
  const bar = new Set(owned);
  const cache = new Map<string, Have | null>();

  function have(id: string): Have | null {
    const cached = cache.get(id);
    if (cached !== undefined) return cached;
    cache.set(id, null); // guards against a cycle in `from`
    const def = ingredient(id);
    let result: Have | null = null;
    if (def.always || bar.has(id)) result = { how: 'exact' };
    else {
      const kind = kindsOf(id).find((k) => bar.has(k));
      if (kind) result = { how: 'kind', using: kind };
      else if (def.from && def.from.all.every((part) => have(part))) result = { how: 'made', using: def.from.all, recipe: def.from.how };
    }
    cache.set(id, result);
    return result;
  }

  function line(l: Line, recipe: Cocktail, taken?: ReadonlySet<string>): LineMatch {
    const got = have(l.ingredient);
    if (got) return { status: 'have', ...got };
    if (!l.strict) {
      const elsewhere = new Set(recipe.lines.filter((other) => other !== l).map((other) => other.ingredient));
      const options = [
        ...(l.subs ?? []).map((s) => ({ use: [s.use], note: s.note ?? 'Named by the source as a stand-in.' })),
        ...substitutionsFor(l.ingredient),
      ];
      // Never stand in with something the recipe already calls for, or with a bottle already
      // standing in for another line: that changes the drink twice over.
      const option = options.find((o) => o.use.every((u) => have(u) && !elsewhere.has(u) && !taken?.has(u)));
      if (option) return { status: 'swap', using: option.use, note: option.note };
    }
    return { status: 'missing' };
  }

  function cocktail(recipe: Cocktail): CocktailMatch {
    const taken = new Set<string>();
    const lines = recipe.lines.map((l) => {
      const m = line(l, recipe, taken);
      if (m.status === 'swap' && !l.optional) m.using.forEach((u) => taken.add(u));
      return m;
    });
    const required = recipe.lines.map((l, i) => ({ l, m: lines[i]! })).filter(({ l }) => !l.optional);
    const missing = required.filter(({ m }) => m.status === 'missing').map(({ l }) => l.ingredient);
    const swaps = required.flatMap(({ l, m }) => (m.status === 'swap' ? [{ want: l.ingredient, using: m.using, note: m.note }] : []));
    const covered = required.length - missing.length;
    let bucket: Bucket;
    if (missing.length === 0) bucket = swaps.length ? 'twist' : 'ready';
    else if (missing.length <= 2 && covered > 0) bucket = 'almost';
    else bucket = 'out-of-reach';
    return {
      lines,
      garnish: recipe.garnish.map((g) => (g.ingredient ? (have(g.ingredient) ? 'have' : 'missing') : 'untracked')),
      missing,
      swaps,
      bucket,
      completeness: required.length ? covered / required.length : 1,
    };
  }

  return { have, line, cocktail };
}
