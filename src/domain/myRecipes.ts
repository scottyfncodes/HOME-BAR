/**
 * My Recipes: drinks a person writes down for themselves. They live in the person's own
 * saved state (src/store/state.ts), never in the library: they are not validated by the
 * data build, not counted, not classified and not searched with the published recipes.
 *
 * Ingredients are free text. A person's "grandmother's plum shrub" needs no taxonomy id,
 * and nothing they type is added to the taxonomy.
 */
import { z } from 'zod';
import { ingredient } from './ingredients.ts';
import { GLASSES, ICE, type Cocktail, type Line } from './schema.ts';
import { fraction, ML_PER_OZ, type UnitSystem } from './units.ts';

/** Units a person can choose. Volumes are kept in the unit they were typed in. */
export const MY_UNITS = ['oz', 'ml', 'dash', 'drop', 'barspoon', 'tsp', 'pinch', 'count', 'top', 'splash', 'rinse', 'taste'] as const;
export type MyUnit = (typeof MY_UNITS)[number];

export const MY_UNIT_NAMES: Record<MyUnit, string> = {
  oz: 'oz', ml: 'ml', dash: 'dash', drop: 'drop', barspoon: 'bar spoon', tsp: 'tsp', pinch: 'pinch',
  count: 'whole', top: 'top up', splash: 'splash', rinse: 'rinse', taste: 'to taste',
};

/** Units that are a gesture rather than a measure: they take no amount. */
export const NO_AMOUNT: ReadonlySet<MyUnit> = new Set(['top', 'splash', 'rinse', 'taste']);

export const LIMITS = { name: 80, description: 280, lines: 40, lineName: 80, method: 4000, garnish: 120, notes: 4000, serves: 12, amount: 10000 } as const;

const iso = z.string().regex(/^\d{4}-\d{2}-\d{2}T/);

export const myLineSchema = z
  .looseObject({
    name: z.string().trim().min(1).max(LIMITS.lineName),
    amount: z.number().positive().max(LIMITS.amount).optional(),
    unit: z.enum(MY_UNITS),
    optional: z.boolean().optional(),
  })
  .refine((l) => (NO_AMOUNT.has(l.unit) ? l.amount === undefined : l.amount !== undefined), { message: 'amount does not fit the unit' });
export type MyLine = z.infer<typeof myLineSchema>;

export const myRecipeSchema = z.looseObject({
  /** Made once, never changed: renaming a recipe keeps its address, notes and lineage. */
  id: z.string().regex(/^mine-[a-z0-9]{6,32}$/),
  name: z.string().trim().min(1).max(LIMITS.name),
  description: z.string().max(LIMITS.description).optional(),
  lines: z.array(myLineSchema).max(LIMITS.lines),
  /** As typed: one step per line. */
  method: z.string().max(LIMITS.method),
  glass: z.enum(GLASSES).optional(),
  ice: z.enum(ICE).optional(),
  garnish: z.string().max(LIMITS.garnish).optional(),
  serves: z.number().int().min(1).max(LIMITS.serves),
  notes: z.string().max(LIMITS.notes).optional(),
  /** The library recipe this one started from, as it was named then. The library recipe is never changed. */
  basedOn: z.object({ id: z.string().min(1).max(120), name: z.string().min(1).max(120) }).optional(),
  created: iso,
  updated: iso,
});
export type MyRecipe = z.infer<typeof myRecipeSchema>;

/** A fresh id that no saved recipe has. Random rather than counted, so two devices never mint the same one. */
export function newRecipeId(taken: Iterable<string> = [], random: (bytes: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  const used = new Set(taken);
  for (;;) {
    const id = 'mine-' + [...random(new Uint8Array(8))].map((b) => (b % 36).toString(36)).join('');
    if (!used.has(id)) return id;
  }
}

const GLYPHS: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

/** What a person types as an amount: "2", "0.75", "0,75", "¾", "1½", "1 1/2", "3/4". Undefined if it is not a number. */
export function parseAmount(text: string): number | undefined {
  const t = text.trim().replace(',', '.').replace(/\s+/g, ' ');
  if (!t) return undefined;
  let m = /^(\d+)?\s?([¼½¾⅓⅔⅛])$/.exec(t);
  if (m) return Number(m[1] ?? 0) + GLYPHS[m[2]!]!;
  m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(t);
  if (m) return Number(m[3]) === 0 ? undefined : Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]);
  if (/^\d*\.?\d+$/.test(t)) return Number(t);
  return undefined;
}

