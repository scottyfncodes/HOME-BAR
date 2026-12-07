# Home Bar

A mobile-first home bartending handbook by HaveAnApp. You tell it what is on your shelf; it tells you
what you can make, what you nearly can, and what one more bottle would open up. It is a handbook, not
a shop, a social network or a chatbot. There is no account, no server and no AI at runtime.

## Commands

| | |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | validate and build the library (`prebuild`), typecheck, build to `dist/` |
| `npm test` | vitest unit tests (`tests/*.test.ts`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run data` | rebuild `src/data/cocktails.json` from `data/` (add `-- --check [ids]` to validate only) |
| `npm run data:ingest -- <checkout>` | re-import `data/recipes/` from a `bar-assistant/data` checkout |

Node 22.18+ (scripts and tests run TypeScript directly; imports carry their `.ts`/`.tsx` extension).

## Decisions

- **Static SPA: Vite + React 19 + react-router + zod, on Vercel.** Everything the app does is a pure
  function of the library and the shelf, so there is nothing for a server to do. That keeps the
  running cost at zero and the app fully usable offline. `vercel.json` holds the SPA rewrite and the
  security headers (CSP `default-src 'self'`; nothing is loaded from another origin).
- **Local-first.** All personal data lives in `localStorage` under `home-bar/v1`, parsed through a zod
  schema on load (`src/store/state.ts`); a value that fails to parse is set aside under
  `home-bar/v1.rejected` rather than overwritten. About has backup, restore and erase. The document is
  versioned (`version: 2` added My Recipes); `migrate()` in `state.ts` brings older saves up without
  dropping anything, and unrecognised fields are kept rather than stripped.
- **My Recipes are the person's, not the library's.** Three kinds of recipe exist: the library
  (published and historical), Home Bar Originals (ours, in `data/originals`) and My Recipes (the
  person's, in their saved state, `src/domain/myRecipes.ts`). My Recipes never enter `data/`,
  `cocktails.json`, the taxonomy, search, collections, strength or any count on screen. Their
  ingredients are free text; volumes are kept in the unit typed (oz or ml). Ids (`mine-…`) are minted
  once and never change. A variation records `basedOn: { id, name }` and never alters its source.
  Routes: `/bar/recipes/:id`, `/bar/recipes/new` (`?from=<library id>` for a variation),
  `/bar/recipes/:id/edit` and `/bar/recipes/:id/make`. The editor uses the data router's `useBlocker`
  (`main.tsx`) to ask before unsaved changes are lost.
- **No AI.** Matching, substitution and unlock counts are deterministic and explainable. Nothing is
  hardcoded: every count on screen is computed from the library and the shelf.
- **No UI or CSS framework.** Plain CSS with tokens in `src/styles/tokens.css`; `tests/palette.test.ts`
  holds them to `public/assets/brand/palette.json`. Fonts (Fraunces, Instrument Sans) are self-hosted.
- **Hand-written service worker** (`src/sw.js`, stamped by the plugin in `vite.config.ts` with the list
  and hash of built files). No PWA dependency.
- **Illustrated plates, not photographs.** Each drink's picture is drawn from its `look` (glass, colour,
  body, garnish) by `src/ui/Plate.tsx`. No photograph was licensed or copied.

Four runtime dependencies: react, react-dom, react-router-dom, zod. Add another only when it clearly
earns its place.

## Layout

```
data/                 the source of truth for the library (see below)
scripts/              ingest-bar-assistant.ts, build-data.ts
src/domain/           pure logic, no React: taxonomy, matching, substitutions, unlocks, units,
                      batching, search, strength, related. Unit-tested.
src/store/            state schema, reducer-style actions, localStorage persistence
src/screens/          one file per route
src/ui/               shared components (Screen, Sheet, DrinkRow, Filters, Plate, Measure, Brand)
src/styles/           tokens.css, base.css, components.css, screens.css
tests/                vitest unit tests + gitcraft.features.json (browser feature checks)
art-direction/        the approved look ("The Handbook") and the shot scripts used to review it
public/assets/        brand and icon files (generated; wired in from icons.snippet.json)
```

Collections are rules over the library in `src/domain/collections.ts`, never hand-picked lists. Low & No
(alcohol-free, or at most half a measure of spirit and one standard drink) replaces the old Alcohol-Free
collection, whose address still resolves; Forgotten Classics and From the Old Books never share a drink.

Navigation has four destinations and no more: My Bar, Make, Explore, Favorites. Recipe, Bartender
Mode, Ingredient, Expand Your Bar, Shopping and About hang off those.

## The library

`src/data/cocktails.json` is generated. Never edit it by hand; change its inputs and run `npm run data`.

- `data/selection.json` names which Bar Assistant recipes are imported, with any rename, alias,
  per-line patch or replacement. Every change to an imported recipe carries a `corrections` note that
  ships with the recipe.
- `data/recipes/<id>.json` are imported **facts**: name, measured lines, the garnish wording and the
  publisher the dataset cites. Written only by `scripts/ingest-bar-assistant.ts`.
- `data/manual/<id>.json` are recipes entered by hand in the same shape, each with its source.
- `data/originals/<id>.json` are **Home Bar Originals**: drinks created for this handbook, `via: 'original'`,
  source `{ name: 'Home Bar Original', url: null }`. The build refuses an original with a history note,
  an IBA tag, corrections or an alias. Give each a name of its own, never an established drink's, and
  keep the mark ("Original" on rows, "Home Bar Original" on the recipe) wherever it appears. Make one
  only where no reliable published recipe exists; never attribute one to a published source.
- `data/editorial/<id>.json` are **our words and calls**: description, steps, glass, ice, method,
  family, flavours, era, difficulty, garnish, the plate's `look`, and an optional `history` note that
  must cite the page it came from. A drink with no reliable account has no history note; do not write one.
- `data/ingredient-map.json` translates dataset ingredient ids into the taxonomy.

`scripts/build-data.ts` refuses to write the library unless every recipe parses against
`src/domain/schema.ts`, every ingredient and stand-in is in the taxonomy, names and aliases are unique
and every recipe has editorial. It fails loudly instead of shipping a guess. Strength is estimated from
the lines (`src/domain/strength.ts`), never typed in.

## Matching

`src/domain/ingredients.ts` is the taxonomy: every ingredient has one id, a shelf category and
optionally a parent (`bourbon` is a `whiskey`). `src/domain/matching.ts` resolves each recipe line as
one of, in order:

1. **exact** - the ingredient is on the shelf;
2. **category** - a declared kind of it is on the shelf (London dry for gin), or what it is made
   from (limes for lime juice);
3. **substitution** - a stand-in from `src/domain/substitutions.ts`, each with a written reason and
   what it changes;
4. **missing**.

A drink is Ready to Pour only when every required line is exact or category; one that needs a
stand-in is With a Twist and says so everywhere it appears; missing one or two is Almost There.
Optional lines and garnishes never block a drink. Keep that honesty: never present a substituted or
incomplete drink as the real thing.

`src/domain/unlocks.ts` computes what each purchase would open up from the current shelf.

## Look

The approved direction is **The Handbook** (`art-direction/`): parchment paper, oxblood, olive, amber
and charcoal; Fraunces for display, Instrument Sans for text; ruled sections and index rows rather
than cards. Ruled out: black-and-gold, neon, gradients, glass effects, emoji, dashboard furniture,
decorative animation. Two moments are allowed to move: the count on Make and the "Made" stamp on a
recipe. Refine this identity; do not replace it.

The "Made by HaveAnApp" byline (`data-haveanapp`, `src/ui/Brand.tsx`) links to https://haveanapp.com
and stays quiet.

## Checks

- `npm test` and `npm run typecheck` before every commit; new domain logic gets a test beside the others.
- `tests/gitcraft.features.json` holds one browser check per feature, run against the built app
  (`dist/`, not the source folder), starting at `/index.html`.
- `art-direction/shots.json` scripts the review screenshots. Each shot clears storage and reloads
  first, and waits between taps, so one shot never inherits another's state.

## Sources and licences

See `NOTICE.md`. In short: recipe facts come from the Bar Assistant open data set (MIT) and name the
publisher each recipe cites; descriptions and steps are written for Home Bar; history notes summarise
and link the page they rely on; fonts are under the SIL Open Font License.

## Releases

Production: https://home-bar-theta.vercel.app (Vercel project `home-bar`, HaveAnApp team). Pushes to
`main` deploy automatically.

Deployment approval history, as it actually happened:

- 2026-12-07, PR #1 and PR #2: the owner authorized the production deployment in the Claude Code chat.
  No `gitcraft-approval.yml` run was started or approved, so GITCRAFT's `release.deploy` step still
  reads "needs approval"; its event log records the chat authorization. To use the GitHub gate for
  later releases, create a `production` environment with a required reviewer in the repository settings.

## Recipe verification

Recipes changed against a source are listed with a `corrections` note on their page. Sources that could
not be opened during the last check (the build environment blocked the publishers' sites) are listed in
the release notes of the PR that made the check; treat those recipes as dataset values, not re-verified.
