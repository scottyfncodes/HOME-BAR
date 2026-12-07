# Sources, credits and licences

## Recipes

- **Bar Assistant open data** (https://github.com/bar-assistant/data, MIT licence, © Bar Assistant
  contributors). Home Bar imports 222 recipes' facts from it: the name, the measured ingredients, the
  garnish wording and the publisher each recipe cites. Its descriptions, instructions, photographs and
  crowd-sourced substitutes are not copied. The import is repeatable: `scripts/ingest-bar-assistant.ts`
  with `data/selection.json`.
- **Hand-entered recipes** (`data/manual/`, 23 recipes), each naming and linking its source.
- Every recipe page names the publisher its recipe cites (the International Bartenders Association,
  Punch, Imbibe, Liquor.com and others) and links it. Ingredient lists and measures are facts and are
  not copied expression; no publisher's prose is reproduced. Home Bar is not affiliated with or
  endorsed by any of them. "IBA official" on a recipe means the recipe follows the published IBA
  specification, not that the IBA has reviewed this app.
- Where an imported recipe differed from the source it cites, the change is recorded in
  `data/selection.json` and shown on the recipe page.

## Words

Descriptions, steps, classifications and stand-in reasons are written for Home Bar. History notes are
short summaries, in our own words, of the Wikipedia article each one links (Wikipedia text is
CC BY-SA 4.0; the notes link their article). A drink without a reliable account has no history note.

## Pictures

The drink plates are drawn by the app from each recipe's glass, ice, colour and garnish. There are no
photographs. The wordmark, app icon and favicons were made for Home Bar; each file in `public/assets/`
has a `.license.json` beside it.

## Type

- Fraunces, © The Fraunces Project Authors, SIL Open Font License 1.1.
- Instrument Sans, © The Instrument Sans Project Authors, SIL Open Font License 1.1.

Both are self-hosted from `public/fonts/`, with each licence beside its files (`OFL-*.txt`).

## Software

React, React DOM and React Router (MIT), Zod (MIT). Build tools: Vite, TypeScript, Vitest.
