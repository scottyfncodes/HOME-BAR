/**
 * The illustrated plate: every drink is drawn from its own data (glass, colour, ice,
 * garnish), so the picture can never show something the recipe does not say.
 *
 * Pure function, no DOM: returns the inner markup of an SVG with viewBox "0 0 100 120".
 * All inputs are closed enums or validated hex colours from the data build.
 */
import type { GarnishKind, Glass, Ice } from '../../domain/schema.ts';

export interface PlateSpec {
  glass: Glass;
  ice: Ice;
  /** Colour of the drink. */
  color: string;
  body: 'clear' | 'translucent' | 'cloudy' | 'opaque';
  head?: boolean;
  /** A second colour floated on top or sunk to the bottom. */
  accent?: string;
  accentAt?: 'top' | 'bottom';
  garnish: GarnishKind;
  /** Colour of a citrus garnish, when the recipe names the fruit. */
  garnishTint?: string;
}

export interface PlateTheme {
  ink: string;
  /** Fill of empty glass. */
  glass: string;
  foam: string;
  leaf: string;
  citrus: string;
  metal: string;
  copper: string;
  ceramic: string;
}

interface Shape {
  /** Closed outline of the vessel. */
  bowl: string;
  rim: [x1: number, x2: number, y: number];
  /** Stem: from the bowl's foot down to the base. */
  stem?: number;
  top: number;
  bottom: number;
  vessel?: 'metal' | 'copper' | 'ceramic';
  /** One soft highlight inside the left wall of the glass. */
  shine?: string;
  handle?: boolean;
}

const SHAPES: Record<Glass, Shape> = {
  coupe: { bowl: 'M16 34C16 54 32 64 50 64C68 64 84 54 84 34Z', rim: [16, 84, 34], stem: 64, top: 39, bottom: 64, shine: 'M22 40C23 47 26 52 31 55' },
  martini: { bowl: 'M12 32L88 32L50 70Z', rim: [12, 88, 32], stem: 70, top: 38, bottom: 70, shine: 'M25 39L35 50' },
  'nick-and-nora': { bowl: 'M30 26L70 26C70 52 62 66 50 66C38 66 30 52 30 26Z', rim: [30, 70, 26], stem: 66, top: 33, bottom: 66, shine: 'M35 33C35 43 37 51 41 56' },
  flute: { bowl: 'M39 14L61 14C61 52 58 74 50 78C42 74 39 52 39 14Z', rim: [39, 61, 14], stem: 78, top: 24, bottom: 78, shine: 'M43.5 22C43.5 38 44.5 52 46 62' },
  wine: { bowl: 'M27 22C22 50 30 72 50 74C70 72 78 50 73 22Z', rim: [27, 73, 22], stem: 74, top: 34, bottom: 74, shine: 'M32 30C30 43 32 55 37 62' },
  rocks: { bowl: 'M22 56L78 56L74 108L26 108Z', rim: [22, 78, 56], top: 65, bottom: 103, shine: 'M27.5 63L29 80' },
  highball: { bowl: 'M31 20L69 20L66 108L34 108Z', rim: [31, 69, 20], top: 30, bottom: 103, shine: 'M36 27L37 48' },
  hurricane: { bowl: 'M37 24C28 42 32 56 43 65C47 70 47 76 45 82L55 82C53 76 53 70 57 65C68 56 72 42 63 24Z', rim: [37, 63, 24], stem: 82, top: 32, bottom: 82, shine: 'M40.5 33C37 42 38 51 43 58' },
  mug: { bowl: 'M28 42L68 42L66 104C66 107 64 108 62 108L34 108C32 108 30 107 30 104Z', rim: [28, 68, 42], top: 51, bottom: 104, handle: true, shine: 'M33.5 50L34.5 66' },
  'copper-mug': { bowl: 'M24 52L72 52L70 105C70 107 68 108 66 108L30 108C28 108 26 107 26 105Z', rim: [24, 72, 52], top: 56, bottom: 104, vessel: 'copper', handle: true },
  julep: { bowl: 'M28 46L72 46L66 108L34 108Z', rim: [28, 72, 46], top: 48, bottom: 104, vessel: 'metal' },
  tiki: { bowl: 'M30 30C27 60 28 90 33 108L67 108C72 90 73 60 70 30Z', rim: [30, 70, 30], top: 33, bottom: 104, vessel: 'ceramic' },
  shot: { bowl: 'M38 74L62 74L59 108L41 108Z', rim: [38, 62, 74], top: 80, bottom: 104, shine: 'M42.5 80L43.3 91' },
  pint: { bowl: 'M29 24L71 24L66 108L34 108Z', rim: [29, 71, 24], top: 31, bottom: 103, shine: 'M34.5 31L36 52' },
};

