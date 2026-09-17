const { trace, ctx } = require("autotel");

const sendConfirmation = trace(
  "sendConfirmation",
  /**
   * @param {import("./types.js").SendConfirmationArgs} args
   * @param {import("./types.js").SendConfirmationDeps} deps
   */
  async (args, deps) => {
    ctx.setAttribute("email.to", args.email);
    ctx.setAttribute("order.id", args.orderId);

    const subject = `Order Confirmation - ${args.orderId}`;
    const body = `Thank you for your order! Your order ${args.orderId} for $${(args.totalInCents / 100).toFixed(2)} has been confirmed.`;

    await deps.sendEmail(args.email, subject, body);
  }
);

module.exports = { sendConfirmation };
