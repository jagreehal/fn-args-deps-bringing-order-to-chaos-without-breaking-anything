// Pure. No deps, no fakes, no async. The order's money maths as a function of
// its inputs, so the rules are tested as a table and the orchestrator only
// orchestrates. Rounding happens twice on purpose: discount to the cent, then
// tax to the cent, which is what the ledger has always shown.

/**
 * @param {{ items: import("./types.js").Item[], tier: string, discountRules: Map<string, number>, taxRate: number }} input
 * @returns {{ subtotalInCents: number, discountInCents: number, taxInCents: number, totalInCents: number }}
 */
function calculateTotals({ items, tier, discountRules, taxRate }) {
  const subtotalInCents = items.reduce((sum, item) => sum + item.priceInCents * item.quantity, 0);
  const discountInCents = Math.round(subtotalInCents * (discountRules.get(tier) ?? 0));
  const afterDiscount = subtotalInCents - discountInCents;
  const taxInCents = Math.round(afterDiscount * taxRate);
  return { subtotalInCents, discountInCents, taxInCents, totalInCents: afterDiscount + taxInCents };
}

module.exports = { calculateTotals };