const BODY_ALPHA = { clear: 0.62, translucent: 0.86, cloudy: 0.96, opaque: 1 } as const;

/** Deterministic pseudo-random in [0,1) so ice sits the same way every render. */
function rand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function ice(kind: Ice, s: Shape, t: PlateTheme): string {
  const [x1, x2] = s.rim;
  const mid = (x1 + x2) / 2;
  const cube = (cx: number, cy: number, size: number, rot: number) =>
    `<rect x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}" rx="1.6" transform="rotate(${rot} ${cx} ${cy})" fill="#fff" fill-opacity=".42" stroke="${t.ink}" stroke-opacity=".45" stroke-width=".9"/>`;
  if (kind === 'large-cube') return cube(mid, (s.top + s.bottom) / 2 + 2, Math.min(24, (x2 - x1) * 0.5), 8);
  if (kind === 'cubes') {
    const span = s.bottom - s.top;
    const rows = Math.max(2, Math.round(span / 15));
    let out = '';
    for (let r = 0; r < rows; r++) {
      const cy = s.top + 6 + (r * (span - 10)) / Math.max(1, rows - 1);
      const dx = (r % 2 ? 1 : -1) * (x2 - x1) * 0.13;
      out += cube(mid + dx, cy, 11.5, (r % 2 ? -14 : 12) + rand(r) * 8);
    }
    return out;
  }
  if (kind === 'crushed') {
    let out = '';
    const w = x2 - x1 - 10;
    for (let i = 0; i < 16; i++) {
      const cx = x1 + 5 + rand(i) * w;
      const cy = s.top - 3 + rand(i + 40) * Math.min(26, s.bottom - s.top);
      const r = 2.2 + rand(i + 80) * 1.8;
      out += `<path d="M${cx - r} ${cy}L${cx} ${cy - r}L${cx + r} ${cy - 0.4}L${cx + 0.6} ${cy + r}Z" fill="#fff" fill-opacity=".55" stroke="${t.ink}" stroke-opacity=".3" stroke-width=".6"/>`;
    }
    return out;
  }
  return '';
}

