const { trace, ctx } = require("autotel");
const { db: _db } = require("./db.js");

/** @type {{ checkStock: (items: Array<{productId: string, name: string, quantity: number, priceInCents: number}>) => Promise<{available: boolean, shortages: Array<{productId: string, requested: number, available: number}>}> }} */
const defaultDeps = {
  checkStock: (items) => _db.checkStock(items),
};

const checkInventory = trace(
  "checkInventory",
  /**
   * @param {{ items: Array<{productId: string, name: string, quantity: number, priceInCents: number}> }} args
   * @param {typeof defaultDeps} [deps]
   */
  async (args, deps = defaultDeps) => {
    ctx.setAttribute("inventory.itemCount", args.items.length);
    const result = await deps.checkStock(args.items);
    if (!result.available) {
      ctx.setAttribute("inventory.available", false);
      return { available: false, shortages: result.shortages };
    }
    ctx.setAttribute("inventory.available", true);
    return { available: true };
  }
);

module.exports = { checkInventory };
