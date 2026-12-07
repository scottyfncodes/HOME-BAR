import { describe, expect, it } from 'vitest';
import { suggestPurchases, usesOf } from '../src/domain/unlocks.ts';
import { LIBRARY } from './fixtures.ts';

const find = (list: ReturnType<typeof suggestPurchases>, id: string) => list.find((u) => u.ingredient === id);

describe('Expand Your Bar', () => {
  it('counts exactly the drinks one more ingredient makes Ready to Pour', () => {
    const list = suggestPurchases(['london-dry-gin', 'sweet-vermouth', 'bourbon'], LIBRARY);
    expect(list[0]).toMatchObject({ ingredient: 'campari', unlocks: ['negroni', 'boulevardier'] });
  });

  it('follows the bar: the same ingredient unlocks nothing once it is no longer the missing piece', () => {
    expect(find(suggestPurchases(['london-dry-gin'], LIBRARY), 'campari')?.unlocks).toEqual([]);
    expect(find(suggestPurchases(['london-dry-gin', 'sweet-vermouth'], LIBRARY), 'campari')?.unlocks).toEqual(['negroni']);
  });

  it('never counts a drink that would only be a twist', () => {
    // Brandy would make the Sidecar a twist, not the recipe.
    expect(find(suggestPurchases(['triple-sec', 'lemon'], LIBRARY), 'brandy')?.unlocks ?? []).toEqual([]);
    expect(find(suggestPurchases(['triple-sec', 'lemon'], LIBRARY), 'cognac')?.unlocks).toEqual(['sidecar']);
  });

  it('credits fruit with what its juice opens', () => {
    expect(find(suggestPurchases(['white-rum', 'sugar'], LIBRARY), 'lime')?.unlocks).toEqual(['daiquiri']);
  });

  it('reports the true count for every kind, and says what a rarer kind adds beyond the usual bottle', () => {
    const list = suggestPurchases(['campari', 'sweet-vermouth', 'dry-vermouth', 'orange-bitters'], LIBRARY);
    expect(find(list, 'london-dry-gin')).toMatchObject({ unlocks: ['negroni'], adds: 1 });
    expect(find(list, 'old-tom-gin')).toMatchObject({ unlocks: ['negroni', 'tuxedo'], adds: 1 });
    expect(find(list, 'navy-strength-gin')).toMatchObject({ unlocks: ['negroni'], adds: 0 });
  });

  it('leaves out what is already owned and what no recipe uses', () => {
    const list = suggestPurchases(['campari'], LIBRARY);
    expect(find(list, 'campari')).toBeUndefined();
    expect(find(list, 'horseradish')).toBeUndefined();
  });

  it('breaks ties by versatility', () => {
    const list = suggestPurchases([], LIBRARY);
    expect(list.every((u) => u.unlocks.length === 0)).toBe(true);
    expect(list[0]!.usedIn).toBeGreaterThanOrEqual(list[1]!.usedIn);
  });
});

describe('what an ingredient contributes to', () => {
  it('includes family lines, and drinks made from what it becomes', () => {
    expect(usesOf('old-tom-gin', LIBRARY).map((c) => c.id)).toEqual(['negroni', 'tuxedo', 'french-75']);
    expect(usesOf('lemon', LIBRARY).map((c) => c.id)).toEqual(['sidecar', 'whiskey-sour', 'french-75', 'arnold-palmer']);
    expect(usesOf('sugar', LIBRARY).map((c) => c.id)).toEqual(['daiquiri', 'caipirinha', 'whiskey-sour', 'french-75', 'arnold-palmer']);
  });
});