function garnish(kind: GarnishKind, s: Shape, t: PlateTheme, tint: string): string {
  const [x1, x2, y] = s.rim;
  const ink = t.ink;
  const stemmed = s.stem !== undefined;
  const pick = (ax: number, ay: number, bx: number, by: number) => `<path d="M${ax} ${ay}L${bx} ${by}" stroke="${ink}" stroke-width="1" stroke-linecap="round"/>`;
  switch (kind) {
    case 'citrus-twist':
      return `<path d="M${x2 - 9} ${y + 1}C${x2 - 3} ${y - 9} ${x2 + 8} ${y - 7} ${x2 + 7} ${y + 1}C${x2 + 6} ${y + 9} ${x2 - 1} ${y + 8} ${x2 + 1.5} ${y + 15}" fill="none" stroke="${tint}" stroke-width="3.4" stroke-linecap="round"/>`;
    case 'citrus-wheel':
    case 'cucumber': {
      const c = kind === 'cucumber' ? t.leaf : tint;
      const cx = x2 - 2;
      const cy = y - 1;
      let spokes = '';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        spokes += `M${cx} ${cy}L${cx + Math.cos(a) * 6.2} ${cy + Math.sin(a) * 6.2}`;
      }
      return `<circle cx="${cx}" cy="${cy}" r="8.6" fill="${c}" stroke="${ink}" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="6.4" fill="#fff" fill-opacity=".5"/><path d="${spokes}" stroke="${c}" stroke-width="1"/>`;
    }
    case 'citrus-wedge':
      return `<path d="M${x2 - 12} ${y - 2}A9.5 9.5 0 0 1 ${x2 + 6} ${y - 7}Z" fill="${tint}" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/>`;
    case 'cherry': {
      const cx = stemmed ? 50 : x1 + 13;
      const cy = stemmed ? s.top + 9 : y - 3;
      return `<path d="M${cx} ${cy - 3}C${cx + 1} ${cy - 10} ${cx + 5} ${cy - 13} ${cx + 9} ${cy - 13}" fill="none" stroke="${ink}" stroke-width="1" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4.4" fill="#8f1d2c" stroke="${ink}" stroke-width="1"/><circle cx="${cx - 1.4}" cy="${cy - 1.4}" r="1" fill="#fff" fill-opacity=".6"/>`;
    }
    case 'olive':
    case 'onion': {
      const bx = 50 + 4;
      const by = s.top + (stemmed ? 13 : 18);
      const ox = (x1 + 9 + bx) / 2 + 3;
      const oy = (y - 9 + by) / 2 + 3;
      const body = kind === 'olive'
        ? `<ellipse cx="${ox}" cy="${oy}" rx="5.2" ry="4" transform="rotate(38 ${ox} ${oy})" fill="#6f7a3a" stroke="${ink}" stroke-width="1"/><circle cx="${ox + 2.6}" cy="${oy + 2}" r="1.3" fill="#a8322a"/>`
        : `<circle cx="${ox}" cy="${oy}" r="4" fill="#f4efe2" stroke="${ink}" stroke-width="1"/>`;
      return pick(x1 + 9, y - 9, bx, by) + body;
    }
    case 'mint':
    case 'herb': {
      const leaf = (cx: number, cy: number, len: number, rot: number) =>
        `<path d="M${cx} ${cy}C${cx - len * 0.45} ${cy - len * 0.35} ${cx - len * 0.3} ${cy - len * 0.9} ${cx} ${cy - len}C${cx + len * 0.3} ${cy - len * 0.9} ${cx + len * 0.45} ${cy - len * 0.35} ${cx} ${cy}Z" transform="rotate(${rot} ${cx} ${cy})" fill="${t.leaf}" stroke="${ink}" stroke-width="1" stroke-linejoin="round"/>`;
      const bx = x2 - 13;
      const by = y + 2;
      return kind === 'herb' ? leaf(bx, by, 15, 14) : leaf(bx, by, 11, -34) + leaf(bx, by, 13, 4) + leaf(bx, by, 11, 40);
    }
    case 'pineapple': {
      const bx = x2 - 4;
      return `<path d="M${bx - 1} ${y - 9}L${bx - 5} ${y - 21}M${bx + 1} ${y - 9}L${bx + 2} ${y - 23}M${bx + 3} ${y - 9}L${bx + 9} ${y - 20}" stroke="${t.leaf}" stroke-width="2.4" stroke-linecap="round"/><path d="M${bx - 8} ${y + 4}L${bx + 1} ${y - 11}L${bx + 9} ${y + 2}Z" fill="${t.citrus}" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/>`;
    }
    case 'berries': {
      const bx = x2 - 16;
      return pick(bx - 6, y - 6, bx + 16, y - 2) + [0, 6.5, 13].map((d, i) => `<circle cx="${bx + d}" cy="${y - 4.5 + (i % 2)}" r="3.4" fill="#4a1f3d" stroke="${ink}" stroke-width=".9"/>`).join('');
    }
    case 'celery': {
      const bx = x2 - 13;
      return `<path d="M${bx} ${y + 14}L${bx + 3} ${y - 20}" stroke="${t.leaf}" stroke-width="4.5" stroke-linecap="round"/><path d="M${bx + 3} ${y - 20}l-6 -6m6 6l1 -8m-1 8l7 -5" stroke="${t.leaf}" stroke-width="2" stroke-linecap="round"/>`;
    }
    case 'nutmeg':
    case 'bitters':
    case 'coffee-beans': {
      const mid = (x1 + x2) / 2;
      const yy = s.top + (stemmed ? 2.6 : 3);
      if (kind === 'coffee-beans') {
        return [-6, 0, 6].map((d, i) => `<ellipse cx="${mid + d}" cy="${yy + (i === 1 ? -0.6 : 0.4)}" rx="2.4" ry="1.6" transform="rotate(${-25 + i * 25} ${mid + d} ${yy})" fill="#4a2a1a"/>`).join('');
      }
      const c = kind === 'nutmeg' ? '#8a5a2b' : '#9a2f22';
      return [-9, -4, 1, 6, 10].map((d, i) => `<circle cx="${mid + d}" cy="${yy + (i % 2 ? 0.8 : -0.5)}" r="${kind === 'nutmeg' ? 0.8 : 1.1}" fill="${c}"/>`).join('');
    }
    case 'salt-rim':
    case 'sugar-rim':
      return `<path d="M${x1 + 1} ${y}L${x2 - 1} ${y}" stroke="#fffaf0" stroke-width="4.2" stroke-linecap="round"/><path d="M${x1 + 1} ${y}L${x2 - 1} ${y}" stroke="${ink}" stroke-opacity=".35" stroke-width="4.2" stroke-linecap="round" stroke-dasharray=".1 3.1"/>`;
    default:
      return '';
  }
}

