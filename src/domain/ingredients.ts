/**
 * The ingredient taxonomy: the single source of truth for what an ingredient is,
 * what it is a kind of, and what it can be prepared from.
 *
 * Matching (src/domain/matching.ts) reads only this file and substitutions.ts.
 * Nothing here is fuzzy: an ingredient is either the same id, a declared kind of
 * the wanted id (`parent`), or preparable from stocked items (`from`).
 */

export type CategoryId =
  | 'spirits'
  | 'liqueurs'
  | 'fortified'
  | 'bitters'
  | 'mixers'
  | 'syrups'
  | 'juices'
  | 'herbs'
  | 'garnishes'
  | 'other';

export const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: 'spirits', name: 'Spirits' },
  { id: 'liqueurs', name: 'Liqueurs' },
  { id: 'fortified', name: 'Vermouths and fortified wines' },
  { id: 'bitters', name: 'Bitters' },
  { id: 'mixers', name: 'Mixers' },
  { id: 'syrups', name: 'Syrups and sweeteners' },
  { id: 'juices', name: 'Fruits and juices' },
  { id: 'herbs', name: 'Herbs and spices' },
  { id: 'garnishes', name: 'Garnishes' },
  { id: 'other', name: 'Other ingredients' },
];

/** What a drink is "based on", for the base-spirit filter. */
export type BaseId = 'gin' | 'vodka' | 'whiskey' | 'rum' | 'agave' | 'brandy' | 'liqueur' | 'wine';

export const BASES: { id: BaseId; name: string }[] = [
  { id: 'gin', name: 'Gin' },
  { id: 'vodka', name: 'Vodka' },
  { id: 'whiskey', name: 'Whiskey' },
  { id: 'rum', name: 'Rum and cachaça' },
  { id: 'agave', name: 'Tequila and mezcal' },
  { id: 'brandy', name: 'Brandy' },
  { id: 'liqueur', name: 'Liqueur and amaro' },
  { id: 'wine', name: 'Wine, bubbles and beer' },
];

export interface IngredientDef {
  id: string;
  /** Sentence-case display name. */
  name: string;
  category: CategoryId;
  /** "Is a kind of": a recipe line asking for the parent accepts this without caveat. */
  parent?: string;
  /** A family heading (Gin, Whiskey). Never stocked itself, only matched through its kinds. */
  family?: true;
  /** For a family: the kind to suggest when a recipe just says "gin". */
  usual?: string;
  aliases?: string[];
  /** One short line that helps someone recognise the bottle on their shelf. */
  hint?: string;
  /** Typical strength, % ABV. Used only for the strength estimate. */
  abv?: number;
  base?: BaseId;
  /** A common kitchen staple, offered as one group. */
  staple?: true;
  /** Assumed in every kitchen and never tracked (water, ice). */
  always?: true;
  /** Can be prepared on the spot from stocked items (all of them), with a one-line how. */
  from?: { all: string[]; how: string };
  /** Only ever obtained through `from` (fresh juice, egg white): not offered in the bar picker. */
  derivedOnly?: true;
  carbonated?: true;
  /** Offered on the first-run starter screen. */
  starter?: true;
}

