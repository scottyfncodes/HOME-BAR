/**
 * Measures: showing a recipe line in ounces or millilitres, at any number of servings.
 * Recipes are stored in millilitres; one fluid ounce is taken as 30 ml, the bar convention.
 */
import type { Line } from './schema.ts';

export type UnitSystem = 'oz' | 'ml';
export const ML_PER_OZ = 30;

const FRACTIONS: [number, string][] = [
  [0, ''], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1, ''],
];

/** 1.5 -> "1½", 0.75 -> "¾". Values that are not near a kitchen fraction keep one decimal. */
export function fraction(value: number, steps: readonly [number, string][] = FRACTIONS): string {
  const whole = Math.floor(value + 1e-9);
  const rest = value - whole;
  let best = steps[0]!;
  for (const step of steps) if (Math.abs(step[0] - rest) < Math.abs(best[0] - rest)) best = step;
  if (Math.abs(best[0] - rest) > 0.04) return String(Math.round(value * 10) / 10);
  const n = whole + (best[0] === 1 ? 1 : 0);
  const glyph = best[0] === 1 ? '' : best[1];
  return n === 0 ? glyph || '0' : `${n}${glyph}`;
}

const HALVES: [number, string][] = [[0, ''], [1 / 4, '¼'], [1 / 2, '½'], [3 / 4, '¾'], [1, '']];

/** A volume in the chosen system, rounded the way a person measures. */
export function formatVolume(ml: number, system: UnitSystem): string {
  if (system === 'ml') {
    const rounded = ml >= 100 ? Math.round(ml / 5) * 5 : Math.round(ml * 2) / 2;
    return `${rounded} ml`;
  }
  const oz = ml / ML_PER_OZ;
  // Below a quarter ounce a jigger is no help: use teaspoons (5 ml).
  if (oz < 0.245) return `${fraction(ml / 5, HALVES)} tsp`;
  const text = fraction(oz);
  // Not near a quarter or a third of an ounce: say it in teaspoons if small, decimals if not.
  if (text.includes('.') && oz < 1) return `${fraction(ml / 5, HALVES)} tsp`;
  return `${text} oz`;
}

const plural = (n: number, one: string, many: string) => (n > 1 ? many : one);

/** A count label ("sprigs", "cube", "leaves") in the number the amount calls for. */
function counted(n: number, label: string): string {
  if (/whole$/.test(label)) return label;
  const one = label.replace(/leaves$/, 'leaf').replace(/s$/, '');
  return n > 1 ? one.replace(/leaf$/, 'leave') + 's' : one;
}

/**
 * The measure column for a line: "1½ oz", "2 dashes", "6 leaves", "Top up".
 * `servings` multiplies everything that can be multiplied.
 */
export function formatMeasure(line: Line, system: UnitSystem, servings = 1): string {
  const amount = line.amount === undefined ? undefined : line.amount * servings;
  const max = line.max === undefined ? undefined : line.max * servings;
  const range = (render: (n: number) => string) => {
    if (amount === undefined) return '';
    return max === undefined ? render(amount) : `${render(amount).replace(/ [a-z]+$/, '')} to ${render(max)}`;
  };
  switch (line.unit) {
    case 'ml': return range((n) => formatVolume(n, system));
    case 'dash': return range((n) => `${fraction(n, HALVES)} ${plural(n, 'dash', 'dashes')}`);
    case 'drop': return range((n) => `${fraction(n, HALVES)} ${plural(n, 'drop', 'drops')}`);
    case 'barspoon': return range((n) => `${fraction(n, HALVES)} ${plural(n, 'bar spoon', 'bar spoons')}`);
    case 'tsp': return range((n) => `${fraction(n, HALVES)} tsp`);
    case 'pinch': return range((n) => `${fraction(n, HALVES)} ${plural(n, 'pinch', 'pinches')}`);
    case 'count': return range((n) => `${fraction(n, HALVES)}${line.label ? ' ' + counted(n, line.label) : ''}`);
    case 'top': return amount === undefined ? 'Top up' : `Top up, about ${formatVolume(amount, system)}`;
    case 'float': return amount === undefined ? 'Float' : `Float ${formatVolume(amount, system)}`;
    case 'rinse': return 'Rinse';
    case 'splash': return servings > 1 ? `${servings} splashes` : 'A splash';
    case 'text': return line.label ?? '';
  }
}
