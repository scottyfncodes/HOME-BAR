import { describe, expect, it } from 'vitest';
import { batchPlan, perServing, servesOf, servingScale } from '../src/domain/batching.ts';
import { estimateStrength } from '../src/domain/strength.ts';
import { formatMeasure, formatVolume } from '../src/domain/units.ts';
import type { Line } from '../src/domain/schema.ts';
import { arnoldPalmer, boulevardier, drink, frenchSeventyFive, ml, negroni, whiskeySour } from './fixtures.ts';

describe('volumes', () => {
  it.each([
    [30, '1 oz'], [45, '1½ oz'], [22.5, '¾ oz'], [15, '½ oz'], [7.5, '¼ oz'], [20, '⅔ oz'], [10, '⅓ oz'],
    [50, '1⅔ oz'], [40, '1⅓ oz'], [52.5, '1¾ oz'], [60, '2 oz'], [90, '3 oz'], [120, '4 oz'],
    [5, '1 tsp'], [2.5, '½ tsp'], [12.5, '2½ tsp'], [35, '1.2 oz'],
  ])('%d ml reads as %s', (ml, text) => {
    expect(formatVolume(ml, 'oz')).toBe(text);
  });

  it('keeps millilitres honest and rounds big volumes to the nearest 5', () => {
    expect(formatVolume(22.5, 'ml')).toBe('22.5 ml');
    expect(formatVolume(67.5, 'ml')).toBe('67.5 ml');
    expect(formatVolume(182, 'ml')).toBe('180 ml');
  });
});

describe('measures', () => {
  it('scales with servings in either system', () => {
    expect(formatMeasure({ ingredient: 'gin', amount: 30, unit: 'ml' }, 'oz', 4)).toBe('4 oz');
    expect(formatMeasure({ ingredient: 'gin', amount: 22.5, unit: 'ml' }, 'ml', 2)).toBe('45 ml');
  });

  it('words the units that are not volumes', () => {
    expect(formatMeasure({ ingredient: 'angostura-bitters', amount: 1, unit: 'dash' }, 'oz')).toBe('1 dash');
    expect(formatMeasure({ ingredient: 'angostura-bitters', amount: 2, unit: 'dash' }, 'oz', 3)).toBe('6 dashes');
    expect(formatMeasure({ ingredient: 'maraschino', amount: 0.5, unit: 'barspoon' }, 'ml')).toBe('½ bar spoon');
    expect(formatMeasure({ ingredient: 'mint', amount: 6, unit: 'count', label: 'leaves' }, 'ml')).toBe('6 leaves');
    expect(formatMeasure({ ingredient: 'mint', amount: 5, max: 6, unit: 'count', label: 'leaves' }, 'ml')).toBe('5 to 6 leaves');
    expect(formatMeasure({ ingredient: 'white-rum', amount: 45, max: 60, unit: 'ml' }, 'oz')).toBe('1½ to 2 oz');
    expect(formatMeasure({ ingredient: 'soda-water', unit: 'top' }, 'oz')).toBe('Top up');
    expect(formatMeasure({ ingredient: 'soda-water', amount: 120, unit: 'top' }, 'oz')).toBe('Top up, about 4 oz');
    expect(formatMeasure({ ingredient: 'triple-sec', unit: 'text', label: 'A few drops' }, 'oz', 8)).toBe('A few drops');
  });
});

describe('strength', () => {
  it('reads a Negroni as strong and names its base', () => {
    const e = estimateStrength(negroni.lines, 'built', 'cubes');
    expect(e.strength).toBe('strong');
    expect(e.base).toBe('gin');
    expect(e.abv).toBeGreaterThan(22);
    expect(e.abv).toBeLessThan(27);
  });

  it('is alcohol-free only when nothing alcoholic is required', () => {
    expect(estimateStrength(arnoldPalmer.lines, 'built', 'cubes')).toEqual({ abv: 0, strength: 'alcohol-free', base: null });
    const withBitters = [...arnoldPalmer.lines, { ingredient: 'angostura-bitters', amount: 2, unit: 'dash' as const }];
    expect(estimateStrength(withBitters, 'built', 'cubes').strength).toBe('low');
  });

  it('does not water down the sparkling part', () => {
    const e = estimateStrength(frenchSeventyFive.lines, 'shaken', 'none');
    // 12.6 ml gin alcohol + 7.2 ml wine alcohol in 60 * 1.25 + 60 ml
    expect(e.abv).toBeCloseTo(14.7, 1);
  });
});

