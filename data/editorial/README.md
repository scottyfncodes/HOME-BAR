# The editorial layer

One file per cocktail, `data/editorial/<id>.json`, holding everything Home Bar says in its
own words: the description, the method, how the drink is classified and how its
illustrated plate is drawn. The facts (name, measures, source) live in `data/recipes/`
(imported) and `data/manual/` (hand-entered) and are never repeated or changed here.

Validate with `node scripts/build-data.ts --check <id> <id> …`. The shape is
`editorialSchema` in `src/domain/schema.ts`.

## Voice

A well-kept cocktail handbook: warm, knowledgeable, plain-spoken, now and then dryly
funny. Written for someone standing in their kitchen with a shaker.

- American spelling (flavor, color). Sentence case.
- No marketing words (elevate, perfect, ultimate, iconic, delicious, indulgent, crafted),
  no exclamation marks, no emoji, no em dashes, no "this cocktail is…" openers.
- Never invent a fact. If you are not sure, leave it out.

## Fields

**description** (40 to 220 characters). What it tastes like and when you would want it, in
one or two sentences. Not a list of the ingredients, not history.

**steps** (2 to 6). Imperative, one action per step, in the order a person does them.
- Name ingredients, never amounts: the recipe shows the measures and rescales them.
- Use only what is in the recipe's lines and your garnish. Never add an ingredient.
- Be specific about technique: "Shake hard with ice for 10 to 12 seconds", "Stir with ice
  for 20 to 30 seconds", "Strain into a chilled coupe", "Top with the soda water".
- Egg white or aquafaba: shake once without ice, then again with ice.
- Chill the glass first when the drink is served without ice.
- The last step is usually the garnish.
- Follow the source's method where it is recorded (see References below).

**glass**: coupe, martini, nick-and-nora, rocks, highball, flute, wine, mug (heatproof, for
hot drinks), copper-mug, julep, hurricane, tiki, shot, pint. "Cocktail glass" means coupe
unless the drink is a Martini or one of its close relatives (then martini). "Old fashioned
glass" and "tumbler" mean rocks. "Collins glass" means highball.

**ice** (what is in the glass when served): none, cubes, large-cube, crushed, blended.

**method**: shaken, stirred (in a mixing glass, then strained), built (made in the serving
glass), blended, swizzled, layered.

**family**: old-fashioned (spirit, sugar, bitters), manhattan (spirit, vermouth or amaro,
stirred, served up), martini (clear spirit and vermouth or aromatised wine, stirred),
negroni (spirit, bitter, vermouth), sour (spirit, citrus, sugar), daisy (a sour sweetened
with a liqueur: Margarita, Sidecar, Cosmopolitan), collins (a sour lengthened with soda,
on ice), fizz (a shaken sour topped with soda, no ice), highball (spirit and a mixer),
mule (spirit, lime, ginger beer), spritz (bitter or liqueur, sparkling wine, soda),
sparkling (topped with sparkling wine), tiki (rum-led, layered tropical), flip (whole egg
or yolk), cream (cream or cream liqueur), julep, smash (muddled herb, citrus, spirit),
swizzle, toddy (hot), duo (two ingredients, spirit and liqueur, on ice), savory (tomato,
brine, spice), punch (fruit-juice led long drink that fits nowhere else), shot.

**flavors** (2 to 4, most prominent first): bright, bitter, sweet, dry, herbal, smoky,
fruity, tropical, creamy, rich, spiced, floral, coffee, savory, refreshing, boozy, nutty,
minty.

**era**
- `classic`: in print before about 1960 and still widely made.
- `forgotten-classic`: in print before about 1960 and rarely seen on a menu today.
- `modern-classic`: created from about 1960 to 2010 and now made everywhere.
- `contemporary`: more recent, or a house recipe without wide adoption; all the
  alcohol-free recipes that are not old standards.

**occasions** (optional, at most 2): aperitivo, after-dinner, brunch, party, winter-warmer.

**difficulty**: 1 poured or stirred, nothing to learn. 2 shaken and strained, muddled, or
an egg white. 3 several techniques, a blender, a swizzle, layering, or seven or more
ingredients.

**minutes**: honest hands-on time, usually 2 to 6.

**garnish** (0 to 3 items): `{ "text": "Orange twist", "ingredient": "orange" }`. Take it
from the source's garnish. Add `ingredient` when the garnish is something in the taxonomy
(`src/domain/ingredients.ts`): lemon, lime, orange, grapefruit, mint, basil,
cocktail-cherry, olive, cocktail-onion, cucumber, celery, nutmeg, cinnamon, coffee-beans,
pineapple, raspberry, blackberry, strawberry, salt, sugar, angostura-bitters. No garnish
is `[]`.

**look** (drives the illustration)
- `color`: lowercase hex of the liquid as served. Keep to the house palette so plates sit
  together: stirred clear `#ebe6d0`; white-spirit citrus sour `#ece4b4`; whiskey or aged
  spirit sour `#e2b45a`; honey gold `#e0b24e`; stirred brown, vermouth-led `#8e3a22`;
  stirred brown, spirit-led `#b46a2a`; Campari red `#a3301f`; Aperol orange `#ee8a3a`;
  orange juice `#f0a43a`; pineapple or tiki gold `#e9c55a`; grapefruit pink `#f0a58c`;
  cranberry or grenadine pink-red `#d9546a`; raspberry pink `#e58a9b`; tomato `#b5391f`;
  cola `#4a2a1c`; coffee `#3a2418`; cream `#efe2c8`; coffee with cream `#b08a66`; mint
  green `#b9cf8e`; Chartreuse yellow-green `#d3d68a`; blue curaçao `#4aa6c9`; red wine
  `#6a1b2a`; pale sparkling `#f0dfa0`; soda-clear `#eef0d6`; ginger beer `#e8dcae`;
  violet `#b9a3cf`. Pick the nearest; mix only when none fits.
- `body`: clear, translucent, cloudy (citrus, shaken), opaque (cream, tomato, coffee).
- `head: true` for an egg-white or aquafaba foam, a cream float, beer, or an espresso crema.
- `accent` + `accentAt`: a second color floating on `top` (red wine on a New York Sour, a
  dark rum float) or sunk to the `bottom` (grenadine in a Tequila Sunrise).
- `garnish`: none, citrus-twist, citrus-wheel, citrus-wedge, cherry, olive, onion, mint,
  herb, pineapple, berries, cucumber, celery, nutmeg, coffee-beans, salt-rim, sugar-rim,
  bitters (dashes on a foam). One only: the most visible.
- `citrus`: lemon, lime, orange or grapefruit. Required with a citrus garnish, otherwise omit.

**history** (optional): `{ "text": "…", "source": "https://en.wikipedia.org/wiki/…" }`,
40 to 420 characters. Include it only when the drink has its own Wikipedia article (or a
clearly dedicated section) and you have read it for this purpose:

    curl -s "https://en.wikipedia.org/w/index.php?title=Whiskey_sour&action=raw"

Say only what the article says, in your own words, keeping its hedges ("is said to",
"one account"). Prefer what is documented (first appearance in print, a named book or
bar, a year) over legend. Nothing from memory. No article, or nothing solid in it: leave
`history` out.

**riffOn** (optional): the id of the library drink this one deliberately varies
(`boulevardier` → `negroni`, `tommys-margarita` → `margarita`). Only when the lineage is
plain from the recipe or the article.
