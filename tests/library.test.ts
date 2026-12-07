/**
 * Guards on the shipped library (src/data/cocktails.json) that the data build does not check:
 * no two recipes are the same drink under different names, the words follow the house style,
 * and new ingredients behave as their own bottles rather than as kinds of something else.
 */
import { describe, expect, it } from 'vitest';
import { LIBRARY } from '../src/data/library.ts';
import { ancestorsOf } from '../src/domain/ingredients.ts';
import { createMatcher } from '../src/domain/matching.ts';
import { drink, ml } from './fixtures.ts';

describe('the library', () => {
  it('holds no two recipes with the same measured lines', () => {
    const seen = new Map<string, string>();
    for (const c of LIBRARY) {
      const key = c.lines
        .filter((l) => !l.optional)
        .map((l) => `${l.ingredient}:${l.amount ?? ''}:${l.max ?? ''}:${l.unit}:${l.label ?? ''}`)
        .sort()
        .join('|');
      expect(seen.get(key), `${c.id} repeats ${seen.get(key)}`).toBeUndefined();
      seen.set(key, c.id);
    }
  });

  it('writes without dashes, exclamations or stock superlatives', () => {
    for (const c of LIBRARY) {
      const words = [c.description, ...c.steps, ...c.garnish.map((g) => g.text)].join(' ');
      expect(words, c.id).not.toMatch(/[—–!]/);
      expect(words, c.id).not.toMatch(/\b(elevate[sd]?|indulgent|must-try|vibrant|symphony)\b/i);
    }
  });

  it('cites a source for every history note it tells', () => {
    for (const c of LIBRARY.filter((x) => x.history)) expect(c.history!.source, c.id).toMatch(/^https:\/\/(en\.wikipedia\.org|archive\.org)\//);
  });
});

describe('ingredients that look like kinds but are not', () => {
  it('does not count sloe gin as gin', () => {
    expect(ancestorsOf('sloe-gin')).toEqual([]);
    const gimlet = drink('gimlet', [ml('gin', 60), ml('lime-juice', 20), ml('simple-syrup', 15)]);
    expect(createMatcher(['sloe-gin', 'lime', 'sugar']).cocktail(gimlet).missing).toEqual(['gin']);
  });

  it('offers apple juice for fresh cider only as a twist', () => {
    const flannel = drink('flannel', [ml('scotch', 50), ml('apple-cider', 45)]);
    const m = createMatcher(['scotch', 'apple-juice']).cocktail(flannel);
    expect(m.bucket).toBe('twist');
    expect(m.swaps[0]?.using).toEqual(['apple-juice']);
  });

  it('never treats alcoholic cider as the fresh, unfermented kind', () => {
    const flannel = drink('flannel', [ml('scotch', 50), ml('apple-cider', 45)]);
    expect(createMatcher(['scotch', 'hard-cider']).cocktail(flannel).missing).toEqual(['apple-cider']);
  });
});
