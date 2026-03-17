function createDB(url) {
  return {
    async findCustomer(customerId) {
      console.log(`[DB] Finding customer ${customerId}`);
      return {
        id: customerId,
        name: "Alice Johnson",
        email: "alice@example.com",
        tier: "gold",
      };
    },

    async checkStock(items) {
      console.log(`[DB] Checking stock for ${items.length} items`);
      return { available: true, unavailableItems: [] };
    },

    async reserveStock(items) {
      console.log(`[DB] Reserving stock for ${items.length} items`);
    },

    async saveOrder(order) {
      console.log(`[DB] Saving order ${order.id}`);
      return order;
    },
  };
}

module.exports = { createDB };
