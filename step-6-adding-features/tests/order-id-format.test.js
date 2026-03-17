const { processOrder } = require("../src/domain/process-order.js");
const pino = require("pino");

const silentLogger = pino({ level: "silent" });

function makeDeps() {
  return {
    findCustomer: jest.fn().mockResolvedValue({
      id: "cust_1",
      name: "Alice",
      email: "alice@test.com",
      tier: "gold",
    }),
    checkInventory: jest.fn().mockResolvedValue({ available: true, unavailableItems: [] }),
    chargePayment: jest.fn().mockResolvedValue({
      success: true,
      transactionId: "txn_123",
    }),
    reserveStock: jest.fn().mockResolvedValue(undefined),
    saveOrder: jest.fn().mockImplementation(async (order) => order),
    sendConfirmation: jest.fn().mockResolvedValue(undefined),
    notifyOrder: jest.fn().mockResolvedValue(undefined),
    discountRules: new Map([["gold", 0.15]]),
    taxRate: 0.08,
    logger: silentLogger,
  };
}

const sampleItems = [
  { productId: "p1", name: "Widget", quantity: 1, priceInCents: 1000 },
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("order ID format", () => {
  it("should generate order IDs with ord_ prefix and a valid UUID", async () => {
    const deps = makeDeps();
    const order = await processOrder({ customerId: "cust_1", items: sampleItems }, deps);

    expect(order.id).toMatch(/^ord_/);

    const uuid = order.id.slice(4); // strip "ord_"
    expect(uuid).toMatch(UUID_REGEX);
  });

  it("should generate unique order IDs across calls", async () => {
    const order1 = await processOrder({ customerId: "cust_1", items: sampleItems }, makeDeps());
    const order2 = await processOrder({ customerId: "cust_1", items: sampleItems }, makeDeps());

    expect(order1.id).not.toBe(order2.id);
  });
});
