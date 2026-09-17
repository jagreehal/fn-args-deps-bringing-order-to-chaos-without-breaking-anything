const { calculateTotals } = require("../src/domain/calculate-totals.js");

const rules = new Map([["gold", 0.15], ["silver", 0.1], ["bronze", 0.05]]);
const item = (priceInCents, quantity = 1) => ({ productId: "p", name: "x", priceInCents, quantity });

// One row per rule. No fakes, no async, no makeDeps().
test.each([
  //  tier      items                   subtotal  discount  tax   total
  ["gold",     [item(1000, 2)],         2000,     300,      136,  1836],
  ["silver",   [item(1000, 2)],         2000,     200,      144,  1944],
  ["bronze",   [item(1000, 2)],         2000,     100,      152,  2052],
  ["none",     [item(1000, 2)],         2000,     0,        160,  2160],
  ["gold",     [item(1003)],            1003,     150,      68,   921],   // discount rounds 150.45 → 150, tax 68.24 → 68
  ["gold",     [item(1)],               1,        0,        0,    1],     // rounds to nothing, charges a cent
  ["gold",     [],                      0,        0,        0,    0],     // the empty order production accepts
  ["gold",     [item(500, 3), item(250)], 1750,   263,      119,  1606],  // 262.5 rounds up
])("%s tier: %j", (tier, items, subtotalInCents, discountInCents, taxInCents, totalInCents) => {
  expect(calculateTotals({ items, tier, discountRules: rules, taxRate: 0.08 })).toEqual({
    subtotalInCents,
    discountInCents,
    taxInCents,
    totalInCents,
  });
});

test("tax applies after the discount, not before", () => {
  const { taxInCents } = calculateTotals({ items: [item(10000)], tier: "gold", discountRules: rules, taxRate: 0.1 });
  expect(taxInCents).toBe(850); // 10% of 8500, not of 10000
});
