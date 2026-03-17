const { trace } = require("autotel");

const checkInventory = trace(
  (ctx) =>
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
