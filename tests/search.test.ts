import { describe, expect, it } from 'vitest';
import { COLLECTIONS, collection } from '../src/domain/collections.ts';
import { relatedTo } from '../src/domain/related.ts';
import { search } from '../src/domain/search.ts';
import { LIBRARY, arnoldPalmer, boulevardier, negroni } from './fixtures.ts';

const ids = (list: { id: string }[]) => list.map((c) => c.id);

describe('search', () => {
  it('finds by name, ignoring case, accents and apostrophes', () => {
    // The Negroni leads; the Boulevardier follows because it belongs to the Negroni family.
    expect(ids(search(LIBRARY, { text: 'NEGR' }))).toEqual(['negroni', 'boulevardier']);
    expect(ids(search(LIBRARY, { text: 'french 75' }))).toEqual(['french-75']);
  });

  it('finds by ingredient, by its aliases and by the name the source uses', () => {
    expect(ids(search(LIBRARY, { text: 'campari' }))).toEqual(['boulevardier', 'negroni']);
    expect(ids(search(LIBRARY, { text: 'cointreau' }))).toEqual(['sidecar']);
    expect(ids(search(LIBRARY, { text: 'champagne' }))).toEqual(['french-75']);
  });

  it('understands the words people use for alcohol-free', () => {
    expect(ids(search(LIBRARY, { text: 'mocktail' }))).toEqual(['arnold-palmer']);
    expect(ids(search(LIBRARY, { text: 'non-alcoholic' }))).toEqual(['arnold-palmer']);
    expect(ids(search(LIBRARY, { strength: 'alcohol-free' }))).toEqual(['arnold-palmer']);
  });

  it('needs every word to match and puts name matches first', () => {
    expect(ids(search(LIBRARY, { text: 'gin campari' }))).toEqual(['negroni']);
    expect(search(LIBRARY, { text: 'gin zzz' })).toEqual([]);
    expect(ids(search(LIBRARY, { text: 'sour' }))[0]).toBe('whiskey-sour');
  });

  it('combines filters', () => {
    expect(ids(search(LIBRARY, { base: 'whiskey', family: 'negroni' }))).toEqual(['boulevardier']);
    expect(ids(search(LIBRARY, { glass: 'flute' }))).toEqual(['french-75']);
    expect(ids(search(LIBRARY, { ingredient: 'old-tom-gin' }))).toEqual(['french-75', 'negroni', 'tuxedo']);
    expect(ids(search(LIBRARY, { ingredient: 'gin' }))).toEqual(['french-75', 'negroni', 'tuxedo']);
  });

  it('returns the whole library, by name, for an empty query', () => {
    expect(search(LIBRARY, {})).toHaveLength(LIBRARY.length);
    expect(search(LIBRARY, { text: '  ' })[0]!.id).toBe('arnold-palmer');
  });
});

describe('collections', () => {
  it('has the nine the handbook promises', () => {
    expect(COLLECTIONS.map((c) => c.name)).toEqual([
      'The Classics', 'Refreshing', 'Spirit Forward', 'Bitter & Bold', 'Tropical', 'After Dinner',
      'Easy Three-Ingredient Cocktails', 'Alcohol-Free', 'Forgotten Classics',
    ]);
  });

  it('sorts drinks by rule', () => {
    expect(collection('alcohol-free')!.has(arnoldPalmer)).toBe(true);
    expect(collection('alcohol-free')!.has(negroni)).toBe(false);
    expect(collection('bitter-and-bold')!.has(negroni)).toBe(true);
    expect(collection('three-ingredients')!.has(negroni)).toBe(true);
    expect(collection('three-ingredients')!.has(arnoldPalmer)).toBe(false);
  });
});

describe('related drinks', () => {
  it('leads with the drink it riffs on', () => {
    expect(relatedTo(boulevardier, LIBRARY)[0]!.id).toBe('negroni');
    expect(relatedTo(negroni, LIBRARY)[0]!.id).toBe('boulevardier');
  });

  it('does not pad with strangers', () => {
    expect(ids(relatedTo(arnoldPalmer, LIBRARY))).toEqual([]);
  });
});
