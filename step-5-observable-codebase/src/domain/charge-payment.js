const { trace, ctx } = require("autotel");

const chargePayment = trace(
  "chargePayment",
  /**
   * @param {import("./types.js").ChargePaymentArgs} args
   * @param {import("./types.js").ChargePaymentDeps} deps
   */
  async (args, deps) => {
    ctx.setAttribute("payment.customerId", args.customerId);
    ctx.setAttribute("payment.amountInCents", args.amountInCents);

    const result = await deps.charge(args.customerId, args.amountInCents);

    ctx.setAttribute("payment.success", result.success);
    if (result.transactionId) {
      ctx.setAttribute("payment.transactionId", result.transactionId);
    }

    return result;
  }
);

module.exports = { chargePayment };
