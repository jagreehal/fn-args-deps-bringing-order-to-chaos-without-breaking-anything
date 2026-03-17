const { db } = require("./db.js");
const { paymentGateway } = require("./payment-gateway.js");
const { emailService } = require("./email-service.js");
const { inventoryService } = require("./inventory-service.js");

// The god class. Every method has access to every dependency via `this`.
// Original author left in 2023. Three people have added features since.
// Nobody is sure which methods use which dependencies.
class OrderProcessor {
  constructor() {
    this.db = db;
    this.payment = paymentGateway;
    this.email = emailService;
    this.inventory = inventoryService;

    // Business rules hardcoded in the constructor.
    // Someone added these in a hotfix. Nobody documented why.
    /** @type {Map<string, number>} */
    this.discountRules = new Map([
      ["gold", 0.15],
      ["silver", 0.1],
      ["bronze", 0.05],
    ]);
    this.taxRate = parseFloat(process.env.TAX_RATE || "0.08");
  }

  /**
   * @param {string} customerId
   * @param {Array<{productId: string, name: string, quantity: number, priceInCents: number}>} items
   * @returns {Promise<{id: string, customerId: string, items: Array<{productId: string, name: string, quantity: number, priceInCents: number}>, totalInCents: number, status: string, createdAt: Date}>}
   */
  async processOrder(customerId, items) {
    console.log(`[OrderProcessor] Processing order for ${customerId}`);
    const startTime = Date.now();

    // Step 1: Look up customer
    const customer = await this.db.findCustomer(customerId);
    if (!customer) {
      console.log(`[OrderProcessor] Customer ${customerId} not found`);
      throw new Error(`Customer not found: ${customerId}`);
    }
    console.log(`[OrderProcessor] Found customer: ${customer.name}`);

    // Step 2: Check inventory
    const stockResult = await this.inventory.check(items);
    if (!stockResult.available) {
      console.log(`[OrderProcessor] Inventory shortage`);
      throw new Error("Insufficient inventory");
    }

    // Step 3: Calculate total with discount and tax
    const subtotal = items.reduce(
      (sum, item) => sum + item.priceInCents * item.quantity,
      0
    );
    const discount = this.discountRules.get(customer.loyaltyTier) || 0;
    const discountedTotal = Math.round(subtotal * (1 - discount));
    const totalWithTax = Math.round(discountedTotal * (1 + this.taxRate));

    console.log(
      `[OrderProcessor] Subtotal: ${subtotal}, discount: ${discount}, total: ${totalWithTax}`
    );

    // Step 4: Charge payment
    const paymentResult = await this.payment.charge(
      customerId,
      totalWithTax
    );
    if (!paymentResult.success) {
      console.log(
        `[OrderProcessor] Payment failed: ${paymentResult.error}`
      );
      throw new Error(`Payment failed: ${paymentResult.error}`);
    }

    // Step 5: Reserve inventory
    await this.inventory.reserve(items);

    // Step 6: Save order
    const order = {
      id: `ord_${Date.now()}`,
      customerId,
      items,
      totalInCents: totalWithTax,
      status: "confirmed",
      createdAt: new Date(),
    };
    const savedOrder = await this.db.saveOrder(order);

    // Step 7: Send confirmation email
    await this.email.send(
      customer.email,
      "Order Confirmed",
      `Your order ${savedOrder.id} for $${(totalWithTax / 100).toFixed(2)} has been confirmed.`
    );

    const duration = Date.now() - startTime;
    console.log(
      `[OrderProcessor] Order ${savedOrder.id} completed in ${duration}ms`
    );

    return savedOrder;
  }

  // This method only uses this.db, but you'd never know from the constructor.
  /**
   * @param {string} orderId
   * @returns {Promise<string>}
   */
  async getOrderStatus(orderId) {
    console.log(`[OrderProcessor] Getting status for ${orderId}`);
    // In reality, reads from DB. Simulated here.
    return "confirmed";
  }

  // Added during a 2am incident. Nobody remembers why the sleep is there.
  /**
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