describe('batching', () => {
  it('offers nothing below four servings', () => {
    expect(batchPlan(negroni, 3)).toBeNull();
  });

  it('replaces the ice melt of a stirred drink with measured water', () => {
    const plan = batchPlan(boulevardier, 8)!;
    expect(plan.waterMl).toBe(170); // 105 ml x 8 x 20%, to the nearest 5
    expect(plan.pourMl).toBe(125);
    expect(plan.perGlass).toEqual([]);
  });

  it('lets the ice in the glass dilute a built drink', () => {
    expect(batchPlan(negroni, 6)!.waterMl).toBe(0);
  });

  it('holds back the sparkling and warns about citrus', () => {
    const plan = batchPlan(frenchSeventyFive, 6)!;
    expect(plan.perGlass).toEqual(['sparkling-wine']);
    expect(plan.ahead).toEqual(['gin', 'lemon-juice', 'simple-syrup']);
    expect(plan.notes.join(' ')).toMatch(/last moment/);
    expect(plan.notes.join(' ')).toMatch(/citrus fades/i);
  });

  it('keeps counted things in the glass, and only calls herbs and fruit muddled', () => {
    const oldFashioned = drink('old-fashioned', [{ ingredient: 'bourbon', amount: 60, unit: 'ml' }, { ingredient: 'sugar', amount: 1, unit: 'count', label: 'cube' }], { method: 'built', ice: 'cubes' });
    const plan = batchPlan(oldFashioned, 5)!;
    expect(plan.perGlass).toEqual(['sugar']);
    expect(plan.notes.join(' ')).not.toMatch(/muddle/i);
    const flip = drink('flip', [{ ingredient: 'brandy', amount: 45, unit: 'ml' }, { ingredient: 'egg', amount: 1, unit: 'count', label: 'whole' }]);
    const notes = batchPlan(flip, 4)!.notes.join(' ');
    expect(notes).toMatch(/Whole egg does not batch/);
    expect(notes).not.toMatch(/muddle|or leave it out/i);
  });

  it('puts count labels in the right number', () => {
    const cube: Line = { ingredient: 'sugar', amount: 1, unit: 'count', label: 'cube' };
    const sprigs: Line = { ingredient: 'mint', amount: 1, unit: 'count', label: 'sprigs' };
    const leaves: Line = { ingredient: 'mint', amount: 6, unit: 'count', label: 'leaves' };
    expect(formatMeasure(cube, 'oz', 5)).toBe('5 cubes');
    expect(formatMeasure(sprigs, 'oz')).toBe('1 sprig');
    expect(formatMeasure(leaves, 'oz')).toBe('6 leaves');
    expect(formatMeasure({ ...leaves, amount: 1 }, 'oz')).toBe('1 leaf');
    expect(formatMeasure({ ingredient: 'egg', amount: 2, unit: 'count', label: 'whole' }, 'oz')).toBe('2 whole');
  });

  it('ignores optional lines', () => {
    expect(batchPlan(whiskeySour, 4)!.perGlass).toEqual([]);
  });

  it('reads a bowl recipe as several servings, not one giant drink', () => {
    // A stirred bowl for four: 120 ml gin + 120 ml Campari + 120 ml vermouth.
    const bowl = drink('bowl', [ml('gin', 120), ml('campari', 120), ml('sweet-vermouth', 120)], { method: 'stirred', serves: 4 });
    expect(servesOf(bowl)).toBe(4);
    expect(servesOf(negroni)).toBe(1);
    expect(servingScale(bowl, 4)).toBe(1);
    expect(formatMeasure(bowl.lines[0]!, 'ml', servingScale(bowl, 2))).toBe('60 ml');
    expect(perServing(bowl).map((l) => l.amount)).toEqual([30, 30, 30]);
    // At its own size the recipe is the plan; batching advice starts beyond it.
    expect(batchPlan(bowl, 4)).toBeNull();
    // Eight servings of the bowl batch exactly like eight 90 ml drinks.
    const plan = batchPlan(bowl, 8)!;
    expect(plan.pourMl).toBe(110); // 90 ml + 20% melt, to the nearest 5
    expect(plan.waterMl).toBe(145);
  });
});
