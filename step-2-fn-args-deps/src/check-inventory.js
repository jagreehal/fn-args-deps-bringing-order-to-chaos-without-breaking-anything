const { db: _db } = require("./db.js");

/**
 * @param {Object} args
 * @param {Array<{productId: string, name: string, quantity: number, priceInCents: number}>} args.items
 * @param {Object} [deps]
 * @param {(items: Array<{productId: string, name: string, quantity: number, priceInCents: number}>) => Promise<{available: boolean, shortages: Array<{productId: string, requested: number, available: number}>}>} deps.checkStock
 * @returns {Promise<{available: boolean, shortages?: Array<{productId: string, requested: number, available: number}>}>}
 */
async function checkInventory(args, deps = defaultDeps) {
  const result = await deps.checkStock(args.items);
  if (!result.available) {
    return { available: false, shortages: result.shortages };
  }
  return { available: true };
}

const defaultDeps = {
  checkStock: (items) => _db.checkStock(items),
};

module.exports = { checkInventory };
