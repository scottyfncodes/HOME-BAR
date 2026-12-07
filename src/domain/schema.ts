/**
 * Validated shapes for the cocktail library. The data build (scripts/build-data.ts)
 * parses every file through these, so a recipe that reaches the app is known-good.
 */
import { z } from 'zod';

export const UNITS = ['ml', 'dash', 'drop', 'barspoon', 'tsp', 'pinch', 'count', 'top', 'rinse', 'float', 'splash', 'text'] as const;
export type Unit = (typeof UNITS)[number];

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export const lineSchema = z
  .object({
    ingredient: slug,
    /** Omitted for "top with", "rinse" and free-text amounts. */
    amount: z.number().positive().optional(),
    /** Upper end of a range ("45-60 ml"). */
    max: z.number().positive().optional(),
    unit: z.enum(UNITS),
    /** For `count`: what is counted ("leaves", "wedges"). For `text`: the whole phrase ("A few drops"). */
    label: z.string().min(1).optional(),
    /** How the source names it when that is more specific than our ingredient ("Champagne"). */
    as: z.string().min(1).optional(),
    note: z.string().min(1).optional(),
    optional: z.boolean().optional(),
    /** The ingredient defines the drink: never offer a substitution for it. */
    strict: z.boolean().optional(),
    /** Stand-ins the source itself allows for this recipe. */
    subs: z.array(z.object({ use: slug, note: z.string().optional() })).optional(),
  })
  .strict();
export type Line = z.infer<typeof lineSchema>;

/** The source every Home Bar original names: created for this handbook, not taken from anyone. */
export const ORIGINAL_SOURCE = 'Home Bar Original';

/** The factual layer: what goes in the glass, and where that came from. */
export const sourceRecipeSchema = z
  .object({
    id: slug,
    name: z.string().min(1),
    aka: z.array(z.string().min(1)).optional(),
    source: z.object({ name: z.string().min(1), url: z.string().url().nullable() }).strict(),
    /**
     * How the recipe reached this repository: imported from Bar Assistant, entered by hand
     * from a published source, or created for Home Bar (an original, with no outside source).
     */
    via: z.enum(['bar-assistant', 'manual', 'original']),
    iba: z.enum(['unforgettables', 'contemporary', 'new-era']).optional(),
    lines: z.array(lineSchema).min(1),
    /** The source's own garnish wording, kept as a reference for the editorial layer. */
    garnishText: z.string().optional(),
    /** Where a line was corrected against the cited source, and why. */
    corrections: z.array(z.string()).optional(),
  })
  .strict();
export type SourceRecipe = z.infer<typeof sourceRecipeSchema>;

export const GLASSES = ['coupe', 'martini', 'nick-and-nora', 'rocks', 'highball', 'flute', 'wine', 'mug', 'copper-mug', 'julep', 'hurricane', 'tiki', 'shot', 'pint'] as const;
export type Glass = (typeof GLASSES)[number];

export const ICE = ['none', 'cubes', 'large-cube', 'crushed', 'blended'] as const;
export type Ice = (typeof ICE)[number];

export const METHODS = ['shaken', 'stirred', 'built', 'blended', 'swizzled', 'layered'] as const;
export type Method = (typeof METHODS)[number];

export const FAMILIES = [
  'old-fashioned', 'manhattan', 'martini', 'negroni', 'sour', 'daisy', 'collins', 'fizz', 'highball', 'mule',
  'spritz', 'sparkling', 'tiki', 'flip', 'cream', 'julep', 'smash', 'swizzle', 'toddy', 'duo', 'savory', 'punch', 'shot',
] as const;
export type Family = (typeof FAMILIES)[number];

export const FLAVORS = [
  'bright', 'bitter', 'sweet', 'dry', 'herbal', 'smoky', 'fruity', 'tropical', 'creamy', 'rich',
  'spiced', 'floral', 'coffee', 'savory', 'refreshing', 'boozy', 'nutty', 'minty',
] as const;
export type Flavor = (typeof FLAVORS)[number];

export const ERAS = ['classic', 'forgotten-classic', 'modern-classic', 'contemporary'] as const;
export type Era = (typeof ERAS)[number];

export const OCCASIONS = ['aperitivo', 'after-dinner', 'brunch', 'party', 'winter-warmer'] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const GARNISH_KINDS = [
  'none', 'citrus-twist', 'citrus-wheel', 'citrus-wedge', 'cherry', 'olive', 'onion', 'mint', 'herb',
  'pineapple', 'berries', 'cucumber', 'celery', 'nutmeg', 'coffee-beans', 'salt-rim', 'sugar-rim', 'bitters',
] as const;
export type GarnishKind = (typeof GARNISH_KINDS)[number];

export const CITRUS = ['lemon', 'lime', 'orange', 'grapefruit'] as const;
export type Citrus = (typeof CITRUS)[number];

const hex = z.string().regex(/^#[0-9a-f]{6}$/);

/** How the drink looks in the glass, for the illustrated plate. */
export const lookSchema = z
  .object({
    color: hex,
    body: z.enum(['clear', 'translucent', 'cloudy', 'opaque']),
    /** A foamy or creamy head (egg white, cream float, beer). */
    head: z.boolean().optional(),
    /** A second colour that sits on top or sinks (New York Sour float, Tequila Sunrise). */
    accent: hex.optional(),
    accentAt: z.enum(['top', 'bottom']).optional(),
    garnish: z.enum(GARNISH_KINDS),
    /** Which citrus a twist, wheel or wedge is cut from. */
    citrus: z.enum(CITRUS).optional(),
  })
  .strict();
export type Look = z.infer<typeof lookSchema>;

/** Everything Home Bar writes itself: the words, the classification and the picture. */
export const editorialSchema = z
  .object({
    id: slug,
    description: z.string().min(40).max(220),
    steps: z.array(z.string().min(12).max(260)).min(1).max(8),
    glass: z.enum(GLASSES),
    ice: z.enum(ICE),
    method: z.enum(METHODS),
    family: z.enum(FAMILIES),
    flavors: z.array(z.enum(FLAVORS)).min(2).max(4),
    era: z.enum(ERAS),
    occasions: z.array(z.enum(OCCASIONS)).max(2).optional(),
    difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    minutes: z.number().int().min(1).max(30),
    garnish: z.array(z.object({ text: z.string().min(2).max(80), ingredient: slug.optional() }).strict()).max(3),
    look: lookSchema,
    history: z.object({ text: z.string().min(40).max(420), source: z.string().url() }).strict().optional(),
    /** The drink this one is a deliberate variation on. */
    riffOn: slug.optional(),
    /** How many people the measures serve, for a bowl or a jug. Absent means one drink. */
    serves: z.number().int().min(2).max(12).optional(),
  })
  .strict();
export type Editorial = z.infer<typeof editorialSchema>;

export const STRENGTHS = ['alcohol-free', 'low', 'medium', 'strong'] as const;
export type Strength = (typeof STRENGTHS)[number];

/** What the app ships: source facts + editorial + values derived by the build. */
export const cocktailSchema = sourceRecipeSchema
  .omit({ garnishText: true })
  .extend(editorialSchema.omit({ id: true }).shape)
  .extend({
    base: z.string().nullable(),
    strength: z.enum(STRENGTHS),
    /** Estimated strength as served, % ABV, after dilution. */
    abv: z.number().min(0).max(60),
  });
export type Cocktail = z.infer<typeof cocktailSchema>;