/** An amount as it should reappear in the editor: kitchen fractions for ounces and spoons, plain numbers for millilitres. */
export function amountText(amount: number | undefined, unit: MyUnit): string {
  if (amount === undefined) return '';
  if (unit === 'ml') return String(Math.round(amount * 10) / 10);
  const text = fraction(amount);
  return /[¼½¾⅓⅔]/.test(text) || !text.includes('.') ? text : String(Math.round(amount * 100) / 100);
}

/** The editor's working copy: everything as the person typed it. */
export interface Draft {
  name: string;
  description: string;
  lines: { name: string; amount: string; unit: MyUnit; optional: boolean }[];
  method: string;
  glass: string;
  ice: string;
  garnish: string;
  serves: number;
  notes: string;
  basedOn?: { id: string; name: string };
}

export const blankLine = (units: UnitSystem): Draft['lines'][number] => ({ name: '', amount: '', unit: units, optional: false });

export function blankDraft(units: UnitSystem): Draft {
  return { name: '', description: '', lines: [blankLine(units), blankLine(units)], method: '', glass: '', ice: '', garnish: '', serves: 1, notes: '' };
}

export function draftOf(r: MyRecipe): Draft {
  return {
    name: r.name,
    description: r.description ?? '',
    lines: r.lines.map((l) => ({ name: l.name, amount: amountText(l.amount, l.unit), unit: l.unit, optional: Boolean(l.optional) })),
    method: r.method,
    glass: r.glass ?? '',
    ice: r.ice ?? '',
    garnish: r.garnish ?? '',
    serves: r.serves,
    notes: r.notes ?? '',
    basedOn: r.basedOn,
  };
}

/** "6 leaves" of mint reads best as "Mint leaves"; "1 whole" egg as "Egg"; "1 lime" of lime as "Lime". */
function countedName(name: string, label: string | undefined): string {
  if (!label || /^whole$/i.test(label) || name.toLowerCase().endsWith(label.toLowerCase())) return name;
  return `${name} ${label.toLowerCase()}`;
}

/** A short note ("hot", "chilled") belongs with the name; a sentence of instructions is already in the method. */
const SHORT_NOTE = /^[^.;:!?]{1,24}$/;

/** One library line as a person would write it down. */
function lineFrom(line: Line, units: UnitSystem): Draft['lines'][number] {
  const base = line.as ?? ingredient(line.ingredient).name;
  const name = line.note && SHORT_NOTE.test(line.note) ? `${base}, ${line.note}` : base;
  const optional = Boolean(line.optional);
  // Under a quarter ounce a jigger is no help: the handbook says teaspoons there, and so does the copy.
  const volume = (ml: number | undefined) => units === 'ml' ? { amount: amountText(ml, 'ml'), unit: 'ml' as const }
    : ml !== undefined && ml < 7.4 ? { amount: amountText(ml / 5, 'tsp'), unit: 'tsp' as const }
    : { amount: amountText(ml === undefined ? undefined : ml / ML_PER_OZ, 'oz'), unit: 'oz' as const };
  switch (line.unit) {
    case 'ml':
    case 'float': return { name, optional, ...volume(line.amount) };
    case 'count': return { name: countedName(name, line.label), optional, amount: amountText(line.amount, 'count'), unit: 'count' };
    case 'dash': case 'drop': case 'barspoon': case 'tsp': case 'pinch':
      return { name, optional, amount: amountText(line.amount, line.unit), unit: line.unit };
    case 'top': case 'splash': case 'rinse': return { name, optional, amount: '', unit: line.unit };
    case 'text': return { name: line.label ? `${name}, ${line.label.toLowerCase()}` : name, optional, amount: '', unit: 'taste' };
  }
}

/** Strip a leading article so "The Last Word" becomes "My Last Word", not "My The Last Word". */
const titled = (name: string) => `My ${name.replace(/^the /i, '')}`;

/**
 * A personal variation of a library recipe, ready to edit. `lines` may carry the person's
 * own adjusted measures. The library recipe is only read.
 */
export function variationOf(c: Cocktail, units: UnitSystem, lines: readonly Line[] = c.lines): Draft {
  return {
    name: titled(c.name),
    description: '',
    lines: lines.map((l) => lineFrom(l, units)),
    method: c.steps.join('\n'),
    glass: c.glass,
    ice: c.ice,
    garnish: c.garnish.map((g) => g.text).join('; '),
    serves: Math.min(LIMITS.serves, c.serves ?? 1),
    notes: '',
    basedOn: { id: c.id, name: c.name },
  };
}

