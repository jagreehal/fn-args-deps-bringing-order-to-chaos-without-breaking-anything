const { db } = require("./db.js");

// Coupled directly to the db singleton. No way to test without hitting the real db
// or doing module-mocking gymnastics.
class InventoryService {
  /**
   * @param {Array<{productId: string, name: string, quantity: number, priceInCents: number}>} items
   * @returns {Promise<{available: boolean, shortages?: Array<{productId: string, requested: number, available: number}>}>}
   */
  async check(items) {
    console.log(`[Inventory] Checking ${items.length} items`);
    const result = await db.checkStock(items);
    if (!result.available) {
      return { available: false, shortages: result.shortages };
    }
    return { available: true };
  }

  /**
   * @param {Array<{productId: string, name: string, quantity: number, priceInCents: number}>} items
   * @returns {Promise<void>}
   */
  async reserve(items) {
    console.log(`[Inventory] Reserving ${items.length} items`);
    await db.reserveStock(items);
  }
}

const inventoryService = new InventoryService();

module.exports = { inventoryService };
