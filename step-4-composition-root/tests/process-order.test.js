const { processOrder } = require("../src/domain/process-order.js");

function createMockDeps(overrides) {
  return {
    findCustomer: jest.fn().mockResolvedValue({
      id: "cust-1",
      name: "Jane Doe",
      email: "jane@example.com",
      tier: "gold",
    }),
    checkInventory: jest.fn().mockResolvedValue({
      available: true,
      unavailableItems: [],
    }),
    chargePayment: jest.fn().mockResolvedValue({
      success: true,
      transactionId: "txn-123",
    }),
    reserveStock: jest.fn().mockResolvedValue(undefined),
    saveOrder: jest.fn().mockImplementation((order) => Promise.resolve(order)),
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
  it("should process a valid order end-to-end", async () => {
    const deps = createMockDeps();
    const result = await processOrder(
      { customerId: "cust-1", items: sampleItems },
      deps
    );

    expect(result.customerId).toBe("cust-1");
    expect(result.status).toBe("confirmed");
    expect(result.transactionId).toBe("txn-123");
    expect(deps.findCustomer).toHaveBeenCalledWith("cust-1");
    expect(deps.checkInventory).toHaveBeenCalledWith({ items: sampleItems });
    expect(deps.reserveStock).toHaveBeenCalledWith(sampleItems);
    expect(deps.saveOrder).toHaveBeenCalled();
    expect(deps.sendConfirmation).toHaveBeenCalled();
  });

  it("should throw when customer not found", async () => {
    const deps = createMockDeps({
      findCustomer: jest.fn().mockResolvedValue(null),
    });

    await expect(
      processOrder({ customerId: "missing", items: sampleItems }, deps)
    ).rejects.toThrow("Customer missing not found");
  });

  it("should throw when inventory is unavailable", async () => {
    const deps = createMockDeps({
      checkInventory: jest.fn().mockResolvedValue({
        available: false,
        unavailableItems: ["Widget"],
      }),
    });

    await expect(
      processOrder({ customerId: "cust-1", items: sampleItems }, deps)
    ).rejects.toThrow("Items unavailable: Widget");
  });

  it("should throw when payment fails", async () => {
    const deps = createMockDeps({
      chargePayment: jest.fn().mockResolvedValue({
        success: false,
        transactionId: "",
      }),
    });

    await expect(
      processOrder({ customerId: "cust-1", items: sampleItems }, deps)
    ).rejects.toThrow("Payment failed");
  });

  it("should apply gold tier discount", async () => {
    const deps = createMockDeps();
    const result = await processOrder(
      { customerId: "cust-1", items: sampleItems },
      deps
    );

    // 2 x 1000 = 2000 subtotal
    // 15% gold discount = 300
    // after discount = 1700
    // 8% tax = 136
    // total = 1836
    expect(result.subtotalInCents).toBe(2000);
    expect(result.discountInCents).toBe(300);
    expect(result.taxInCents).toBe(136);
    expect(result.totalInCents).toBe(1836);
  });

  it("should apply zero discount for unknown tier", async () => {
    const deps = createMockDeps({
      findCustomer: jest.fn().mockResolvedValue({
        id: "cust-2",
        name: "John",
        email: "john@example.com",
        tier: "unknown",
      }),
    });

    const result = await processOrder(
      { customerId: "cust-2", items: sampleItems },
      deps
    );

    expect(result.discountInCents).toBe(0);
    expect(result.subtotalInCents).toBe(2000);
    // 2000 * 0.08 = 160
    expect(result.taxInCents).toBe(160);
    expect(result.totalInCents).toBe(2160);
  });
});
