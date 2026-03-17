const { db } = require("./db.js");

// Coupled directly to the db singleton. No way to test without hitting the real db
// or doing module-mocking gymnastics.
class InventoryService {
  async check(items) {
    console.log(`[Inventory] Checking ${items.length} items`);
    const result = await db.checkStock(items);
    if (!result.available) {
      return { available: false, shortages: result.shortages };
    }
    return { available: true };
  }

  async reserve(items) {
    console.log(`[Inventory] Reserving ${items.length} items`);
    await db.reserveStock(items);
  }
}

const inventoryService = new InventoryService();

module.exports = {
  InventoryService,
  inventoryService,
};
