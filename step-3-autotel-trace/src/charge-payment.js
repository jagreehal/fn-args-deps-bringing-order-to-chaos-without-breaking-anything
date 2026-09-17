const { trace, ctx } = require("autotel");
const { paymentGateway: _paymentGateway } = require("./payment-gateway.js");

/** @type {{ charge: (customerId: string, amountInCents: number) => Promise<{success: boolean, transactionId?: string, error?: string}> }} */
const defaultDeps = {
  charge: (customerId, amount) => _paymentGateway.charge(customerId, amount),
};

const chargePayment = trace(
  "chargePayment",
  /**
   * @param {{ customerId: string, amountInCents: number }} args
   * @param {typeof defaultDeps} [deps]
   */
  async (args, deps = defaultDeps) => {
    ctx.setAttribute("payment.customerId", args.customerId);
    ctx.setAttribute("payment.amountInCents", args.amountInCents);
    return deps.charge(args.customerId, args.amountInCents);
  }
);

module.exports = { chargePayment };
