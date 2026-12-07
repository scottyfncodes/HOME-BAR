import { describe, expect, it } from 'vitest';
import { createMatcher } from '../src/domain/matching.ts';
import { arnoldPalmer, boulevardier, caipirinha, daiquiri, drink, ml, negroni, paloma, sidecar, tuxedo, whiskeySour } from './fixtures.ts';

describe('matching a line', () => {
  it('is exact when the bar holds the named ingredient', () => {
    const m = createMatcher(['campari', 'sweet-vermouth', 'london-dry-gin']).cocktail(negroni);
    expect(m.lines[1]).toEqual({ status: 'have', how: 'exact' });
  });

  it('accepts a declared kind of a family and says which bottle', () => {
    const m = createMatcher(['old-tom-gin', 'campari', 'sweet-vermouth']).cocktail(negroni);
    expect(m.lines[0]).toEqual({ status: 'have', how: 'kind', using: 'old-tom-gin' });
    expect(m.bucket).toBe('ready');
  });

  it('never matches a family the other way: gin on the shelf is not Old Tom', () => {
    const m = createMatcher(['london-dry-gin', 'dry-vermouth', 'orange-bitters']).cocktail(tuxedo);
    expect(m.lines[0]).toMatchObject({ status: 'swap', using: ['london-dry-gin'] });
    expect(m.bucket).toBe('twist');
  });

  it('prepares what can be prepared: lime juice from limes, syrup from sugar', () => {
    const m = createMatcher(['bourbon', 'lemon', 'sugar']).cocktail(whiskeySour);
    expect(m.lines[1]).toMatchObject({ status: 'have', how: 'made', using: ['lemon'] });
    expect(m.lines[2]).toMatchObject({ status: 'have', how: 'made', using: ['sugar'] });
    expect(m.bucket).toBe('ready');
  });

  it('prepares from more than one thing only when all are there', () => {
    expect(createMatcher(['tea', 'lemon', 'sugar']).cocktail(arnoldPalmer).bucket).toBe('ready');
    expect(createMatcher(['tea', 'lemon']).cocktail(arnoldPalmer).missing).toEqual(['lemonade']);
  });

  it('treats water as always on hand', () => {
    const toddy = drink('toddy', [ml('bourbon', 45), ml('water', 120)]);
    expect(createMatcher(['bourbon']).cocktail(toddy).bucket).toBe('ready');
  });
});

describe('substitutions', () => {
  it('offers a listed stand-in and files the drink under a twist, with the reason', () => {
    const m = createMatcher(['brandy', 'triple-sec', 'lemon']).cocktail(sidecar);
    expect(m.bucket).toBe('twist');
    expect(m.swaps).toEqual([{ want: 'cognac', using: ['brandy'], note: 'Any good aged grape brandy stands in for Cognac.' }]);
  });

  it('is directional: Cognac satisfies a brandy line outright, as a kind', () => {
    const crusta = drink('crusta', [ml('brandy', 50), ml('lemon-juice', 15)]);
    expect(createMatcher(['cognac', 'lemon']).cocktail(crusta).bucket).toBe('ready');
  });

  it('respects a strict line', () => {
    const m = createMatcher(['rhum-agricole', 'lime', 'sugar']).cocktail(caipirinha);
    expect(m.lines[0]).toEqual({ status: 'missing' });
    expect(m.bucket).toBe('almost');
  });

  it('uses a stand-in the recipe itself names before the general rules', () => {
    const sazerac = drink('sazerac', [ml('cognac', 50, { subs: [{ use: 'rye-whiskey', note: 'Rye is the modern standard.' }] }), ml('absinthe', 10)]);
    const m = createMatcher(['rye-whiskey', 'brandy', 'absinthe']).cocktail(sazerac);
    expect(m.swaps[0]).toMatchObject({ using: ['rye-whiskey'], note: 'Rye is the modern standard.' });
  });

  it('needs every part of a compound stand-in', () => {
    expect(createMatcher(['tequila-blanco', 'lime', 'salt', 'grapefruit', 'soda-water']).cocktail(paloma).bucket).toBe('twist');
    expect(createMatcher(['tequila-blanco', 'lime', 'salt', 'grapefruit']).cocktail(paloma).missing).toEqual(['grapefruit-soda']);
  });

  it('will not stand in with something the recipe already uses', () => {
    const both = drink('both', [ml('bourbon', 30), ml('rye-whiskey', 30)]);
    const m = createMatcher(['rye-whiskey']).cocktail(both);
    expect(m.lines[0]).toEqual({ status: 'missing' });
  });

  it('will not let one bottle stand in for two lines', () => {
    const grog = drink('grog', [ml('jamaican-rum', 30), ml('aged-rum', 30), ml('lime-juice', 20)]);
    const m = createMatcher(['dark-rum', 'lime']).cocktail(grog);
    expect(m.lines.filter((l) => l.status === 'swap')).toHaveLength(1);
    expect(m.missing).toHaveLength(1);
    expect(m.bucket).toBe('almost');
  });
});

describe('buckets', () => {
  it('is Almost There with one or two required ingredients missing, and names them', () => {
    const m = createMatcher(['london-dry-gin']).cocktail(negroni);
    expect(m.bucket).toBe('almost');
    expect(m.missing).toEqual(['campari', 'sweet-vermouth']);
    expect(m.completeness).toBeCloseTo(1 / 3);
  });

  it('is out of reach when nothing is covered or three are missing', () => {
    expect(createMatcher([]).cocktail(negroni).bucket).toBe('out-of-reach');
    expect(createMatcher(['campari']).cocktail(boulevardier).bucket).toBe('almost');
    expect(createMatcher(['salt']).cocktail(paloma).bucket).toBe('out-of-reach');
  });

  it('never lets an optional line or a garnish hold a drink back', () => {
    const withGarnish = { ...daiquiri, garnish: [{ text: 'Lime wheel', ingredient: 'lime' }, { text: 'A paper umbrella' }] };
    const m = createMatcher(['white-rum', 'bottled-lime-juice', 'sugar']).cocktail(withGarnish);
    expect(m.bucket).toBe('twist');
    expect(m.garnish).toEqual(['missing', 'untracked']);
    const sour = createMatcher(['bourbon', 'lemon', 'sugar']).cocktail(whiskeySour);
    expect(sour.lines[3]).toEqual({ status: 'missing' });
    expect(sour.missing).toEqual([]);
    expect(sour.bucket).toBe('ready');
  });
});
