/**
 * The one place that decides which price is used for what, so every page
 * agrees.
 *
 * - Flea price: the lowest offer on the flea market right now (`lastLowPrice`).
 *   There is deliberately no fallback to the 24h average: an item nobody is
 *   selling can't be bought at that price, so its cost is unknown rather than
 *   made up.
 * - Cost of getting an item (hideout upgrades, craft ingredients): the flea
 *   price. Roubles are worth exactly 1.
 * - Value of an item you have (craft products): the flea price, else the best
 *   trader buy-back price.
 * - The 24h average stays an informational number (tooltips). It never goes
 *   into a total.
 *
 * Every module stores the flea price as `lastLowPrice`, null when there is no
 * offer (zero counts as "none").
 */

/** Roubles are an item too; one rouble is worth exactly one rouble. */
export const ROUBLES_ID = "5449016a4bdc2d6f028b456f";

export interface Priced {
  lastLowPrice: number | null;
}

export interface Sellable extends Priced {
  bestSell: { price: number } | null;
}

export function fleaPrice(item: Priced | undefined): number | null {
  return item ? item.lastLowPrice : null;
}

/** What it costs to get one. */
export function buyPrice(
  itemId: string,
  item: Priced | undefined,
): number | null {
  return itemId === ROUBLES_ID ? 1 : fleaPrice(item);
}

/** What one is worth when you have it. */
export function sellValue(
  itemId: string,
  item: Sellable | undefined,
): number | null {
  if (itemId === ROUBLES_ID) return 1;
  if (!item) return null;
  return fleaPrice(item) ?? item.bestSell?.price ?? null;
}
