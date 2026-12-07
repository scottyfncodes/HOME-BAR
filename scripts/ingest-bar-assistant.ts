/**
 * Ingest: Bar Assistant open data (MIT) -> data/recipes/<id>.json
 *
 *   git clone --depth 1 https://github.com/bar-assistant/data /path/to/ba-data
 *   node scripts/ingest-bar-assistant.ts /path/to/ba-data
 *
 * Only the recipes named in data/selection.json are imported, and only their facts:
 * name, measured ingredients, garnish wording and the publisher they cite. Their
 * descriptions, instructions, photographs and crowd-sourced substitutes are not
 * copied (stand-ins come from src/domain/substitutions.ts, where each has a reason). Ingredient ids are
 * translated through data/ingredient-map.json; an id with no home in the taxonomy
 * stops the run rather than guessing.
 *
 * Re-running is safe: it rewrites data/recipes/ from the checkout and the selection.
 * Home Bar's own words live in data/editorial/ and are never touched here.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hasIngredient } from '../src/domain/ingredients.ts';
import { sourceRecipeSchema, type Line, type SourceRecipe } from '../src/domain/schema.ts';

const root = join(import.meta.dirname, '..');
const checkout = process.argv[2];
if (!checkout || !existsSync(join(checkout, 'data', 'cocktails'))) {
  console.error('Usage: node scripts/ingest-bar-assistant.ts <path to a bar-assistant/data checkout>');
  process.exit(1);
}

interface Pick {
  /** Home Bar id, when it should differ from the dataset's folder name. */
  id?: string;
  name?: string;
  aka?: string[];
  /** Replace the dataset's lines wholesale (used where it strays from the source it cites). */
  lines?: Line[];
  garnishText?: string;
  source?: { name: string; url: string | null };
  /** Why lines were replaced or adjusted; shipped with the recipe. */
  corrections?: string[];
  /** Per-ingredient tweaks to an imported line, keyed by Home Bar ingredient id: null drops the line, a null field drops that field. */
  patch?: Record<string, { [K in keyof Line]?: Line[K] | null } | null>;
}

const selection = JSON.parse(readFileSync(join(root, 'data/selection.json'), 'utf8')) as { recipes: Record<string, Pick> };
const idMap = JSON.parse(readFileSync(join(root, 'data/ingredient-map.json'), 'utf8')) as Record<string, string | { id: string; as: string } | null>;

const PUBLISHERS: Record<string, string> = {
  'iba-world.com': 'International Bartenders Association',
  'punchdrink.com': 'Punch',
  'imbibemagazine.com': 'Imbibe',
  'liquor.com': 'Liquor.com',
  'tuxedono2.com': 'Tuxedo No. 2',
  'liberandcompany.com': 'Liber & Co.',
  'en.wikipedia.org': 'Wikipedia',
  'diffordsguide.com': "Difford's Guide",
  'jeffreymorgenthaler.com': 'Jeffrey Morgenthaler',
  'seriouseats.com': 'Serious Eats',
  'stevethebartender.com.au': 'Steve the Bartender',
  'app.stevethebartender.com.au': 'Steve the Bartender',
  'acouplecooks.com': 'A Couple Cooks',
  'grouchy-bartender.com': 'The Grouchy Bartender',
  'thespruceeats.com': 'The Spruce Eats',
  'foodandwine.com': 'Food & Wine',
  'epicurious.com': 'Epicurious',
  'alpenz.com': 'Haus Alpenz',
  'rondiplomatico.com': 'Diplomático',
  'theeducatedbarfly.com': 'The Educated Barfly',
  'cocktailclub.com': 'Cocktail Club',
  'sainsburysmagazine.co.uk': "Sainsbury's Magazine",
  'reddit.com': 'r/cocktails',
  'againstallgrain.com': 'Against All Grain',
  'sohohouse.com': 'Soho House',
  'baranddrink.com': 'Bar and Drink',
  'sipsfromscripts.com': 'Sips from Scripts',
  'barpretending.com': 'Bar Pretending',
};
const BAR_ASSISTANT = { name: 'Bar Assistant open recipe data', url: 'https://github.com/bar-assistant/data' };

