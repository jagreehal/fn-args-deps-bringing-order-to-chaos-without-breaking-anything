const { processOrder } = require("../src/domain/process-order.js");
const pino = require("pino");
const { PassThrough } = require("node:stream");

function captureLogLines() {
  const lines = [];
  const stream = new PassThrough();
  stream.on("data", (chunk) => {
    try {
      lines.push(JSON.parse(chunk.toString()));
    } catch {
      // ignore non-JSON lines
    }
  });
  const logger = pino({ level: "info" }, stream);
  return { lines, logger };
}

function makeDeps(logger, overrides = {}) {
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
      transactionId: "txn_log_test",
    }),
    reserveStock: jest.fn().mockResolvedValue(undefined),
    saveOrder: jest.fn().mockImplementation(async (order) => order),
    sendConfirmation: jest.fn().mockResolvedValue(undefined),
    notifyOrder: jest.fn().mockResolvedValue(undefined),
    discountRules: new Map([["gold", 0.15]]),
    taxRate: 0.08,
    logger,
    ...overrides,
  };
}

const sampleItems = [
  { productId: "p1", name: "Widget", quantity: 2, priceInCents: 1000 },
];

describe("structured logging", () => {
  it("should emit log lines with customer context", async () => {
    const { lines, logger } = captureLogLines();
    const deps = makeDeps(logger);

    await processOrder({ customerId: "cust_1", items: sampleItems }, deps);

    // Allow stream to flush
    await new Promise((resolve) => setTimeout(resolve, 50));

    const customerLog = lines.find((l) => l["msg"] === "customer found");
    expect(customerLog).toBeDefined();
    expect(customerLog["customerName"]).toBe("Alice");
    expect(customerLog["tier"]).toBe("gold");
    expect(customerLog["customerId"]).toBe("cust_1");
  });

  it("should emit log lines with totals", async () => {
    const { lines, logger } = captureLogLines();
    const deps = makeDeps(logger);

    await processOrder({ customerId: "cust_1", items: sampleItems }, deps);

    await new Promise((resolve) => setTimeout(resolve, 50));

    const totalsLog = lines.find((l) => l["msg"] === "totals calculated");
    expect(totalsLog).toBeDefined();
    expect(totalsLog["subtotalInCents"]).toBe(2000);
    expect(totalsLog["discountInCents"]).toBe(300);
    expect(totalsLog["taxInCents"]).toBe(136);
    expect(totalsLog["totalInCents"]).toBe(1836);
  });

  it("should emit log line with transaction ID after payment", async () => {
    const { lines, logger } = captureLogLines();
    const deps = makeDeps(logger);

    await processOrder({ customerId: "cust_1", items: sampleItems }, deps);

    await new Promise((resolve) => setTimeout(resolve, 50));

    const paymentLog = lines.find((l) => l["msg"] === "payment charged");
    expect(paymentLog).toBeDefined();
    expect(paymentLog["transactionId"]).toBe("txn_log_test");
  });

  it("should emit final completion log line", async () => {
    const { lines, logger } = captureLogLines();
    const deps = makeDeps(logger);

    await processOrder({ customerId: "cust_1", items: sampleItems }, deps);

    await new Promise((resolve) => setTimeout(resolve, 50));

    const completionLog = lines.find((l) => l["msg"] === "order completed");
    expect(completionLog).toBeDefined();
    expect(completionLog["totalInCents"]).toBe(1836);
    expect(completionLog["orderId"]).toBeDefined();
  });
});
