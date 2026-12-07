/**
 * Build: data/recipes + data/manual + data/originals (facts) + data/editorial (our words) -> src/data/cocktails.json
 *
 *   node scripts/build-data.ts            validate everything and write the library
 *   node scripts/build-data.ts --check    validate only; missing editorial is a warning
 *   node scripts/build-data.ts --check negroni daiquiri    validate just these ids
 *
 * Nothing reaches the app unless it parses against src/domain/schema.ts, every ingredient
 * is in the taxonomy, and names are unique. The run fails loudly rather than shipping a guess.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hasIngredient, INGREDIENTS, isStockable } from '../src/domain/ingredients.ts';
import { cocktailSchema, editorialSchema, ORIGINAL_SOURCE, sourceRecipeSchema, type Cocktail, type Editorial, type SourceRecipe } from '../src/domain/schema.ts';
import { estimateStrength } from '../src/domain/strength.ts';
import { SUBSTITUTIONS } from '../src/domain/substitutions.ts';
import { usesOf } from '../src/domain/unlocks.ts';

const root = join(import.meta.dirname, '..');
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const only = new Set(args.filter((a) => !a.startsWith('--')));

const errors: string[] = [];
const warnings: string[] = [];

function readAll<T>(dir: string, parse: (raw: unknown) => T): Map<string, T> {
  const out = new Map<string, T>();
  const full = join(root, dir);
  if (!existsSync(full)) return out;
  for (const file of readdirSync(full).filter((f) => f.endsWith('.json')).sort()) {
    const id = file.replace(/\.json$/, '');
    try {
      const value = parse(JSON.parse(readFileSync(join(full, file), 'utf8')));
      if ((value as { id: string }).id !== id) throw new Error(`id "${(value as { id: string }).id}" does not match the file name`);
      out.set(id, value);
    } catch (e) {
      const issues = (e as { issues?: { path: (string | number)[]; message: string }[] }).issues;
      errors.push(`${dir}/${file}: ${issues ? issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') : (e as Error).message}`);
    }
  }
  return out;
}

/** A source link without the newsletter and campaign tracking the dataset carried along. */
function plainLink(link: string): string {
  const url = new URL(link);
  for (const key of [...url.searchParams.keys()]) if (/^(utm_|mc_|lr_|_|hid$|did$|lctg$)/.test(key)) url.searchParams.delete(key);
  return url.toString();
}

const imported = readAll('data/recipes', (r) => sourceRecipeSchema.parse(r));
const manual = readAll('data/manual', (r) => sourceRecipeSchema.parse(r));
const originals = readAll('data/originals', (r) => sourceRecipeSchema.parse(r));
const editorial = readAll('data/editorial', (r) => editorialSchema.parse(r));

const recipes = new Map<string, SourceRecipe>(imported);
for (const [id, r] of manual) {
  if (recipes.has(id)) errors.push(`data/manual/${id}.json duplicates an imported recipe`);
  recipes.set(id, r);
}
for (const [id, r] of originals) {
  if (recipes.has(id)) errors.push(`data/originals/${id}.json duplicates a sourced recipe`);
  recipes.set(id, r);
}
// Each directory says where its recipes came from, and an original never borrows a source.
for (const [dir, map, via] of [['data/recipes', imported, 'bar-assistant'], ['data/manual', manual, 'manual'], ['data/originals', originals, 'original']] as const) {
  for (const [id, r] of map) if (r.via !== via) errors.push(`${dir}/${id}.json: via must be "${via}"`);
}
for (const [id, r] of originals) {
  if (r.source.name !== ORIGINAL_SOURCE || r.source.url !== null) errors.push(`data/originals/${id}.json: an original's source is "${ORIGINAL_SOURCE}" with no link`);
  if (r.iba || r.corrections || r.aka) errors.push(`data/originals/${id}.json: an original has no IBA listing, corrections or other names`);
}

// Names and aliases must be unique across the library.
const names = new Map<string, string>();
for (const r of recipes.values()) {
  for (const n of [r.name, ...(r.aka ?? [])]) {
    const key = n.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const prior = names.get(key);
    if (prior && prior !== r.id) errors.push(`"${n}" names both ${prior} and ${r.id}`);
    names.set(key, r.id);
  }
}

