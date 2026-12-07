/**
 * Characterization tests for OrderProcessor.
 *
 * These tests lock the CURRENT behavior of the god class. They don't assert
 * correctness — they assert "what happens now." If the code has a bug, these
 * tests enshrine that bug. We fix bugs AFTER we have safe refactoring coverage.
 *
 * Why jest.mock()? Because every dependency is a global singleton instantiated
 * at import time. There's no constructor injection, no factory, no seam.
 * The only way to intercept is module-level mocking. That's the problem
 * we'll fix in step 2.
 */

jest.mock("../src/db.js", () => ({
  db: {
    findCustomer: jest.fn(),
    checkStock: jest.fn(),
    reserveStock: jest.fn(),
    saveOrder: jest.fn(),
    updateOrderStatus: jest.fn(),
  },
}));

jest.mock("../src/payment-gateway.js", () => ({
  paymentGateway: {
    charge: jest.fn(),
    refund: jest.fn(),
  },
}));

jest.mock("../src/email-service.js", () => ({
  emailService: {
    send: jest.fn(),
  },
}));

jest.mock("../src/inventory-service.js", () => ({
  inventoryService: {
    check: jest.fn(),
    reserve: jest.fn(),
  },
}));

const { OrderProcessor } = require("../src/order-processor.js");
const { db } = require("../src/db.js");
const { paymentGateway } = require("../src/payment-gateway.js");
const { emailService } = require("../src/email-service.js");
const { inventoryService } = require("../src/inventory-service.js");

// ---------- Test data ----------

const TEST_CUSTOMER_ID = "cust_123";

/** @type {Array<{productId: string, name: string, quantity: number, priceInCents: number}>} */
const TEST_ITEMS = [
  { productId: "prod_a", name: "Widget", quantity: 2, priceInCents: 1000 },
  { productId: "prod_b", name: "Gadget", quantity: 1, priceInCents: 2500 },
];

// ---------- Tests ----------

describe("OrderProcessor.processOrder — characterization", () => {
  /** @type {OrderProcessor} */
  let processor;

  beforeEach(() => {
    jest.clearAllMocks();

    // Default happy-path stubs
    db.findCustomer.mockResolvedValue({
      id: TEST_CUSTOMER_ID,
      name: "Alice Johnson",
      email: "alice@example.com",
      loyaltyTier: "gold",
    });

    inventoryService.check.mockResolvedValue({ available: true });
    inventoryService.reserve.mockResolvedValue(undefined);

    paymentGateway.charge.mockResolvedValue({
      success: true,
      transactionId: "txn_test_123",
    });

    db.saveOrder.mockImplementation(async (order) => order);
    emailService.send.mockResolvedValue(undefined);

    processor = new OrderProcessor();
  });

  it("returns a confirmed order with correctly calculated total", async () => {
    const order = await processor.processOrder(TEST_CUSTOMER_ID, TEST_ITEMS);

    // Characterize the current pricing math:
    //   subtotal = (2 * 1000) + (1 * 2500) = 4500
    //   gold discount = 15% -> discountedTotal = Math.round(4500 * 0.85) = 3825
    //   tax = 8% -> totalWithTax = Math.round(3825 * 1.08) = 4131
    expect(order.status).toBe("confirmed");
    expect(order.totalInCents).toBe(4131);
    expect(order.customerId).toBe(TEST_CUSTOMER_ID);
    expect(order.items).toEqual(TEST_ITEMS);
  });

  it("sends a confirmation email to the customer", async () => {
    await processor.processOrder(TEST_CUSTOMER_ID, TEST_ITEMS);

    expect(emailService.send).toHaveBeenCalledTimes(1);
    expect(emailService.send).toHaveBeenCalledWith(
      "alice@example.com",
      "Order Confirmed",
      expect.stringContaining("$41.31")
    );
  });

  it("calls all dependencies with correct arguments", async () => {
    await processor.processOrder(TEST_CUSTOMER_ID, TEST_ITEMS);

    // Lock the call sequence: find customer -> check inventory -> charge -> reserve -> save -> email
    expect(db.findCustomer).toHaveBeenCalledWith(TEST_CUSTOMER_ID);
    expect(inventoryService.check).toHaveBeenCalledWith(TEST_ITEMS);
    expect(paymentGateway.charge).toHaveBeenCalledWith(TEST_CUSTOMER_ID, 4131);
    expect(inventoryService.reserve).toHaveBeenCalledWith(TEST_ITEMS);
    expect(db.saveOrder).toHaveBeenCalledTimes(1);
    expect(emailService.send).toHaveBeenCalledTimes(1);

    // toHaveBeenCalledWith says nothing about order. Compare when each mock was first called.
    const sequence = [
      db.findCustomer,
      inventoryService.check,
      paymentGateway.charge,
      inventoryService.reserve,
      db.saveOrder,
      emailService.send,
    ].map((fn) => fn.mock.invocationCallOrder[0]);
    expect(sequence).toEqual([...sequence].sort((a, b) => a - b));
  });

  it("saves the order record as it is stored today", async () => {
    await processor.processOrder(TEST_CUSTOMER_ID, TEST_ITEMS);

    // The response and the stored record are two contracts. The saveOrder mock echoes its
    // input, so the response test above can't tell them apart. Pin what gets written.
    expect(db.saveOrder).toHaveBeenCalledWith({
      id: expect.stringMatching(/^ord_\d+$/),
      customerId: TEST_CUSTOMER_ID,
      items: TEST_ITEMS,
      totalInCents: 4131,
      status: "confirmed",
      createdAt: expect.any(Date),
    });
  });

  it("throws when payment fails", async () => {
    paymentGateway.charge.mockResolvedValue({
      success: false,
      error: "Amount exceeds limit",
    });

    await expect(
      processor.processOrder(TEST_CUSTOMER_ID, TEST_ITEMS)
    ).rejects.toThrow("Payment failed: Amount exceeds limit");

    // Characterize: inventory is NOT reserved and order is NOT saved on payment failure
    expect(inventoryService.reserve).not.toHaveBeenCalled();
    expect(db.saveOrder).not.toHaveBeenCalled();
    expect(emailService.send).not.toHaveBeenCalled();
  });

  it("throws when customer is not found", async () => {
    db.findCustomer.mockResolvedValue(null);

    await expect(
      processor.processOrder("cust_unknown", TEST_ITEMS)
    ).rejects.toThrow("Customer not found: cust_unknown");
  });

  it("throws when inventory is insufficient", async () => {
    inventoryService.check.mockResolvedValue({
      available: false,
      shortages: [{ productId: "prod_a", requested: 2, available: 0 }],
    });

    await expect(
      processor.processOrder(TEST_CUSTOMER_ID, TEST_ITEMS)
    ).rejects.toThrow("Insufficient inventory");

    // Characterize: payment is NOT attempted when inventory check fails
    expect(paymentGateway.charge).not.toHaveBeenCalled();
  });
});
