import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import palette from '../public/assets/brand/palette.json' with { type: 'json' };

// The identity's palette is the source; the stylesheet tokens must not drift from it.
describe('brand palette', () => {
  const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
  const token = (name: string) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))?.[1];
  it.each([
    ['paper', palette.background],
    ['card', palette.surface],
    ['ox', palette.primary],
    ['amber', palette.accent],
    ['ink', palette.text],
  ])('--%s matches the identity', (name, hex) => {
    expect(token(name)).toBe(hex);
  });
});
