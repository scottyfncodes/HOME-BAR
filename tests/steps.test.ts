import { describe, expect, it } from 'vitest';
import { LIBRARY } from '../src/data/library.ts';
import { linesByStep } from '../src/domain/steps.ts';

const drink = (id: string) => LIBRARY.find((c) => c.id === id)!;
const named = (id: string) => {
  const c = drink(id);
  return linesByStep(c.steps, c.lines).map((idx) => idx.map((i) => c.lines[i]!.ingredient));
};

describe('measures for a step', () => {
  it('finds the lines a step names, by name, family and the source\'s own word', () => {
    expect(named('negroni')[1]).toEqual(['gin', 'campari', 'sweet-vermouth']);
    expect(named('french-75')[1]).toEqual(['gin', 'lemon-juice', 'simple-syrup']);
    expect(named('french-75')[3]).toEqual(['sparkling-wine']);
    expect(named('old-fashioned')[2]).toEqual(['whiskey']);
  });

  it('shows nothing for a step that names no ingredient', () => {
    expect(named('negroni')[2]).toEqual([]);
  });

  it('accounts for every required line somewhere in most recipes', () => {
    const uncovered = LIBRARY.filter((c) => {
      const seen = new Set(linesByStep(c.steps, c.lines).flat());
      return c.lines.some((l, i) => !l.optional && !seen.has(i));
    });
    // Steps are prose; the gather list always shows every measure, so this is a quality bar, not a guarantee.
    expect(uncovered.length).toBeLessThan(LIBRARY.length * 0.2);
  });
});
