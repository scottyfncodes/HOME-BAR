/**
 * Stand-ins Home Bar is willing to suggest, each with the reason a bartender would give.
 *
 * Rules are directional (bourbon for rye is not the same advice as rye for bourbon) and
 * deliberately few: a swap is listed only when the drink is still recognisably itself.
 * A drink made with one is shown under "With a Twist", never as the exact recipe.
 * A recipe line can opt out (`strict`) or add its own (`subs`).
 */
import { hasIngredient } from './ingredients.ts';

export interface SubstitutionRule {
  /** What the recipe asks for. */
  want: string;
  /** What to pour instead: every item is needed. */
  use: string[];
  /** What changes in the glass. */
  note: string;
}

const rule = (want: string, use: string | string[], note: string): SubstitutionRule => ({ want, use: Array.isArray(use) ? use : [use], note });

export const SUBSTITUTIONS: readonly SubstitutionRule[] = [
  // Whiskey
  rule('bourbon', 'rye-whiskey', 'Rye makes it drier and spicier.'),
  rule('rye-whiskey', 'bourbon', 'Bourbon makes it rounder and a little sweeter.'),
  // Brandy
  rule('cognac', 'brandy', 'Any good aged grape brandy stands in for Cognac.'),
  // Gin
  rule('old-tom-gin', 'london-dry-gin', 'London dry is drier than Old Tom.'),
  // Rum
  rule('white-rum', 'aged-rum', 'A lightly aged rum adds vanilla and a golden color.'),
  rule('aged-rum', 'dark-rum', 'Dark rum is heavier and richer in molasses.'),
  rule('aged-rum', 'white-rum', 'White rum is lighter; you lose some oak.'),
  rule('dark-rum', 'aged-rum', 'Aged rum is lighter-bodied but does the same job.'),
  rule('jamaican-rum', 'dark-rum', 'You lose the Jamaican funk, not the drink.'),
  rule('jamaican-rum', 'aged-rum', 'You lose the Jamaican funk, not the drink.'),
  rule('demerara-rum', 'dark-rum', 'Another dark rum is close; Demerara is smokier.'),
  rule('rhum-agricole', 'white-rum', 'White rum is less grassy than agricole.'),
  rule('cachaca', 'rhum-agricole', 'Rhum agricole is cachaça’s closest relative.'),
  // Agave
  rule('tequila-blanco', 'tequila-reposado', 'Reposado is rounder, with a little oak.'),
  rule('tequila-reposado', 'tequila-blanco', 'Blanco is brighter and more peppery.'),
  // Bitter aperitivi and liqueurs
  rule('campari', 'aperol', 'Aperol is lighter and sweeter; expect less bitterness.'),
  rule('aperol', 'campari', 'Campari is stronger and a good deal more bitter.'),
  rule('green-chartreuse', 'yellow-chartreuse', 'Yellow Chartreuse is milder and sweeter.'),
  rule('yellow-chartreuse', 'green-chartreuse', 'Green Chartreuse is stronger and more herbal.'),
  rule('creme-de-mure', 'creme-de-cassis', 'Blackcurrant in place of blackberry.'),
  rule('creme-de-mure', 'raspberry-liqueur', 'Raspberry in place of blackberry.'),
  rule('raspberry-liqueur', 'creme-de-cassis', 'Blackcurrant is darker and a little sharper.'),
  rule('elderflower-liqueur', 'elderflower-cordial', 'Cordial is sweeter and has no alcohol.'),
  rule('amaro-montenegro', 'amaro-nonino', 'Nonino is the closest: light, orangey and bittersweet.'),
  // Aromatised wines
  rule('lillet-blanc', 'cocchi-americano', 'Cocchi Americano is a touch more bitter.'),
  rule('lillet-blanc', 'blanc-vermouth', 'Blanc vermouth is sweeter and more herbal.'),
  rule('cocchi-americano', 'lillet-blanc', 'Lillet is softer and less bitter.'),
  rule('rose-wine', 'white-wine', 'A dry white does the same job without the berry color.'),
  rule('dry-vermouth', 'blanc-vermouth', 'Blanc vermouth is sweeter; the drink softens.'),
  rule('blanc-vermouth', 'dry-vermouth', 'Dry vermouth makes it leaner and less sweet.'),
  // Bitters
  rule('peychauds-bitters', 'angostura-bitters', 'Angostura is darker and more clove-led.'),
  rule('chocolate-bitters', 'angostura-bitters', 'Less cocoa, same backbone.'),
  // Sweeteners
  rule('simple-syrup', 'demerara-syrup', 'Richer, with a caramel note; use a little less.'),
  rule('simple-syrup', 'agave-syrup', 'Agave syrup is sweeter; use about two-thirds.'),
  rule('demerara-syrup', 'simple-syrup', 'Plain syrup works; you lose the caramel note.'),
  rule('agave-syrup', 'simple-syrup', 'Neutral, without agave’s earthiness; use a little more.'),
  rule('maple-syrup', 'demerara-syrup', 'Demerara syrup is the nearest thing to maple’s depth.'),
  rule('grenadine', 'raspberry-syrup', 'Raspberry rather than pomegranate, doing the same job.'),
  rule('raspberry-syrup', 'grenadine', 'Pomegranate rather than raspberry, doing the same job.'),
  rule('lime-cordial', ['lime-juice', 'simple-syrup'], 'Equal parts fresh lime juice and simple syrup.'),
  // Citrus, mixers and the rest
  rule('lemon-juice', 'bottled-lemon-juice', 'Bottled juice works; fresh is brighter.'),
  rule('lime-juice', 'bottled-lime-juice', 'Bottled juice works; fresh is brighter.'),
  rule('ginger-beer', 'ginger-ale', 'Ginger ale is milder and sweeter.'),
  rule('ginger-ale', 'ginger-beer', 'Ginger beer is spicier and less sweet.'),
  rule('grapefruit-soda', ['grapefruit-juice', 'soda-water'], 'Fresh grapefruit juice topped with soda water; sweeten to taste.'),
  rule('lemon-lime-soda', ['lemon-juice', 'simple-syrup', 'soda-water'], 'Lemon juice and syrup, lengthened with soda water.'),
  rule('espresso', 'coffee', 'Very strong fresh coffee; expect less crema.'),
  rule('clamato', 'tomato-juice', 'Plain tomato juice is less briny.'),
  rule('apple-cider', 'apple-juice', 'Clear apple juice is thinner and a little sweeter.'),
  rule('celery-salt', 'salt', 'Plain salt; you lose the celery note.'),
  rule('egg-white', 'aquafaba', 'The same foam, with no egg.'),
  rule('aquafaba', 'egg-white', 'Egg white gives the same foam.'),
];

for (const r of SUBSTITUTIONS) {
  for (const id of [r.want, ...r.use]) if (!hasIngredient(id)) throw new Error(`Substitution rule names unknown ingredient "${id}"`);
}

const byWant = new Map<string, SubstitutionRule[]>();
for (const r of SUBSTITUTIONS) byWant.set(r.want, [...(byWant.get(r.want) ?? []), r]);

export function substitutionsFor(id: string): readonly SubstitutionRule[] {
  return byWant.get(id) ?? [];
}
