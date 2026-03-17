const { STRIPE_KEY } = require("./config.js");

// Another global singleton. Hardcoded to Stripe.
// The team talked about supporting PayPal in 2024. Still hasn't happened.
class PaymentGateway {
  constructor() {
    this.apiKey = STRIPE_KEY;
    console.log(`[Payment] Initialized with key ${this.apiKey.slice(0, 8)}...`);
  }

  async charge(customerId, amountInCents, currency = "usd") {
    console.log(
      `[Payment] Charging customer ${customerId}: ${amountInCents} ${currency}`
    );

    // Simulate payment processing
    if (amountInCents > 1000000) {
      return { success: false, error: "Amount exceeds limit" };
    }

    return {
      success: true,
      transactionId: `txn_${Date.now()}`,
    };
  }

  async refund(transactionId) {
    console.log(`[Payment] Refunding ${transactionId}`);
    return true;
  }
}

const paymentGateway = new PaymentGateway();

module.exports = {
  PaymentGateway,
  paymentGateway,
};
