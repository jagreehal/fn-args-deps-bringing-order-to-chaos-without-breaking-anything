const { trace } = require("autotel");

const sendConfirmation = trace(
  (ctx) =>
    async (args, deps) => {
      ctx.setAttribute("confirmation.orderId", args.orderId);
      ctx.setAttribute("email.to", args.email);

      await deps.sendEmail(
        args.email,
        "Order Confirmed",
        `Your order ${args.orderId} for $${(args.totalInCents / 100).toFixed(2)} has been confirmed.`
      );
    }
);

module.exports = { sendConfirmation };
