/** Related drinks: the parent it riffs on, its own riffs, then its nearest neighbours by what is in the glass. */
import type { Cocktail } from './schema.ts';

export function relatedTo(c: Cocktail, library: readonly Cocktail[], limit = 4): Cocktail[] {
  const mine = new Set(c.lines.map((l) => l.ingredient));
  const scored: { other: Cocktail; score: number }[] = [];
  for (const other of library) {
    if (other.id === c.id) continue;
    let score = 0;
    if (c.riffOn === other.id || other.riffOn === c.id) score += 100;
    if (c.riffOn && other.riffOn === c.riffOn) score += 30;
    const shared = other.lines.filter((l) => mine.has(l.ingredient)).length;
    // Shared ingredients, as a share of the larger recipe, so two long tiki drinks do not win on bulk.
    score += (shared / Math.max(c.lines.length, other.lines.length)) * 40;
    if (other.family === c.family) score += 12;
    if (other.base && other.base === c.base) score += 6;
    if (score >= 24) scored.push({ other, score });
  }
  return scored.sort((a, b) => b.score - a.score || a.other.name.localeCompare(b.other.name)).slice(0, limit).map((s) => s.other);
}
