/**
 * Guards on the shipped library (src/data/cocktails.json) that the data build does not check:
 * no two recipes are the same drink under different names, the words follow the house style,
 * and new ingredients behave as their own bottles rather than as kinds of something else.
 */
import { describe, expect, it } from 'vitest';
import { LIBRARY } from '../src/data/library.ts';
import { COLLECTIONS, LIGHT_ALCOHOL_ML, collection, isLight } from '../src/domain/collections.ts';
import { perServing } from '../src/domain/batching.ts';
import { abvOf, ancestorsOf } from '../src/domain/ingredients.ts';
import { createMatcher } from '../src/domain/matching.ts';
import { ORIGINAL_SOURCE } from '../src/domain/schema.ts';
import { search } from '../src/domain/search.ts';
import { alcoholMl, lineVolume } from '../src/domain/strength.ts';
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

describe('Home Bar originals', () => {
  const originals = LIBRARY.filter((c) => c.via === 'original');
  const published = new Set(LIBRARY.filter((c) => c.via !== 'original').flatMap((c) => [c.name, ...(c.aka ?? [])].map((n) => n.toLowerCase())));

  it('are labelled as ours and claim no published past', () => {
    expect(originals.length).toBeGreaterThan(0);
    for (const c of originals) {
      expect(c.source, c.id).toEqual({ name: ORIGINAL_SOURCE, url: null });
      expect(c.history, c.id).toBeUndefined();
      expect(c.iba, c.id).toBeUndefined();
      expect(c.corrections ?? [], c.id).toEqual([]);
      expect(c.aka ?? [], c.id).toEqual([]);
    }
  });

  it('never borrow the name of a published drink', () => {
    for (const c of originals) expect(published.has(c.name.toLowerCase()), c.id).toBe(false);
  });

  it('no published recipe poses as an original', () => {
    for (const c of LIBRARY.filter((x) => x.via !== 'original')) expect(c.source.name, c.id).not.toBe(ORIGINAL_SOURCE);
  });

  it('are found by the words people search for', () => {
    const found = new Set(search(LIBRARY, { text: 'original' }).map((c) => c.id));
    for (const c of originals) expect(found.has(c.id), c.id).toBe(true);
  });
});

describe('the shipped collections', () => {
  it('give no drink to both Forgotten Classics and From the Old Books', () => {
    const fc = collection('forgotten-classics')!;
    const ob = collection('old-books')!;
    expect(LIBRARY.filter((c) => fc.has(c) && ob.has(c)).map((c) => c.id)).toEqual([]);
  });

  it('are none of them empty', () => {
    for (const col of COLLECTIONS) expect(LIBRARY.filter(col.has).length, col.id).toBeGreaterThan(5);
  });

  it('put every alcohol-free drink in Low & No, and every Low & No drink in one of its sections', () => {
    const ln = collection('low-and-no')!;
    for (const c of LIBRARY.filter((x) => x.strength === 'alcohol-free')) expect(ln.has(c), c.id).toBe(true);
    for (const c of LIBRARY.filter(ln.has)) expect(ln.sections!.filter((s) => s.has(c)), c.id).toHaveLength(1);
  });

  it('find the zero-proof drinks by the words people use', () => {
    const free = LIBRARY.filter((c) => c.strength === 'alcohol-free').map((c) => c.id).sort();
    for (const word of ['mocktail', 'zero proof', 'non-alcoholic']) {
      const found = search(LIBRARY, { text: word }).map((c) => c.id);
      for (const id of free) expect(found, `${word} → ${id}`).toContain(id);
    }
  });
});

describe('Low & No, on the shipped recipes', () => {
  const lowAndNo = collection('low-and-no')!;
  const shipped = (id: string) => {
    const c = LIBRARY.find((x) => x.id === id);
    if (!c) throw new Error(`${id} is not in the library`);
    return c;
  };
  const section = (id: string) => lowAndNo.sections!.filter((s) => s.has(shipped(id))).map((s) => s.title);
  // The two quantities the rule limits, measured with the app's own helpers.
  const required = (id: string) => perServing(shipped(id)).filter((l) => !l.optional);
  const spiritMl = (id: string) => required(id).filter((l) => abvOf(l.ingredient) >= 30).reduce((sum, l) => sum + lineVolume(l), 0);
  const pureMl = (id: string) => alcoholMl(required(id));

  it('takes the Aperol Spritz', () => {
    expect(lowAndNo.has(shipped('aperol-spritz'))).toBe(true);
    expect(section('aperol-spritz')).toEqual(['Low alcohol']);
  });

  it('takes the Grasshopper', () => {
    expect(lowAndNo.has(shipped('grasshopper'))).toBe(true);
  });

  it('turns away the Japanese Slipper', () => {
    expect(lowAndNo.has(shipped('japanese-slipper'))).toBe(false);
  });

  it('files the Gunner under Low alcohol, because of its bitters', () => {
    expect(shipped('gunner').strength).not.toBe('alcohol-free');
    expect(section('gunner')).toEqual(['Low alcohol']);
  });

  it('turns away a drink over the spirit limit even when its alcohol is within one standard drink', () => {
    for (const id of ['japanese-slipper', 'bronx']) {
      expect(spiritMl(id), id).toBeGreaterThan(15);
      expect(pureMl(id), id).toBeLessThanOrEqual(LIGHT_ALCOHOL_ML);
      expect(isLight(shipped(id)), id).toBe(false);
    }
  });

  it('turns away a drink over one standard drink even when its spirit is within the limit', () => {
    for (const id of ['amaro-highball', 'campari-spritz']) {
      expect(spiritMl(id), id).toBeLessThanOrEqual(15);
      expect(pureMl(id), id).toBeGreaterThan(LIGHT_ALCOHOL_ML);
      expect(isLight(shipped(id)), id).toBe(false);
    }
  });
});
