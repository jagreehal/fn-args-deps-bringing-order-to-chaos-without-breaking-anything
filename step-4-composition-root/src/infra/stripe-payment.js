class PaymentGateway {
  async charge(customerId, amountInCents) {
    // Simulated Stripe charge
    return {
      success: true,
      transactionId: `txn_${crypto.randomUUID()}`,
    };
  }
}

const paymentGateway = new PaymentGateway();

module.exports = { paymentGateway };