export function drawPlate(spec: PlateSpec, t: PlateTheme, uid: string): string {
  const s = SHAPES[spec.glass];
  const [x1, x2, y] = s.rim;
  const clip = `hb-plate-${uid}`;
  const ink = t.ink;
  const vesselFill = s.vessel === 'copper' ? t.copper : s.vessel === 'metal' ? t.metal : s.vessel === 'ceramic' ? t.ceramic : t.glass;
  const blended = spec.ice === 'blended';
  const liquidTop = blended ? s.top - 3 : s.top;
  const tint = spec.garnishTint ?? t.citrus;

  let out = `<clipPath id="${clip}"><path d="${s.bowl}"/></clipPath>`;

  // Garnishes that sit behind the rim are drawn first so the glass line crosses them.
  const behind = spec.garnish === 'citrus-wheel' || spec.garnish === 'cucumber' || spec.garnish === 'citrus-wedge' || spec.garnish === 'pineapple' || spec.garnish === 'celery';
  if (behind) out += garnish(spec.garnish, s, t, tint);

  if (s.handle) out += `<path d="M${x2 - 1} ${y + 12}C${x2 + 17} ${y + 12} ${x2 + 17} ${y + 44} ${x2 - 2} ${y + 44}" fill="none" stroke="${s.vessel ? vesselFill : ink}" stroke-width="${s.vessel ? 5 : 1.8}" stroke-linecap="round"/>` + (s.vessel ? `<path d="M${x2 - 1} ${y + 12}C${x2 + 17} ${y + 12} ${x2 + 17} ${y + 44} ${x2 - 2} ${y + 44}" fill="none" stroke="${ink}" stroke-width="1" stroke-opacity=".35"/>` : '');

  out += `<path d="${s.bowl}" fill="${vesselFill}"/>`;

  if (!s.vessel) {
    out += `<g clip-path="url(#${clip})">`;
    out += `<rect x="0" y="${liquidTop}" width="100" height="${s.bottom - liquidTop}" fill="${spec.color}" fill-opacity="${BODY_ALPHA[spec.body]}"/>`;
    if (spec.accent) {
      const h = Math.max(6, (s.bottom - liquidTop) * 0.26);
      const ay = spec.accentAt === 'bottom' ? s.bottom - h : liquidTop;
      out += `<rect x="0" y="${ay}" width="100" height="${h}" fill="${spec.accent}" fill-opacity=".9"/>`;
    }
    out += ice(spec.ice, s, t);
    if (spec.head || blended) out += `<rect x="0" y="${liquidTop}" width="100" height="${blended ? 4 : 5.5}" fill="${t.foam}" fill-opacity="${blended ? 0.55 : 1}"/>`;
    if (s.shine) out += `<path d="${s.shine}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.7" stroke-linecap="round"/>`;
    out += `</g>`;
  } else {
    // An opaque vessel shows only what rises above the rim.
    out += `<ellipse cx="${(x1 + x2) / 2}" cy="${y}" rx="${(x2 - x1) / 2 - 1}" ry="3.2" fill="${spec.color}"/>`;
    if (spec.ice !== 'none') out += ice('crushed', { ...s, top: y - 1, bottom: y + 6 }, t);
    if (s.vessel === 'metal') out += `<path d="M${x1 + 1} ${y + 7}L${x2 - 1} ${y + 7}M${x1 + 5} ${s.bottom - 2}L${x2 - 5} ${s.bottom - 2}" stroke="${ink}" stroke-opacity=".3" stroke-width="1"/>`;
    if (s.vessel === 'ceramic') out += `<path d="M39 58q4 -5 8 0M53 58q4 -5 8 0M40 80l5 4l5 -4l5 4l5 -4" fill="none" stroke="${ink}" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  out += `<path d="${s.bowl}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>`;
  if (s.stem !== undefined) out += `<path d="M50 ${s.stem}L50 106M33 108Q50 101.5 67 108Z" fill="${t.glass}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>`;
  else if (!s.vessel) out += `<path d="M${x1 + (s.bottom - y) * 0.075 + 1.6} ${s.bottom}L${x2 - (s.bottom - y) * 0.075 - 1.6} ${s.bottom}" stroke="${ink}" stroke-opacity=".35" stroke-width="1"/>`;

  // Hot drinks in a mug get two threads of steam.
  if (spec.glass === 'mug' && spec.ice === 'none') out += `<path d="M42 34q-3 -5 0 -9t0 -9M55 34q-3 -5 0 -9t0 -9" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/>`;

  if (!behind) out += garnish(spec.garnish, s, t, tint);
  return out;
}
