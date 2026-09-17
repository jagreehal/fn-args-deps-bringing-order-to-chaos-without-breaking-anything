const { processOrder } = require("../src/domain/process-order.js");
const pino = require("pino");

const silentLogger = pino({ level: "silent" });

function makeDeps(overrides = {}) {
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
    discountRules: new Map([
      ["gold", 0.15],
      ["silver", 0.1],
      ["bronze", 0.05],
    ]),
    taxRate: 0.08,
    logger: silentLogger,
    ...overrides,
  };
}

const sampleItems = [
  { productId: "p1", name: "Widget", quantity: 2, priceInCents: 1000 },
];

describe("processOrder", () => {
  it("should process a successful order with correct total calculation", async () => {
    const deps = makeDeps();
    const order = await processOrder({ customerId: "cust_1", items: sampleItems }, deps);

    // subtotal = 2 * 1000 = 2000
    // gold discount 15% => Math.round(2000 * 0.15) = 300, after = 1700
    // tax 8% => Math.round(1700 * 0.08) = 136
    // total = 1700 + 136 = 1836
    expect(order.totalInCents).toBe(1836);
    expect(order.subtotalInCents).toBe(2000);
    expect(order.discountInCents).toBe(300);
    expect(order.taxInCents).toBe(136);
    expect(order.status).toBe("confirmed");
    expect(order.customerId).toBe("cust_1");
    expect(order.items).toEqual(sampleItems);
    expect(order.transactionId).toBe("txn_123");

    expect(deps.findCustomer).toHaveBeenCalledWith("cust_1");
    expect(deps.checkInventory).toHaveBeenCalledWith({ items: sampleItems });
    expect(deps.chargePayment).toHaveBeenCalledWith({ customerId: "cust_1", amountInCents: 1836 });
    expect(deps.reserveStock).toHaveBeenCalledWith(sampleItems);
    expect(deps.saveOrder).toHaveBeenCalled();
    expect(deps.sendConfirmation).toHaveBeenCalled();
  });

  it("should throw when customer is not found", async () => {
    const deps = makeDeps({
      findCustomer: jest.fn().mockResolvedValue(null),
    });

    await expect(
      processOrder({ customerId: "cust_unknown", items: sampleItems }, deps)
    ).rejects.toMatchObject({
      message: "Customer not found",
      status: 404,
      code: "CUSTOMER_NOT_FOUND",
      fix: expect.any(String),
    });
  });

  it("should throw on inventory shortage", async () => {
    const deps = makeDeps({
      checkInventory: jest.fn().mockResolvedValue({
        available: false,
        unavailableItems: ["p1"],
      }),
    });

    await expect(
      processOrder({ customerId: "cust_1", items: sampleItems }, deps)
    ).rejects.toMatchObject({
      status: 409,
      code: "INVENTORY_SHORTAGE",
      why: "Items out of stock: p1",
    });

    // Payment should never be attempted
    expect(deps.chargePayment).not.toHaveBeenCalled();
  });

  it("should throw on payment failure", async () => {
    const deps = makeDeps({
      chargePayment: jest.fn().mockResolvedValue({
        success: false,
        transactionId: "",
      }),
    });

    await expect(
      processOrder({ customerId: "cust_1", items: sampleItems }, deps)
    ).rejects.toMatchObject({ status: 402, code: "PAYMENT_FAILED" });

    // Stock should not be reserved if payment fails
    expect(deps.reserveStock).not.toHaveBeenCalled();
  });

  it("should apply bronze discount correctly", async () => {
    const deps = makeDeps({
      findCustomer: jest.fn().mockResolvedValue({
        id: "cust_2",
        name: "Bob",
        email: "bob@test.com",
        tier: "bronze",
      }),
    });

    const order = await processOrder({ customerId: "cust_2", items: sampleItems }, deps);

    // subtotal = 2000, bronze 5% => Math.round(2000 * 0.05) = 100, after = 1900
    // tax 8% => Math.round(1900 * 0.08) = 152, total = 1900 + 152 = 2052
    expect(order.subtotalInCents).toBe(2000);
    expect(order.discountInCents).toBe(100);
    expect(order.taxInCents).toBe(152);
    expect(order.totalInCents).toBe(2052);
  });
});
