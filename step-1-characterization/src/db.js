const { DB_URL } = require("./config.js");

// Global singleton. Imported everywhere. Good luck testing anything.
class DatabaseClient {
  constructor() {
    /** @type {string} */
    this.url = DB_URL;
    console.log(`[DB] Connected to ${this.url}`);
  }

  /**
   * @param {string} customerId
   * @returns {Promise<{id: string, name: string, email: string, loyaltyTier: "bronze"|"silver"|"gold"} | null>}
   */
  async findCustomer(customerId) {
    console.log(`[DB] Finding customer ${customerId}`);
    // In reality this hits Postgres. For the example, simulate.
    return {
      id: customerId,
      name: "Alice Johnson",
      email: "alice@example.com",
      loyaltyTier: "gold",
    };
  }

  /**
   * @param {Array<{productId: string, name: string, quantity: number, priceInCents: number}>} items
   * @returns {Promise<{available: boolean, shortages: Array<{productId: string, requested: number, available: number}>}>}
   */
  async checkStock(items) {
    console.log(`[DB] Checking stock for ${items.length} items`);
    return { available: true, shortages: [] };
  }

  /**
   * @param {Array<{productId: string, name: string, quantity: number, priceInCents: number}>} items
   * @returns {Promise<void>}
   */
  async reserveStock(items) {
    console.log(`[DB] Reserving stock for ${items.length} items`);
  }

  /**
   * @param {{id: string, customerId: string, items: Array<{productId: string, name: string, quantity: number, priceInCents: number}>, totalInCents: number, status: string, createdAt: Date}} order
   * @returns {Promise<{id: string, customerId: string, items: Array<{productId: string, name: string, quantity: number, priceInCents: number}>, totalInCents: number, status: string, createdAt: Date}>}
   */
  async saveOrder(order) {
    console.log(`[DB] Saving order ${order.id}`);
    return order;
  }

  /**
   * @param {string} orderId
   * @param {"pending"|"confirmed"|"failed"|"shipped"} status
   * @returns {Promise<void>}
   */
  async updateOrderStatus(orderId, status) {
    console.log(`[DB] Updating order ${orderId} to ${status}`);
  }
}

// The singleton everyone imports
const db = new DatabaseClient();

module.exports = { db };