const defs: IngredientDef[] = [
  // ───────────────────────────── Spirits ─────────────────────────────
  { id: 'gin', name: 'Gin', category: 'spirits', family: true, usual: 'london-dry-gin', base: 'gin', abv: 42 },
  { id: 'london-dry-gin', name: 'London dry gin', category: 'spirits', parent: 'gin', aliases: ['gin', 'dry gin'], hint: 'The standard: dry and juniper-led', abv: 42, starter: true },
  { id: 'old-tom-gin', name: 'Old Tom gin', category: 'spirits', parent: 'gin', hint: 'Lightly sweetened, softer than London dry', abv: 40 },
  { id: 'navy-strength-gin', name: 'Navy strength gin', category: 'spirits', parent: 'gin', hint: 'Gin at 57% or more', abv: 57 },

  { id: 'vodka', name: 'Vodka', category: 'spirits', base: 'vodka', abv: 40, starter: true },
  { id: 'citron-vodka', name: 'Citron vodka', category: 'spirits', parent: 'vodka', aliases: ['lemon vodka', 'vodka citron'], abv: 40 },
  { id: 'vanilla-vodka', name: 'Vanilla vodka', category: 'spirits', parent: 'vodka', abv: 38 },

  { id: 'whiskey', name: 'Whiskey', category: 'spirits', family: true, usual: 'bourbon', aliases: ['whisky'], base: 'whiskey', abv: 43 },
  { id: 'bourbon', name: 'Bourbon', category: 'spirits', parent: 'whiskey', aliases: ['bourbon whiskey'], hint: 'American, corn-based, sweet and oaky', abv: 45, starter: true },
  { id: 'rye-whiskey', name: 'Rye whiskey', category: 'spirits', parent: 'whiskey', aliases: ['rye'], hint: 'Spicier and drier than bourbon', abv: 45, starter: true },
  { id: 'scotch', name: 'Blended Scotch', category: 'spirits', parent: 'whiskey', aliases: ['scotch whisky', 'scotch'], hint: 'Unpeated or lightly peated Scotch', abv: 40, starter: true },
  { id: 'islay-scotch', name: 'Peated Islay Scotch', category: 'spirits', parent: 'whiskey', aliases: ['islay scotch', 'smoky scotch', 'peated whisky', 'islay whisky'], hint: 'Heavily smoky single malt', abv: 46 },
  { id: 'irish-whiskey', name: 'Irish whiskey', category: 'spirits', parent: 'whiskey', hint: 'Smooth, light, unpeated', abv: 40 },

  { id: 'rum', name: 'Rum', category: 'spirits', family: true, usual: 'white-rum', base: 'rum', abv: 40 },
  { id: 'white-rum', name: 'White rum', category: 'spirits', parent: 'rum', aliases: ['light rum', 'silver rum', 'blanco rum'], hint: 'Clear, light and dry', abv: 40, starter: true },
  { id: 'aged-rum', name: 'Aged rum', category: 'spirits', parent: 'rum', aliases: ['gold rum', 'golden rum', 'amber rum', 'añejo rum'], hint: 'Gold to amber, a few years in oak', abv: 40 },
  { id: 'dark-rum', name: 'Dark rum', category: 'spirits', parent: 'rum', aliases: ['black rum', 'blackstrap rum'], hint: 'Deep brown, molasses-rich', abv: 40, starter: true },
  { id: 'jamaican-rum', name: 'Jamaican rum', category: 'spirits', parent: 'rum', hint: 'Pot-still rum with ripe, funky fruit', abv: 43 },
  { id: 'demerara-rum', name: 'Demerara rum', category: 'spirits', parent: 'rum', aliases: ['guyana rum'], hint: 'Dark, smoky-sweet rum from Guyana', abv: 43 },
  { id: 'rhum-agricole', name: 'Rhum agricole', category: 'spirits', parent: 'rum', aliases: ['agricole'], hint: 'Grassy rum made from cane juice', abv: 50 },
  { id: 'overproof-rum', name: 'Overproof rum', category: 'spirits', parent: 'rum', aliases: ['151 rum', 'high-proof rum'], hint: 'Rum at 57% or more', abv: 63 },
  { id: 'cachaca', name: 'Cachaça', category: 'spirits', aliases: ['cachaca'], hint: 'Brazilian cane spirit', base: 'rum', abv: 40 },

  { id: 'tequila', name: 'Tequila', category: 'spirits', family: true, usual: 'tequila-blanco', base: 'agave', abv: 40 },
  { id: 'tequila-blanco', name: 'Tequila blanco', category: 'spirits', parent: 'tequila', aliases: ['silver tequila', 'white tequila', 'tequila'], hint: 'Unaged, bright and peppery', abv: 40, starter: true },
  { id: 'tequila-reposado', name: 'Tequila reposado', category: 'spirits', parent: 'tequila', aliases: ['reposado'], hint: 'Rested in oak, rounder', abv: 40 },
  { id: 'mezcal', name: 'Mezcal', category: 'spirits', hint: 'Smoky agave spirit', base: 'agave', abv: 42 },

  { id: 'brandy', name: 'Brandy', category: 'spirits', aliases: ['grape brandy'], hint: 'Any aged grape brandy', base: 'brandy', abv: 40 },
  { id: 'cognac', name: 'Cognac', category: 'spirits', parent: 'brandy', hint: 'French grape brandy; VS or VSOP', abv: 40, starter: true },
  { id: 'apple-brandy', name: 'Apple brandy', category: 'spirits', aliases: ['calvados', 'applejack'], hint: 'Calvados or American apple brandy', base: 'brandy', abv: 40 },
  { id: 'pisco', name: 'Pisco', category: 'spirits', hint: 'Unaged grape brandy from Peru or Chile', base: 'brandy', abv: 42 },
  { id: 'grappa', name: 'Grappa', category: 'spirits', hint: 'Italian brandy distilled from grape pomace', base: 'brandy', abv: 40 },
  { id: 'pear-brandy', name: 'Pear brandy', category: 'spirits', aliases: ['poire williams', 'williams pear brandy', 'pear eau de vie'], hint: 'Clear pear eau de vie', base: 'brandy', abv: 40 },
  { id: 'kirsch', name: 'Kirsch', category: 'spirits', aliases: ['kirschwasser', 'cherry eau de vie'], hint: 'Clear, dry cherry eau de vie', base: 'brandy', abv: 40 },

  { id: 'absinthe', name: 'Absinthe', category: 'spirits', hint: 'High-proof anise and wormwood spirit', base: 'liqueur', abv: 60 },
  { id: 'aquavit', name: 'Aquavit', category: 'spirits', aliases: ['akvavit', 'akevitt'], hint: 'Scandinavian spirit flavored with caraway or dill', abv: 41 },
  { id: 'shochu', name: 'Shochu', category: 'spirits', aliases: ['shōchū'], hint: 'Japanese spirit from barley, rice or sweet potato', abv: 25 },
  { id: 'soju', name: 'Soju', category: 'spirits', hint: 'Light Korean spirit, usually in green bottles', abv: 17 },

  // ───────────────────────────── Liqueurs ─────────────────────────────
  { id: 'triple-sec', name: 'Triple sec', category: 'liqueurs', aliases: ['orange liqueur', 'cointreau', 'orange curaçao', 'curacao', 'dry curaçao', 'grand marnier'], hint: 'Any orange liqueur: Cointreau, curaçao, Grand Marnier', abv: 38, starter: true },
  { id: 'blue-curacao', name: 'Blue curaçao', category: 'liqueurs', aliases: ['blue curacao'], abv: 22 },
  { id: 'maraschino', name: 'Maraschino liqueur', category: 'liqueurs', aliases: ['maraschino', 'luxardo'], hint: 'Clear, dry cherry liqueur', abv: 32 },
  { id: 'campari', name: 'Campari', category: 'liqueurs', hint: 'Red bitter aperitivo', abv: 25, starter: true },
  { id: 'aperol', name: 'Aperol', category: 'liqueurs', hint: 'Lighter, sweeter orange aperitivo', abv: 11 },
  { id: 'cynar', name: 'Cynar', category: 'liqueurs', hint: 'Artichoke amaro', abv: 16.5 },
  { id: 'fernet', name: 'Fernet', category: 'liqueurs', aliases: ['fernet-branca', 'fernet branca'], hint: 'Intensely bitter, minty amaro', abv: 39 },
  { id: 'averna', name: 'Amaro Averna', category: 'liqueurs', aliases: ['averna'], hint: 'Dark, cola-sweet Sicilian amaro', abv: 29 },
  { id: 'amaro-nonino', name: 'Amaro Nonino', category: 'liqueurs', aliases: ['nonino'], hint: 'Light, orangey grappa-based amaro', abv: 35 },
  { id: 'suze', name: 'Suze', category: 'liqueurs', aliases: ['gentian liqueur'], hint: 'Yellow gentian aperitif', abv: 15 },
  { id: 'green-chartreuse', name: 'Green Chartreuse', category: 'liqueurs', hint: 'Strong herbal liqueur', abv: 55 },
  { id: 'yellow-chartreuse', name: 'Yellow Chartreuse', category: 'liqueurs', hint: 'Milder, honeyed Chartreuse', abv: 43 },
  { id: 'benedictine', name: 'Bénédictine', category: 'liqueurs', aliases: ['benedictine'], hint: 'Honeyed herbal liqueur', abv: 40 },
  { id: 'drambuie', name: 'Drambuie', category: 'liqueurs', hint: 'Scotch, honey and herbs', abv: 40 },
  { id: 'galliano', name: 'Galliano', category: 'liqueurs', hint: 'Vanilla and anise liqueur', abv: 42 },
  { id: 'elderflower-liqueur', name: 'Elderflower liqueur', category: 'liqueurs', aliases: ['st-germain', 'st germain'], abv: 20 },
  { id: 'coffee-liqueur', name: 'Coffee liqueur', category: 'liqueurs', aliases: ['kahlua', 'kahlúa'], abv: 20, starter: true },
  { id: 'amaretto', name: 'Amaretto', category: 'liqueurs', hint: 'Almond liqueur', abv: 28 },
  { id: 'irish-cream', name: 'Irish cream', category: 'liqueurs', aliases: ['baileys'], abv: 17 },
  { id: 'creme-de-cacao-white', name: 'Crème de cacao, white', category: 'liqueurs', aliases: ['creme de cacao', 'white creme de cacao', 'clear chocolate liqueur'], abv: 24 },
  { id: 'creme-de-cacao-dark', name: 'Crème de cacao, dark', category: 'liqueurs', aliases: ['creme de cacao', 'dark creme de cacao', 'brown creme de cacao', 'chocolate liqueur'], abv: 24 },
  { id: 'creme-de-menthe', name: 'Crème de menthe', category: 'liqueurs', aliases: ['mint liqueur', 'creme de menthe'], abv: 24 },
  { id: 'creme-de-violette', name: 'Crème de violette', category: 'liqueurs', aliases: ['violet liqueur', 'creme de violette'], abv: 20 },
  { id: 'creme-de-cassis', name: 'Crème de cassis', category: 'liqueurs', aliases: ['blackcurrant liqueur', 'cassis'], abv: 16 },
  { id: 'creme-de-mure', name: 'Crème de mûre', category: 'liqueurs', aliases: ['blackberry liqueur', 'creme de mure'], abv: 16 },
  { id: 'raspberry-liqueur', name: 'Raspberry liqueur', category: 'liqueurs', aliases: ['chambord'], abv: 16.5 },
  { id: 'cherry-liqueur', name: 'Cherry liqueur', category: 'liqueurs', aliases: ['cherry heering', 'heering', 'cherry brandy'], hint: 'Dark, sweet cherry (not maraschino)', abv: 24 },
  { id: 'apricot-liqueur', name: 'Apricot liqueur', category: 'liqueurs', aliases: ['apricot brandy'], abv: 24 },
  { id: 'peach-liqueur', name: 'Peach liqueur', category: 'liqueurs', aliases: ['peach schnapps', 'crème de pêche'], abv: 20 },
  { id: 'passion-fruit-liqueur', name: 'Passion fruit liqueur', category: 'liqueurs', aliases: ['passoa', 'passoã'], abv: 17 },
  { id: 'licor-43', name: 'Licor 43', category: 'liqueurs', hint: 'Spanish vanilla and citrus liqueur', abv: 31 },
  { id: 'limoncello', name: 'Limoncello', category: 'liqueurs', abv: 28 },
  { id: 'falernum', name: 'Falernum', category: 'liqueurs', aliases: ['velvet falernum'], hint: 'Lime, clove and almond; liqueur or syrup', abv: 11 },
  { id: 'allspice-dram', name: 'Allspice dram', category: 'liqueurs', aliases: ['pimento dram'], abv: 22.5 },
  { id: 'pimms', name: "Pimm's No. 1", category: 'liqueurs', aliases: ['pimms'], abv: 25 },
  { id: 'pastis', name: 'Pastis', category: 'liqueurs', aliases: ['pernod', 'ricard', 'anise liqueur'], abv: 40 },
  { id: 'amer-picon', name: 'Amer Picon', category: 'liqueurs', aliases: ['picon', 'china-china'], hint: 'French bitter orange aperitif', abv: 18 },
  { id: 'amaro-montenegro', name: 'Amaro Montenegro', category: 'liqueurs', aliases: ['montenegro'], hint: 'Light, floral, orange-peel amaro', abv: 23 },
  { id: 'jagermeister', name: 'Jägermeister', category: 'liqueurs', aliases: ['jagermeister', 'jäger'], hint: 'German herbal liqueur', abv: 35 },
  { id: 'becherovka', name: 'Becherovka', category: 'liqueurs', hint: 'Czech herbal bitter with cinnamon and clove', abv: 38 },
  { id: 'pelinkovac', name: 'Pelinkovac', category: 'liqueurs', hint: 'Croatian wormwood liqueur, bitter and herbal', abv: 28 },
  { id: 'sloe-gin', name: 'Sloe gin', category: 'liqueurs', hint: 'Gin steeped with sloe berries: red, tart and sweet', abv: 26 },
  { id: 'swedish-punsch', name: 'Swedish punsch', category: 'liqueurs', aliases: ['punsch', 'arrack punsch'], hint: 'Arrack liqueur with tea and spice', abv: 26 },
  { id: 'creme-de-banane', name: 'Crème de banane', category: 'liqueurs', aliases: ['banana liqueur', 'creme de banane'], abv: 20 },
  { id: 'ancho-reyes', name: 'Ancho chile liqueur', category: 'liqueurs', aliases: ['ancho reyes'], hint: 'Smoky, sweet poblano chile liqueur', abv: 40 },
  { id: 'melon-liqueur', name: 'Melon liqueur', category: 'liqueurs', aliases: ['midori'], hint: 'Bright green and sweet', abv: 20 },
  { id: 'advocaat', name: 'Advocaat', category: 'liqueurs', aliases: ['egg liqueur', 'eierlikör', 'zabov', 'vov'], hint: 'Thick egg and brandy liqueur', abv: 17 },

  // ─────────────────────── Vermouths and fortified wines ───────────────────────
  { id: 'sweet-vermouth', name: 'Sweet vermouth', category: 'fortified', aliases: ['red vermouth', 'rosso vermouth', 'italian vermouth'], abv: 16, base: 'wine', starter: true },
  { id: 'dry-vermouth', name: 'Dry vermouth', category: 'fortified', aliases: ['french vermouth', 'white vermouth'], abv: 18, base: 'wine', starter: true },
  { id: 'blanc-vermouth', name: 'Blanc vermouth', category: 'fortified', aliases: ['bianco vermouth', 'vermouth bianco'], hint: 'Clear and sweet, between dry and red', abv: 16, base: 'wine' },
  { id: 'lillet-blanc', name: 'Lillet Blanc', category: 'fortified', aliases: ['lillet'], abv: 17, base: 'wine' },
  { id: 'cocchi-americano', name: 'Cocchi Americano', category: 'fortified', abv: 16.5, base: 'wine' },
  { id: 'fino-sherry', name: 'Dry sherry', category: 'fortified', aliases: ['fino sherry', 'manzanilla', 'fino', 'amontillado'], hint: 'Fino, manzanilla or amontillado', abv: 15, base: 'wine' },
  { id: 'port', name: 'Port', category: 'fortified', aliases: ['ruby port', 'tawny port'], abv: 20, base: 'wine' },
  { id: 'white-port', name: 'White port', category: 'fortified', hint: 'Port from white grapes; dry to lightly sweet', abv: 19, base: 'wine' },
  { id: 'pedro-ximenez', name: 'Pedro Ximénez sherry', category: 'fortified', aliases: ['px sherry', 'px'], hint: 'Dark, raisin-sweet sherry', abv: 17, base: 'wine' },
  { id: 'ginger-wine', name: 'Green ginger wine', category: 'fortified', aliases: ['ginger wine', "stone's ginger wine"], hint: 'Fortified wine with ginger', abv: 13.5, base: 'wine' },

  // ───────────────────────────── Bitters ─────────────────────────────
  { id: 'angostura-bitters', name: 'Angostura bitters', category: 'bitters', aliases: ['aromatic bitters'], abv: 44.7, starter: true },
  { id: 'orange-bitters', name: 'Orange bitters', category: 'bitters', abv: 28, starter: true },
  { id: 'peychauds-bitters', name: "Peychaud's bitters", category: 'bitters', aliases: ['peychauds'], abv: 35 },
  { id: 'chocolate-bitters', name: 'Chocolate bitters', category: 'bitters', aliases: ['mole bitters', 'cocoa bitters'], abv: 44 },

  // ───────────────────────────── Mixers ─────────────────────────────
  { id: 'soda-water', name: 'Soda water', category: 'mixers', aliases: ['club soda', 'sparkling water', 'seltzer'], carbonated: true, starter: true },
  { id: 'tonic-water', name: 'Tonic water', category: 'mixers', aliases: ['tonic'], carbonated: true, starter: true },
  { id: 'ginger-beer', name: 'Ginger beer', category: 'mixers', carbonated: true, starter: true },
  { id: 'ginger-ale', name: 'Ginger ale', category: 'mixers', carbonated: true },
  { id: 'cola', name: 'Cola', category: 'mixers', aliases: ['coke'], carbonated: true, starter: true },
  { id: 'grapefruit-soda', name: 'Grapefruit soda', category: 'mixers', carbonated: true },
  { id: 'lemon-lime-soda', name: 'Lemon-lime soda', category: 'mixers', aliases: ['sprite', '7up', 'lemon soda', 'gaseosa', 'fizzy lemonade'], carbonated: true },
  { id: 'sparkling-wine', name: 'Sparkling wine', category: 'mixers', aliases: ['champagne', 'prosecco', 'cava', 'crémant', 'bubbly'], hint: 'Champagne, prosecco, cava: any dry fizz', abv: 12, base: 'wine', carbonated: true, starter: true },
  { id: 'white-wine', name: 'Dry white wine', category: 'mixers', abv: 12, base: 'wine' },
  { id: 'red-wine', name: 'Red wine', category: 'mixers', abv: 13, base: 'wine' },
  { id: 'rose-wine', name: 'Rosé wine', category: 'mixers', aliases: ['rosé', 'rose wine'], abv: 12, base: 'wine' },
  { id: 'sake', name: 'Sake', category: 'mixers', aliases: ['nihonshu'], hint: 'Japanese rice wine', abv: 15, base: 'wine' },
  { id: 'beer', name: 'Lager beer', category: 'mixers', aliases: ['beer', 'mexican lager'], abv: 4.5, base: 'wine', carbonated: true },
  { id: 'stout', name: 'Stout', category: 'mixers', aliases: ['guinness', 'porter'], hint: 'Dark, roasty beer', abv: 4.2, base: 'wine', carbonated: true },
  { id: 'hard-cider', name: 'Cider', category: 'mixers', aliases: ['hard cider', 'dry cider'], hint: 'Alcoholic apple cider', abv: 5, base: 'wine', carbonated: true },
  { id: 'orange-soda', name: 'Orange soda', category: 'mixers', aliases: ['orangeade', 'fanta'], carbonated: true },
  { id: 'coffee', name: 'Coffee', category: 'mixers', hint: 'Freshly brewed, hot', staple: true },
  { id: 'espresso', name: 'Espresso', category: 'mixers', hint: 'Or very strong fresh coffee' },
  { id: 'tea', name: 'Black tea', category: 'mixers', staple: true },

  // ─────────────────────── Syrups and sweeteners ───────────────────────
  { id: 'sugar', name: 'Sugar', category: 'syrups', aliases: ['white sugar', 'caster sugar', 'sugar cubes'], staple: true },
  { id: 'simple-syrup', name: 'Simple syrup', category: 'syrups', aliases: ['sugar syrup'], from: { all: ['sugar'], how: 'Stir equal parts sugar and hot water until clear.' } },
  { id: 'demerara-sugar', name: 'Demerara sugar', category: 'syrups', aliases: ['raw sugar', 'turbinado sugar', 'brown sugar'] },
  { id: 'demerara-syrup', name: 'Demerara syrup', category: 'syrups', aliases: ['rich syrup'], from: { all: ['demerara-sugar'], how: 'Stir two parts demerara sugar into one part hot water until dissolved.' } },
  { id: 'honey', name: 'Honey', category: 'syrups', staple: true },
  { id: 'honey-syrup', name: 'Honey syrup', category: 'syrups', from: { all: ['honey'], how: 'Stir honey with an equal part of hot water so it pours and mixes cold.' } },
  { id: 'agave-syrup', name: 'Agave syrup', category: 'syrups', aliases: ['agave nectar'] },
  { id: 'maple-syrup', name: 'Maple syrup', category: 'syrups' },
  { id: 'grenadine', name: 'Grenadine', category: 'syrups', hint: 'Pomegranate syrup' },
  { id: 'orgeat', name: 'Orgeat', category: 'syrups', hint: 'Almond syrup' },
  { id: 'passion-fruit-syrup', name: 'Passion fruit syrup', category: 'syrups' },
  { id: 'raspberry-syrup', name: 'Raspberry syrup', category: 'syrups' },
  { id: 'ginger-syrup', name: 'Ginger syrup', category: 'syrups' },
  { id: 'cinnamon-syrup', name: 'Cinnamon syrup', category: 'syrups' },
  { id: 'elderflower-cordial', name: 'Elderflower cordial', category: 'syrups', aliases: ['elderflower syrup'] },
  { id: 'lime-cordial', name: 'Lime cordial', category: 'syrups', aliases: ["rose's lime", 'lime juice cordial'], hint: 'Sweetened lime, in a bottle' },
  { id: 'cream-of-coconut', name: 'Cream of coconut', category: 'syrups', aliases: ['coco lopez', 'coconut cream'], hint: 'Sweetened; not coconut milk' },
  { id: 'chamomile-cordial', name: 'Chamomile cordial', category: 'syrups', aliases: ['chamomile syrup'] },
  { id: 'chocolate-syrup', name: 'Chocolate syrup', category: 'syrups', aliases: ['chocolate sauce'] },

  // ───────────────────────── Fruits and juices ─────────────────────────
  { id: 'lemon', name: 'Lemons', category: 'juices', aliases: ['lemon'], starter: true },
  { id: 'lime', name: 'Limes', category: 'juices', aliases: ['lime'], starter: true },
  { id: 'orange', name: 'Oranges', category: 'juices', aliases: ['orange'], starter: true },
  { id: 'grapefruit', name: 'Grapefruit', category: 'juices' },
  { id: 'lemon-juice', name: 'Lemon juice', category: 'juices', derivedOnly: true, from: { all: ['lemon'], how: 'Squeeze it fresh.' } },
  { id: 'lime-juice', name: 'Lime juice', category: 'juices', derivedOnly: true, from: { all: ['lime'], how: 'Squeeze it fresh.' } },
  { id: 'bottled-lemon-juice', name: 'Bottled lemon juice', category: 'juices' },
  { id: 'bottled-lime-juice', name: 'Bottled lime juice', category: 'juices' },
  { id: 'orange-juice', name: 'Orange juice', category: 'juices', aliases: ['oj'], from: { all: ['orange'], how: 'Squeeze it fresh.' } },
  { id: 'grapefruit-juice', name: 'Grapefruit juice', category: 'juices', from: { all: ['grapefruit'], how: 'Squeeze it fresh.' } },
  { id: 'pineapple-juice', name: 'Pineapple juice', category: 'juices' },
  { id: 'cranberry-juice', name: 'Cranberry juice', category: 'juices' },
  { id: 'tomato-juice', name: 'Tomato juice', category: 'juices' },
  { id: 'clamato', name: 'Clamato', category: 'juices', hint: 'Tomato and clam juice' },
  { id: 'apple-juice', name: 'Apple juice', category: 'juices' },
  { id: 'apple-cider', name: 'Fresh apple cider', category: 'juices', aliases: ['sweet cider', 'unfiltered apple juice'], hint: 'Cloudy, unfiltered apple juice; not alcoholic' },
  { id: 'coconut-water', name: 'Coconut water', category: 'juices' },
  { id: 'banana', name: 'Bananas', category: 'juices', aliases: ['banana'] },
  { id: 'carrot-juice', name: 'Carrot juice', category: 'juices' },
  { id: 'peach-puree', name: 'White peach purée', category: 'juices', aliases: ['peach puree'] },
  { id: 'mango-puree', name: 'Mango purée', category: 'juices', aliases: ['mango puree'] },
  { id: 'cucumber', name: 'Cucumber', category: 'juices' },
  { id: 'pineapple', name: 'Pineapple', category: 'juices', hint: 'Fresh, for wedges and fronds' },
  { id: 'strawberry', name: 'Strawberries', category: 'juices' },
  { id: 'raspberry', name: 'Raspberries', category: 'juices' },
  { id: 'blackberry', name: 'Blackberries', category: 'juices' },
  { id: 'grapes', name: 'Green grapes', category: 'juices' },
  { id: 'passion-fruit', name: 'Passion fruit', category: 'juices' },
  { id: 'passion-fruit-puree', name: 'Passion fruit purée', category: 'juices', aliases: ['passion fruit puree', 'passion fruit pulp'], from: { all: ['passion-fruit'], how: 'Scoop out the pulp of ripe passion fruit and strain off the seeds.' } },
  { id: 'lemonade', name: 'Lemonade', category: 'juices', aliases: ['still lemonade', 'cloudy lemonade'], hint: 'Still, not fizzy', from: { all: ['lemon', 'sugar'], how: 'Stir lemon juice and sugar into cold water, to taste.' } },

  // ───────────────────────── Herbs and spices ─────────────────────────
  { id: 'mint', name: 'Fresh mint', category: 'herbs', aliases: ['mint'], starter: true },
  { id: 'basil', name: 'Fresh basil', category: 'herbs', aliases: ['basil'] },
  { id: 'cilantro', name: 'Fresh cilantro', category: 'herbs', aliases: ['cilantro', 'coriander'] },
  { id: 'ginger', name: 'Fresh ginger', category: 'herbs', aliases: ['ginger root'] },
  { id: 'chilli', name: 'Fresh chili', category: 'herbs', aliases: ['chili pepper', 'chilli', 'chile', 'jalapeño'] },
  { id: 'nutmeg', name: 'Nutmeg', category: 'herbs' },
  { id: 'cinnamon', name: 'Cinnamon', category: 'herbs', aliases: ['cinnamon stick'] },
  { id: 'black-pepper', name: 'Black pepper', category: 'herbs', staple: true },
  { id: 'salt', name: 'Salt', category: 'herbs', staple: true },
  { id: 'celery-salt', name: 'Celery salt', category: 'herbs' },
  { id: 'cloves', name: 'Cloves', category: 'herbs', aliases: ['whole cloves'] },
  { id: 'star-anise', name: 'Star anise', category: 'herbs' },
  { id: 'cumin', name: 'Ground cumin', category: 'herbs', aliases: ['cumin'] },
  { id: 'hibiscus', name: 'Dried hibiscus', category: 'herbs', aliases: ['flor de jamaica', 'sorrel', 'roselle'] },

  // ───────────────────────────── Garnishes ─────────────────────────────
  { id: 'cocktail-cherry', name: 'Cocktail cherries', category: 'garnishes', aliases: ['maraschino cherries', 'brandied cherries', 'luxardo cherries'] },
  { id: 'olive', name: 'Green olives', category: 'garnishes', aliases: ['olives'] },
  { id: 'cocktail-onion', name: 'Cocktail onions', category: 'garnishes', aliases: ['pearl onions'] },
  { id: 'celery', name: 'Celery', category: 'garnishes' },
  { id: 'coffee-beans', name: 'Coffee beans', category: 'garnishes' },

  // ───────────────────────── Other ingredients ─────────────────────────
  { id: 'egg', name: 'Eggs', category: 'other', aliases: ['egg'], staple: true },
  { id: 'egg-white', name: 'Egg white', category: 'other', derivedOnly: true, from: { all: ['egg'], how: 'Separate one egg; one white is about 30 ml.' } },
  { id: 'aquafaba', name: 'Aquafaba', category: 'other', hint: 'The liquid from a tin of chickpeas' },
  { id: 'cream', name: 'Cream', category: 'other', aliases: ['heavy cream', 'double cream', 'single cream'] },
  { id: 'milk', name: 'Milk', category: 'other', staple: true },
  { id: 'butter', name: 'Butter', category: 'other', staple: true },
  { id: 'coconut-milk', name: 'Coconut milk', category: 'other', hint: 'Unsweetened, from a tin' },
  { id: 'condensed-milk', name: 'Sweetened condensed milk', category: 'other', aliases: ['condensed milk'] },
  { id: 'lemon-sorbet', name: 'Lemon sorbet', category: 'other' },
  { id: 'worcestershire', name: 'Worcestershire sauce', category: 'other' },
  { id: 'hot-sauce', name: 'Hot sauce', category: 'other', aliases: ['tabasco'] },
  { id: 'soy-sauce', name: 'Soy sauce', category: 'other' },
  { id: 'horseradish', name: 'Horseradish', category: 'other' },
  { id: 'olive-brine', name: 'Olive brine', category: 'other', derivedOnly: true, from: { all: ['olive'], how: 'Use the brine from the olive jar.' } },
  { id: 'saline', name: 'Saline solution', category: 'other', derivedOnly: true, from: { all: ['salt'], how: 'Dissolve one part salt in four parts water.' } },
  { id: 'orange-flower-water', name: 'Orange flower water', category: 'other', aliases: ['orange blossom water'] },
  { id: 'rose-water', name: 'Rose water', category: 'other' },
  { id: 'vanilla-extract', name: 'Vanilla extract', category: 'other', staple: true },
  { id: 'cider-vinegar', name: 'Apple cider vinegar', category: 'other' },
  { id: 'marmalade', name: 'Orange marmalade', category: 'other' },
  { id: 'water', name: 'Water', category: 'other', always: true },
];

