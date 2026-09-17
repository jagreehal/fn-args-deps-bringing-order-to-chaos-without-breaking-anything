const { trace, ctx } = require("autotel");

const checkInventory = trace(
  "checkInventory",
  /**
   * @param {import("./types.js").CheckInventoryArgs} args
   * @param {import("./types.js").CheckInventoryDeps} deps
   */
  async (args, deps) => {
    ctx.setAttribute("inventory.itemCount", args.items.length);

    const result = await deps.checkStock(args.items);

    ctx.setAttribute("inventory.available", result.available);
    if (!result.available) {
      ctx.setAttribute("inventory.unavailableItems", result.unavailableItems.join(", "));
    }

    return result;
  }
);

module.exports = { checkInventory };
