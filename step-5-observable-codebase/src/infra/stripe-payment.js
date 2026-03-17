function createPaymentGateway(apiKey) {
  return {
    async charge(customerId, amountInCents) {
      console.log(`[Payment] Charging customer ${customerId}: ${amountInCents}`);

      if (amountInCents > 1000000) {
        return { success: false, error: "Amount exceeds limit" };
      }

      return {
        success: true,
        transactionId: `txn_${Date.now()}`,
      };
    },
  };
}

module.exports = { createPaymentGateway };