export const INGREDIENTS: readonly IngredientDef[] = defs;

const byId = new Map(defs.map((d) => [d.id, d]));

export function ingredient(id: string): IngredientDef {
  const def = byId.get(id);
  if (!def) throw new Error(`Unknown ingredient: ${id}`);
  return def;
}

export function hasIngredient(id: string): boolean {
  return byId.has(id);
}

const kinds = new Map<string, string[]>();
for (const d of defs) {
  if (d.parent) kinds.set(d.parent, [...(kinds.get(d.parent) ?? []), d.id]);
}

/** Every ingredient that is a kind of `id`, at any depth (not including `id`). */
export function kindsOf(id: string): string[] {
  const direct = kinds.get(id) ?? [];
  return direct.flatMap((k) => [k, ...kindsOf(k)]);
}

/** The family chain above `id`, nearest first. */
export function ancestorsOf(id: string): string[] {
  const parent = byId.get(id)?.parent;
  return parent ? [parent, ...ancestorsOf(parent)] : [];
}

/** Can a person put this on their shelf? Families and derived-only items cannot. */
export function isStockable(def: IngredientDef): boolean {
  return !def.family && !def.derivedOnly && !def.always;
}

export const STOCKABLE: readonly IngredientDef[] = defs.filter(isStockable);

/** The base-spirit group an ingredient counts towards, walking up its family. */
export function baseOf(id: string): BaseId | undefined {
  const def = byId.get(id);
  if (!def) return undefined;
  if (def.base) return def.base;
  if (def.parent) return baseOf(def.parent);
  if (def.category === 'liqueurs') return 'liqueur';
  return undefined;
}

/** Strength in % ABV, walking up the family when a kind does not state its own. */
export function abvOf(id: string): number {
  const def = byId.get(id);
  if (!def) return 0;
  return def.abv ?? (def.parent ? abvOf(def.parent) : 0);
}
