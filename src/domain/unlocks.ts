/**
 * Expand Your Bar: which single purchase opens the most new drinks.
 *
 * Nothing here is stored or hand-tuned. For every ingredient the bar lacks, the library
 * is re-matched with that one ingredient added, and the drinks that become Ready to
 * Pour (the exact recipe, no stand-ins) are the answer.
 */
import { ancestorsOf, ingredient, INGREDIENTS, kindsOf, STOCKABLE } from './ingredients.ts';
import { createMatcher } from './matching.ts';
import type { Cocktail } from './schema.ts';

export interface Unlock {
  ingredient: string;
  /** Drinks that become Ready to Pour with this one addition. */
  unlocks: string[];
  /** Drinks left exactly one ingredient short afterwards that are further away today. */
  bringsCloser: string[];
  /** How many library recipes can use it at all: the measure of versatility. */
  usedIn: number;
}

/** Every recipe a given ingredient can contribute to: by name, as a kind, or as what a line is prepared from. */
export function usesOf(id: string, library: readonly Cocktail[]): Cocktail[] {
  const wanted = new Set<string>([id, ...ancestorsOf(id)]);
  // Anything prepared from it (or from something prepared from it) counts too.
  let grew = true;
  while (grew) {
    grew = false;
    for (const def of INGREDIENTS) {
      if (!wanted.has(def.id) && def.from?.all.some((part) => wanted.has(part))) {
        wanted.add(def.id);
        grew = true;
      }
    }
  }
  return library.filter((c) => c.lines.some((l) => wanted.has(l.ingredient)));
}

function readyIds(owned: Iterable<string>, library: readonly Cocktail[]): { ready: Set<string>; oneAway: Set<string> } {
  const matcher = createMatcher(owned);
  const ready = new Set<string>();
  const oneAway = new Set<string>();
  for (const c of library) {
    const m = matcher.cocktail(c);
    if (m.bucket === 'ready') ready.add(c.id);
    else if (m.missing.length === 1) oneAway.add(c.id);
  }
  return { ready, oneAway };
}

/**
 * Ranked suggestions. A family's less usual kinds (Old Tom gin when there is no gin at
 * all) are credited only with what they add beyond the usual bottle, so the advice for
 * an empty shelf is "London dry gin", not the rarest gin that happens to count as one.
 */
export function suggestPurchases(owned: Iterable<string>, library: readonly Cocktail[]): Unlock[] {
  const bar = new Set(owned);
  const now = readyIds(bar, library);
  const out: Unlock[] = [];

  for (const def of STOCKABLE) {
    if (bar.has(def.id)) continue;
    const usedIn = usesOf(def.id, library).length;
    if (usedIn === 0) continue;

    let baseline = now;
    let withIt = [...bar, def.id];
    const family = def.parent ? ingredient(def.parent) : undefined;
    const usual = family?.family ? family.usual : undefined;
    if (usual && usual !== def.id && !bar.has(usual) && !kindsOf(family!.id).some((k) => bar.has(k))) {
      baseline = readyIds([...bar, usual], library);
      withIt = [...bar, usual, def.id];
    }

    const after = readyIds(withIt, library);
    out.push({
      ingredient: def.id,
      unlocks: [...after.ready].filter((id) => !baseline.ready.has(id)),
      bringsCloser: [...after.oneAway].filter((id) => !baseline.oneAway.has(id) && !baseline.ready.has(id)),
      usedIn,
    });
  }

  return out.sort(
    (a, b) =>
      b.unlocks.length - a.unlocks.length ||
      b.bringsCloser.length - a.bringsCloser.length ||
      b.usedIn - a.usedIn ||
      ingredient(a.ingredient).name.localeCompare(ingredient(b.ingredient).name),
  );
}
