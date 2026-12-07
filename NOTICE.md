# Sources, credits and licences

## Recipes

- **Bar Assistant open data** (https://github.com/bar-assistant/data, MIT licence, © Bar Assistant
  contributors). Home Bar imports 424 recipes' facts from it: the name, the measured ingredients, the
  garnish wording and the publisher each recipe cites. Its descriptions, instructions, photographs and
  crowd-sourced substitutes are not copied. The import is repeatable: `scripts/ingest-bar-assistant.ts`
  with `data/selection.json`.
- **Hand-entered recipes** (`data/manual/`, 94 recipes), each naming and linking its source: 53 follow
  the specification printed in the Wikipedia article they link, and 41 come from public-domain bar
  books read on the Internet Archive: Jerry Thomas, *How to Mix Drinks, or The Bon-Vivant's Companion*
  (1862); Hugo Ensslin, *Recipes for Mixed Drinks* (1917); Harry MacElhone, *Harry's ABC of Mixing
  Cocktails* (1923); and Harry Craddock, *The Savoy Cocktail Book* (1930). Fractions of a glass are
  read as parts of a 90 ml drink; where a book's measure is ambiguous (a "glass", a wineglass, a
  recipe for six), the reading taken is noted on the recipe page.
- **Home Bar Originals** (`data/originals/`, 14 recipes) are alcohol-free drinks created for this
  handbook where no reliable published recipe was available. They are marked "Home Bar Original"
  wherever they appear, credit no publisher, carry no history note and use names of their own, never
  the name of an established drink. Any resemblance to a drink served elsewhere is unintended.
- Every recipe page names the publisher its recipe cites (the International Bartenders Association,
  Punch, Imbibe, Liquor.com and others) and links it. Ingredient lists and measures are facts and are
  not copied expression; no publisher's prose is reproduced. Home Bar is not affiliated with or
  endorsed by any of them. "IBA official" on a recipe means the recipe follows the published IBA
  specification, not that the IBA has reviewed this app.
- Where an imported recipe differed from the source it cites, the change is recorded in
  `data/selection.json` and shown on the recipe page.

## Words

Descriptions, steps, classifications and stand-in reasons are written for Home Bar. History notes are
short summaries, in our own words, of the page each one links: a Wikipedia article (Wikipedia text is
CC BY-SA 4.0) or one of the public-domain bar books above on the Internet Archive.
A drink without a reliable account has no history note.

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
