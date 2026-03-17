const { STRIPE_KEY } = require("./config.js");

// Another global singleton. Hardcoded to Stripe.
// The team talked about supporting PayPal in 2024. Still hasn't happened.
class PaymentGateway {
  /** @type {string} */
  #apiKey;

  constructor() {
    this.#apiKey = STRIPE_KEY;
    console.log(`[Payment] Initialized with key ${this.#apiKey.slice(0, 8)}...`);
  }

  /**
   * @param {string} customerId
   * @param {number} amountInCents
   * @param {string} [currency="usd"]
   * @returns {Promise<{success: boolean, transactionId?: string, error?: string}>}
   */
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

  /**
   * @param {string} transactionId
   * @returns {Promise<boolean>}
   */
  async refund(transactionId) {
    console.log(`[Payment] Refunding ${transactionId}`);
    return true;
  }
}

const paymentGateway = new PaymentGateway();

module.exports = { paymentGateway };
