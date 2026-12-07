import { useId } from 'react';
import type { Citrus, Cocktail } from '../domain/schema.ts';
import { drawPlate, type PlateTheme } from './plate/drawPlate.ts';

const THEME: PlateTheme = {
  ink: '#2b2622', glass: 'rgba(255,255,255,.6)', foam: '#fbf5e6', leaf: '#5f6b3a',
  citrus: '#e2a63b', metal: '#c9c5bb', copper: '#b46a3c', ceramic: '#7a5a44',
};

const CITRUS_TINT: Record<Citrus, string> = { lemon: '#e6c04a', lime: '#9aae4a', orange: '#e08a2e', grapefruit: '#e9967a' };

/**
 * The drink's picture, drawn from its own data. Decorative: the name always sits beside it.
 * drawPlate only receives closed enums and hex colours validated by the data build.
 */
export function Plate({ c, className = '' }: { c: Cocktail; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { look } = c;
  const markup = drawPlate(
    { glass: c.glass, ice: c.ice, color: look.color, body: look.body, head: look.head, accent: look.accent, accentAt: look.accentAt, garnish: look.garnish, garnishTint: look.citrus ? CITRUS_TINT[look.citrus] : undefined },
    THEME,
    uid,
  );
  return <svg className={`plate ${className}`} viewBox="0 0 100 120" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: markup }} />;
}
