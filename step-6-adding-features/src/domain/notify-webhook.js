const { trace, ctx } = require("autotel");

/**
 * Posts an order event to a webhook (e.g. Slack incoming webhook).
 * When the feature is disabled, the composition root wires a no-op instead.
 */
const notifyWebhook = trace(
  "notifyWebhook",
  /**
   * @param {import("./types.js").NotifyArgs} args
   * @param {import("./types.js").NotifyDeps} deps
   */
  async (args, deps) => {
    ctx.setAttribute("webhook.orderId", args.orderId);

    const payload = {
      text: `New order *${args.orderId}* — $${(args.totalInCents / 100).toFixed(2)} from ${args.customerName} (${args.tier})`,
      orderId: args.orderId,
      customerId: args.customerId,
      totalInCents: args.totalInCents,
      itemCount: args.itemCount,
    };

    await deps.postWebhook(payload);

    deps.logger.info({ orderId: args.orderId }, "webhook notification sent");
  }
);

module.exports = { notifyWebhook };
