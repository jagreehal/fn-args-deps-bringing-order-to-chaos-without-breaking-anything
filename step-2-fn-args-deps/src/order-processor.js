const { db } = require("./db.js");
const { paymentGateway } = require("./payment-gateway.js");
const { processOrder } = require("./process-order.js");

// The god class still exists for backward compatibility,
// but processOrder now delegates to the extracted standalone function.
class OrderProcessor {
  constructor() {
    this.db = db;
    this.payment = paymentGateway;
  }

  /**
   * @param {string} customerId
   * @param {Array<{productId: string, name: string, quantity: number, priceInCents: number}>} items
   * @returns {Promise<Object>}
   */
  async processOrder(customerId, items) {
    // Delegate to the extracted standalone function.
    // Existing callers don't break — same signature, same behavior.
    return processOrder({ customerId, items });
  }

  /**
   * @param {string} orderId
   * @returns {Promise<string>}
   */
  // This method only uses this.db, but you'd never know from the constructor.
  async getOrderStatus(orderId) {
    console.log(`[OrderProcessor] Getting status for ${orderId}`);
    // In reality, reads from DB. Simulated here.
    return "confirmed";
  }

  /**
   * Added during a 2am incident. Nobody remembers why the sleep is there.
   * @param {string} orderId
   * @param {string} customerId
   * @param {number} amountInCents
   * @returns {Promise<boolean>}
   */
  async retryFailedPayment(orderId, customerId, amountInCents) {
    console.log(`[OrderProcessor] Retrying payment for ${orderId}`);
    for (let attempt = 1; attempt <= 3; attempt++) {
      console.log(`[OrderProcessor] Attempt ${attempt}/3`);
      const result = await this.payment.charge(customerId, amountInCents);
      if (result.success) {
        await this.db.updateOrderStatus(orderId, "confirmed");
        return true;
      }
      // The mysterious sleep. Removing it broke things in staging once.
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
    return false;
  }
}

// Singleton instance used by the route handler
const orderProcessor = new OrderProcessor();

module.exports = { OrderProcessor, orderProcessor };
