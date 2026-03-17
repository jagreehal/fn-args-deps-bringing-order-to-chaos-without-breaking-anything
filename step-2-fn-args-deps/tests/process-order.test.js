const { processOrder } = require("../src/process-order.js");

function makeDeps(overrides = {}) {
  return {
    findCustomer: jest.fn().mockResolvedValue({
      id: "cust_1",
      name: "Alice",
      email: "alice@test.com",
      loyaltyTier: "gold",
    }),
    checkInventory: jest.fn().mockResolvedValue({ available: true }),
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
    // gold discount 15% => 2000 * 0.85 = 1700
    // tax 8% => 1700 * 1.08 = 1836
    expect(order.totalInCents).toBe(1836);
    expect(order.status).toBe("confirmed");
    expect(order.customerId).toBe("cust_1");
    expect(order.items).toEqual(sampleItems);

    expect(deps.findCustomer).toHaveBeenCalledWith("cust_1");
    expect(deps.checkInventory).toHaveBeenCalledWith(sampleItems);
    expect(deps.chargePayment).toHaveBeenCalledWith("cust_1", 1836);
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
    ).rejects.toThrow("Customer not found: cust_unknown");
  });

  it("should throw on inventory shortage", async () => {
    const deps = makeDeps({
      checkInventory: jest.fn().mockResolvedValue({
        available: false,
        shortages: [{ productId: "p1", requested: 2, available: 0 }],
      }),
    });

    await expect(
      processOrder({ customerId: "cust_1", items: sampleItems }, deps)
    ).rejects.toThrow("Insufficient inventory");

    // Payment should never be attempted
    expect(deps.chargePayment).not.toHaveBeenCalled();
  });

  it("should throw on payment failure", async () => {
    const deps = makeDeps({
      chargePayment: jest.fn().mockResolvedValue({
        success: false,
        error: "Card declined",
      }),
    });

    await expect(
      processOrder({ customerId: "cust_1", items: sampleItems }, deps)
    ).rejects.toThrow("Payment failed: Card declined");

    // Stock should not be reserved if payment fails
    expect(deps.reserveStock).not.toHaveBeenCalled();
  });

  it("should apply bronze discount correctly", async () => {
    const deps = makeDeps({
      findCustomer: jest.fn().mockResolvedValue({
        id: "cust_2",
        name: "Bob",
        email: "bob@test.com",
        loyaltyTier: "bronze",
      }),
    });

    const order = await processOrder({ customerId: "cust_2", items: sampleItems }, deps);

    // subtotal = 2000, bronze 5% => 2000 * 0.95 = 1900, tax 8% => 1900 * 1.08 = 2052
    expect(order.totalInCents).toBe(2052);
  });
});