const used = new Set<string>();
for (const r of recipes.values()) {
  for (const [i, line] of r.lines.entries()) {
    if (!hasIngredient(line.ingredient)) errors.push(`${r.id}: line ${i + 1} uses unknown ingredient "${line.ingredient}"`);
    else used.add(line.ingredient);
    if (line.unit === 'ml' && line.amount === undefined) errors.push(`${r.id}: line ${i + 1} (${line.ingredient}) is in ml but has no amount`);
    if (line.unit === 'text' && !line.label) errors.push(`${r.id}: line ${i + 1} (${line.ingredient}) is free text but has no label`);
    if (line.max !== undefined && (line.amount === undefined || line.max <= line.amount)) errors.push(`${r.id}: line ${i + 1} has a range that does not run upwards`);
    for (const s of line.subs ?? []) if (!hasIngredient(s.use)) errors.push(`${r.id}: stand-in "${s.use}" is not in the taxonomy`);
  }
}

const library: Cocktail[] = [];
for (const r of recipes.values()) {
  if (only.size && !only.has(r.id)) continue;
  const e: Editorial | undefined = editorial.get(r.id);
  if (!e) {
    (checkOnly ? warnings : errors).push(`${r.id}: no editorial file (data/editorial/${r.id}.json)`);
    continue;
  }
  for (const g of e.garnish) if (g.ingredient && !hasIngredient(g.ingredient)) errors.push(`${r.id}: garnish ingredient "${g.ingredient}" is not in the taxonomy`);
  if (e.riffOn && !recipes.has(e.riffOn)) errors.push(`${r.id}: riffOn "${e.riffOn}" is not in the library`);
  if (e.riffOn === r.id) errors.push(`${r.id}: cannot be a riff on itself`);
  if (r.via === 'original' && e.history) errors.push(`${r.id}: an original has no history to tell`);
  if (e.look.accentAt && !e.look.accent) errors.push(`${r.id}: look.accentAt needs look.accent`);
  if (e.look.citrus && !e.look.garnish.startsWith('citrus')) errors.push(`${r.id}: look.citrus only applies to a citrus garnish`);
  if (e.look.garnish.startsWith('citrus') && !e.look.citrus) errors.push(`${r.id}: a citrus garnish needs look.citrus`);
  const { garnishText: _source, ...facts } = { ...r, source: { ...r.source, url: r.source.url && plainLink(r.source.url) } };
  const { id: _id, ...words } = e;
  const parsed = cocktailSchema.safeParse({ ...facts, ...words, ...estimateStrength(r.lines, e.method, e.ice) });
  if (!parsed.success) errors.push(`${r.id}: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
  else library.push(parsed.data);
}
for (const id of editorial.keys()) if (!recipes.has(id)) errors.push(`data/editorial/${id}.json has no recipe`);

if (warnings.length) console.warn(`${warnings.length} warning(s):\n` + warnings.slice(0, 12).map((w) => '  - ' + w).join('\n') + (warnings.length > 12 ? `\n  … and ${warnings.length - 12} more` : ''));
if (errors.length) {
  console.error(`\n${errors.length} error(s):\n` + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}

library.sort((a, b) => a.name.localeCompare(b.name, 'en'));
const tally = (key: (c: Cocktail) => string) => Object.entries(library.reduce<Record<string, number>>((t, c) => ((t[key(c)] = (t[key(c)] ?? 0) + 1), t), {})).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ');
console.log(`${library.length} cocktails valid (${imported.size} imported, ${manual.size} hand-entered, ${originals.size} Home Bar originals, ${library.filter((c) => c.iba).length} IBA).`);
if (library.length) {
  console.log(`  strength: ${tally((c) => c.strength)}\n  era: ${tally((c) => c.era)}\n  base: ${tally((c) => c.base ?? 'none')}\n  history notes: ${library.filter((c) => c.history).length}`);
}
// Unused means no part anywhere: not in a line (as itself, a kind of it, or what it is made from), a garnish or a stand-in.
const standIns = new Set(SUBSTITUTIONS.flatMap((s) => s.use));
const garnished = new Set(library.flatMap((c) => c.garnish.flatMap((g) => (g.ingredient ? [g.ingredient] : []))));
const idle = INGREDIENTS.filter((d) => isStockable(d) && !used.has(d.id) && !standIns.has(d.id) && !garnished.has(d.id) && usesOf(d.id, library).length === 0).map((d) => d.id);
if (idle.length && !only.size) console.log(`  stockable but used by no recipe, garnish or stand-in: ${idle.join(', ')}`);

if (!checkOnly) {
  mkdirSync(join(root, 'src/data'), { recursive: true });
  writeFileSync(join(root, 'src/data/cocktails.json'), JSON.stringify(library) + '\n');
  console.log(`Wrote src/data/cocktails.json`);
}
