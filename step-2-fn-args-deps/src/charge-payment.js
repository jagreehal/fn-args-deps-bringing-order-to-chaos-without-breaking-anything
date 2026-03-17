const { paymentGateway: _paymentGateway } = require("./payment-gateway.js");

/**
 * @param {Object} args
 * @param {string} args.customerId
 * @param {number} args.amountInCents
 * @param {Object} [deps]
 * @param {(customerId: string, amountInCents: number) => Promise<{success: boolean, transactionId?: string, error?: string}>} deps.charge
 * @returns {Promise<{success: boolean, transactionId?: string, error?: string}>}
 */
async function chargePayment(args, deps = defaultDeps) {
  return deps.charge(args.customerId, args.amountInCents);
}

const defaultDeps = {
  charge: (customerId, amount) => _paymentGateway.charge(customerId, amount),
};

module.exports = { chargePayment };
