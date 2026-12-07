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

/** For each step, the indexes of the lines it uses. */
export function linesByStep(steps: readonly string[], lines: readonly Line[]): number[][] {
  const keys = lines.map(keysOf);
  const weakCount = new Map<string, number>();
  for (const k of keys) weakCount.set(k.weak, (weakCount.get(k.weak) ?? 0) + 1);

  const texts = steps.map(normalize);
  const out = texts.map((text) =>
    keys.flatMap((k, i) => (k.strong.some((s) => mentions(text, s)) || (weakCount.get(k.weak) === 1 && mentions(text, k.weak)) ? [i] : [])),
  );
  // "Add the remaining ingredients": whatever no step has named.
  const named = new Set(out.flat());
  const rest = lines.map((_, i) => i).filter((i) => !named.has(i) && !lines[i]!.optional);
  texts.forEach((text, s) => {
    if (out[s]!.length === 0 && rest.length > 0 && /(^| )(everything|all the ingredients|all ingredients|remaining ingredients|the rest)( |$)/.test(text)) out[s] = rest;
  });
  return out;
}
