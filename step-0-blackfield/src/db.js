const { DB_URL } = require("./config.js");

// Global singleton. Imported everywhere. Good luck testing anything.
class DatabaseClient {
  constructor() {
    this.url = DB_URL;
    console.log(`[DB] Connected to ${this.url}`);
  }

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

  async checkStock(items) {
    console.log(`[DB] Checking stock for ${items.length} items`);
    return { available: true, shortages: [] };
  }

  async reserveStock(items) {
    console.log(`[DB] Reserving stock for ${items.length} items`);
  }

  async saveOrder(order) {
    console.log(`[DB] Saving order ${order.id}`);
    return order;
  }

  async updateOrderStatus(orderId, status) {
    console.log(`[DB] Updating order ${orderId} to ${status}`);
  }
}

// The singleton everyone imports
const db = new DatabaseClient();

module.exports = {
  DatabaseClient,
  db,
};
