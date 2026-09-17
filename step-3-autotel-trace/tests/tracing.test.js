// Proves step-3's claim: trace() changes nothing for callers, and every call
// records a span carrying the business facts.
const { createMemoryExporter } = require("autotel/testing");
const { init, flush, shutdown, SpanStatusCode } = require("autotel");

// The SDK must be initialised before the traced modules load, the same way
// index.js requires instrumentation.js first.
const exporter = createMemoryExporter();
init({ service: "order-api-test", spanExporters: [exporter] });
const { processOrder } = require("../src/process-order.js");
const { chargePayment } = require("../src/charge-payment.js");

const sampleItems = [{ productId: "p1", name: "Widget", quantity: 2, priceInCents: 1000 }];

function makeDeps() {
  return {
    findCustomer: async () => ({ id: "cust_1", name: "Alice", email: "a@t.com", loyaltyTier: "gold" }),
    checkInventory: async () => ({ available: true }),
    // Route through the real traced function so a child span exists
    chargePayment: (customerId, amount) =>
      chargePayment(
        { customerId, amountInCents: amount },
        { charge: async () => ({ success: true, transactionId: "txn_1" }) }
      ),
    reserveStock: async () => {},
    saveOrder: async (order) => order,
    sendConfirmation: async () => {},
    discountRules: new Map([["gold", 0.15]]),
    taxRate: 0.08,
  };
}

const span = (name) => {
  const found = exporter.findSpan(name);
  if (!found) throw new Error(`no span named ${name}; got ${exporter.spans().map((s) => s.name)}`);
  return found;
};

beforeEach(() => {
  exporter.reset();
  jest.spyOn(console, "log").mockImplementation(() => {});
});
afterAll(() => shutdown());

describe("tracing", () => {
  it("records one span per traced function, nested under the caller", async () => {
    await processOrder({ customerId: "cust_1", items: sampleItems }, makeDeps());
    await flush();

    expect(span("chargePayment").parentSpanId).toBe(span("processOrder").spanId);
    expect(span("chargePayment").traceId).toBe(span("processOrder").traceId);
  });

  it("puts the business facts on the span", async () => {
    await processOrder({ customerId: "cust_1", items: sampleItems }, makeDeps());
    await flush();

    expect(span("processOrder").attributes).toMatchObject({
      "order.customerId": "cust_1",
      "order.itemCount": 1,
      "order.totalInCents": 1836,
      "customer.loyaltyTier": "gold",
    });
    expect(span("chargePayment").attributes).toMatchObject({ "payment.amountInCents": 1836 });
  });

  it("marks the span as failed when the function throws", async () => {
    const deps = { ...makeDeps(), findCustomer: async () => null };
    await expect(processOrder({ customerId: "nope", items: sampleItems }, deps)).rejects.toThrow(
      "Customer not found"
    );
    await flush();

    expect(span("processOrder").status.code).toBe(SpanStatusCode.ERROR);
  });
});
