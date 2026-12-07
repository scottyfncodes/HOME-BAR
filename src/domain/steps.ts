/**
 * Which recipe lines a written step is talking about, so Bartender Mode can set the
 * measures for that step in large type. Whole-word matching against names the taxonomy
 * and the recipe already declare; a step that names nothing shows no measures.
 */
import { ancestorsOf, ingredient } from './ingredients.ts';
import type { Line } from './schema.ts';
import { normalize } from './search.ts';

const mentions = (text: string, phrase: string) => new RegExp(`(^| )${phrase}(e?s)?( |$)`).test(text);

function keysOf(line: Line): { strong: string[]; weak: string } {
  const def = ingredient(line.ingredient);
  const names = [def.name, line.as, ...(def.aliases ?? []), ...ancestorsOf(def.id).map((id) => ingredient(id).name)];
  const strong = [...new Set(names.filter((n): n is string => Boolean(n)).map(normalize))];
  return { strong, weak: normalize(def.name).split(' ').pop()! };
}

interface Keys { strong: string[]; weak: string[]; optional: boolean }

/** For each step, the indexes of the lines it uses. */
export function linesByStep(steps: readonly string[], lines: readonly Line[]): number[][] {
  return byKeys(steps, lines.map((l) => { const k = keysOf(l); return { strong: k.strong, weak: [k.weak], optional: Boolean(l.optional) }; }));
}

/** The same, for lines known only by the name a person wrote ("House plum shrub"). */
export function linesByStepNamed(steps: readonly string[], lines: readonly { name: string; optional?: boolean }[]): number[][] {
  return byKeys(steps, lines.map((l) => {
    const strong = normalize(l.name);
    // Any telling word of the name can stand for it: "rye" for "Rye whiskey", "shrub" for "Grandma's plum shrub".
    return { strong: strong ? [strong] : [], weak: strong.split(' ').filter((w) => w.length > 2 && !FILLER.has(w)), optional: Boolean(l.optional) };
  }));
}

const FILLER = new Set(['and', 'the', 'fresh', 'freshly', 'squeezed', 'with', 'for', 'homemade', 'house', 'good', 'cold', 'hot', 'chilled', 'juice', 'syrup']);

function byKeys(steps: readonly string[], keys: readonly Keys[]): number[][] {
  // A word is only a clue when exactly one line could mean it.
  const weakCount = new Map<string, number>();
  for (const k of keys) for (const w of new Set(k.weak)) weakCount.set(w, (weakCount.get(w) ?? 0) + 1);

  const texts = steps.map(normalize);
  const out = texts.map((text) =>
    keys.flatMap((k, i) => (k.strong.some((s) => mentions(text, s)) || k.weak.some((w) => w && weakCount.get(w) === 1 && mentions(text, w)) ? [i] : [])),
  );
  // "Add the remaining ingredients": whatever no step has named.
  const named = new Set(out.flat());
  const rest = keys.map((_, i) => i).filter((i) => !named.has(i) && !keys[i]!.optional);
  texts.forEach((text, s) => {
    if (out[s]!.length === 0 && rest.length > 0 && /(^| )(everything|all the ingredients|all ingredients|remaining ingredients|the rest)( |$)/.test(text)) out[s] = rest;
  });
  return out;
}