export interface DraftErrors {
  name?: string;
  lines: Record<number, string>;
}

export const hasErrors = (e: DraftErrors) => Boolean(e.name) || Object.keys(e.lines).length > 0;

const clean = (s: string) => s.trim().replace(/[ \t]+/g, ' ');

/** What is wrong with a draft, said so a person can fix it. A row left completely empty is not an error: it is ignored. */
export function checkDraft(d: Draft): DraftErrors {
  const errors: DraftErrors = { lines: {} };
  if (!clean(d.name)) errors.name = 'Give the drink a name.';
  else if (clean(d.name).length > LIMITS.name) errors.name = `Keep the name under ${LIMITS.name} characters.`;
  d.lines.forEach((l, i) => {
    const name = clean(l.name);
    const typed = l.amount.trim();
    if (!name && !typed) return;
    if (!name) { errors.lines[i] = 'Say what this ingredient is, or remove the row.'; return; }
    if (NO_AMOUNT.has(l.unit)) return;
    if (!typed) { errors.lines[i] = `Give an amount, or choose ${MY_UNIT_NAMES.taste}.`; return; }
    const n = parseAmount(typed);
    if (n === undefined || n <= 0) errors.lines[i] = 'Use a number, like 1½, 0.75 or 3/4.';
    else if (n > LIMITS.amount) errors.lines[i] = 'That amount is too large.';
  });
  return errors;
}

/** A checked draft as a saved recipe. `previous` keeps the id, creation date and anything a newer version stored. */
export function recipeFromDraft(d: Draft, at: string, id: string, previous?: MyRecipe): MyRecipe {
  const lines = d.lines
    .filter((l) => clean(l.name))
    .map((l): MyLine => ({
      name: clean(l.name),
      unit: l.unit,
      ...(NO_AMOUNT.has(l.unit) ? {} : { amount: parseAmount(l.amount)! }),
      ...(l.optional ? { optional: true } : {}),
    }));
  const optional = (s: string) => (clean(s) ? s.trim() : undefined);
  const recipe: MyRecipe = {
    ...previous,
    id: previous?.id ?? id,
    name: clean(d.name),
    description: optional(d.description),
    lines,
    method: d.method.split('\n').map((s) => s.trim()).filter(Boolean).join('\n'),
    glass: (GLASSES as readonly string[]).includes(d.glass) ? (d.glass as MyRecipe['glass']) : undefined,
    ice: (ICE as readonly string[]).includes(d.ice) ? (d.ice as MyRecipe['ice']) : undefined,
    garnish: optional(d.garnish),
    serves: Math.min(LIMITS.serves, Math.max(1, Math.round(d.serves))),
    notes: optional(d.notes),
    // Lineage is fixed when a recipe is first saved; an edit can neither add nor change it.
    basedOn: previous ? previous.basedOn : d.basedOn,
    created: previous?.created ?? at,
    updated: at,
  };
  // Leave unset fields out, so a saved recipe reads cleanly in a backup file.
  for (const key of Object.keys(recipe) as (keyof MyRecipe)[]) if (recipe[key] === undefined) delete recipe[key];
  return myRecipeSchema.parse(recipe);
}

/** The method as steps, one per line. */
export const stepsOf = (r: Pick<MyRecipe, 'method'>): string[] => r.method.split('\n').map((s) => s.trim()).filter(Boolean);

/** A personal line in the handbook's own terms, so it is measured and shown like any other. */
export function asLine(l: MyLine): Line {
  const base = { ingredient: 'mine', ...(l.optional ? { optional: true } : {}) };
  switch (l.unit) {
    case 'oz': return { ...base, unit: 'ml', amount: l.amount! * ML_PER_OZ };
    case 'taste': return { ...base, unit: 'text', label: 'To taste' };
    case 'count': return { ...base, unit: 'count', amount: l.amount };
    default: return { ...base, unit: l.unit, amount: l.amount };
  }
}

/** A short line for the index: what is in it. */
export function ingredientsLine(r: MyRecipe): string {
  const names = r.lines.filter((l) => !l.optional).map((l) => l.name);
  return names.length === 0 ? 'No ingredients yet' : names.join(', ');
}