function publisher(url: string | null): { name: string; url: string | null } {
  if (!url || !/^https?:\/\//.test(url)) return BAR_ASSISTANT;
  const host = new URL(url).hostname.replace(/^www\./, '');
  return { name: PUBLISHERS[host] ?? host, url };
}

const IBA_TAGS: Record<string, SourceRecipe['iba']> = {
  'The Unforgettables': 'unforgettables',
  'Contemporary Classics': 'contemporary',
  'New Era Drinks': 'new-era',
};

const COUNT_LABELS: Record<string, string> = {
  whole: 'whole', leaves: 'leaves', leaf: 'leaves', sprig: 'sprigs', sprigs: 'sprigs', slice: 'slices', slices: 'slices',
  wedge: 'wedges', wedges: 'wedges', cube: 'cubes', chunks: 'chunks', stalk: 'stalks', yolk: 'yolk', shot: 'shot',
};

interface BaLine { _id: string; amount: number; amount_max: number | null; units: string; optional: boolean; note: string | null }

/** A dataset ingredient in Home Bar's terms, with the source's own name when ours is broader ("Champagne"). */
function mapId(baId: string, where: string): { id: string; as?: string } | null {
  const mapped = baId in idMap ? idMap[baId] : baId;
  if (mapped === null || mapped === undefined) return null;
  const target = typeof mapped === 'string' ? { id: mapped } : mapped;
  if (!hasIngredient(target.id)) throw new Error(`${where}: "${baId}" has no home in the taxonomy (add it to src/domain/ingredients.ts or data/ingredient-map.json)`);
  return target;
}

function normaliseLine(l: BaLine, where: string): Line | null {
  const mapped = mapId(l._id, where);
  if (!mapped) return null;
  const ingredient = mapped.id;
  const unit = l.units.toLowerCase();
  const line: Line = { ingredient, unit: 'ml' };
  if (mapped.as) line.as = mapped.as;
  const set = (u: Line['unit'], amount?: number, label?: string) => {
    line.unit = u;
    if (amount !== undefined && amount > 0) line.amount = amount;
    if (label) line.label = label;
  };
  const scale = (k: number) => {
    set('ml', round(l.amount * k));
    if (l.amount_max) line.max = round(l.amount_max * k);
  };
  if (unit === 'ml') scale(1);
  else if (unit === 'oz') scale(30);
  else if (unit === 'cl') scale(10);
  else if (unit === 'tablespoon' || unit === 'tablespoons') scale(15);
  else if (unit === 'dash' || unit === 'dashes') set('dash', l.amount);
  else if (unit === 'drop' || unit === 'drops') set('drop', l.amount);
  else if (unit === 'barspoon') set('barspoon', l.amount);
  else if (unit === 'teaspoon' || unit === 'tsp') set('tsp', l.amount);
  else if (unit === 'pinch') set('pinch', l.amount);
  else if (unit === 'rinse') set('rinse');
  else if (unit === 'float') set('float');
  else if (unit === 'splash') set('splash');
  else if (unit === 'topup' || unit === 'top') set('top', l.amount > 5 ? l.amount : undefined);
  else if (unit in COUNT_LABELS) set('count', l.amount, COUNT_LABELS[unit]);
  else throw new Error(`${where}: unit "${l.units}" on ${l._id} needs a rule (or a replacement in data/selection.json)`);
  if (l.amount_max && line.unit !== 'ml' && line.amount !== undefined) line.max = l.amount_max;
  if (l.optional) line.optional = true;
  return line;
}

const round = (n: number) => Math.round(n * 100) / 100;

const outDir = join(root, 'data/recipes');
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

let written = 0;
const problems: string[] = [];
for (const [baId, pick] of Object.entries(selection.recipes)) {
  const file = join(checkout, 'data', 'cocktails', baId, 'data.json');
  if (!existsSync(file)) { problems.push(`${baId}: not in the checkout`); continue; }
  const ba = JSON.parse(readFileSync(file, 'utf8'));
  const id = pick.id ?? baId;
  try {
    let lines = pick.lines ?? (ba.ingredients as BaLine[]).map((l) => normaliseLine(l, baId)).filter((l): l is Line => !!l);
    if (pick.patch) {
      lines = lines.flatMap((l) => {
        if (!(l.ingredient in pick.patch!)) return [l];
        const p = pick.patch![l.ingredient];
        if (p === null) return [];
        return [Object.fromEntries(Object.entries({ ...l, ...p }).filter(([, v]) => v !== null)) as Line];
      });
    }
    // The dataset reuses the IBA's category names as loose tags, so only trust them on recipes that cite the IBA.
    const source = pick.source ?? publisher(ba.source);
    const iba = source.name === PUBLISHERS['iba-world.com'] ? (ba.tags as string[]).map((t) => IBA_TAGS[t]).find(Boolean) : undefined;
    const recipe: SourceRecipe = sourceRecipeSchema.parse({
      id,
      name: pick.name ?? ba.name,
      ...(pick.aka ? { aka: pick.aka } : {}),
      source,
      via: 'bar-assistant',
      ...(iba ? { iba } : {}),
      lines,
      ...((pick.garnishText ?? ba.garnish) ? { garnishText: String(pick.garnishText ?? ba.garnish).trim() } : {}),
      ...(pick.corrections ? { corrections: pick.corrections } : {}),
    });
    writeFileSync(join(outDir, `${id}.json`), JSON.stringify(recipe, null, 2) + '\n');
    written++;
  } catch (e) {
    problems.push(`${baId}: ${e instanceof Error ? e.message : String(e)}`);
  }
}

console.log(`Ingested ${written} of ${Object.keys(selection.recipes).length} selected recipes into data/recipes/ (${readdirSync(outDir).length} files).`);
if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n` + problems.map((p) => '  - ' + p).join('\n'));
  process.exit(1);
}
