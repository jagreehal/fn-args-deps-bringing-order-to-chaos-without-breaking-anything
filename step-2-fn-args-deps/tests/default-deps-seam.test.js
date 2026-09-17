// The seam, stated as a test. With no deps the old singleton still answers,
// so existing callers keep working. With deps the singleton is never touched.
// Step 4 deletes the first half of this file.
const { chargePayment } = require("../src/charge-payment.js");
const { paymentGateway } = require("../src/payment-gateway.js");

beforeEach(() => jest.spyOn(console, "log").mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

describe("defaultDeps seam", () => {
  it("falls back to the singleton when no deps are passed", async () => {
    const charge = jest.spyOn(paymentGateway, "charge");

    const result = await chargePayment({ customerId: "cust_1", amountInCents: 5000 });

    expect(charge).toHaveBeenCalledWith("cust_1", 5000);
    expect(result.success).toBe(true);
  });

  it("never touches the singleton when deps are passed", async () => {
    const charge = jest.spyOn(paymentGateway, "charge");
    const deps = { charge: jest.fn().mockResolvedValue({ success: false, error: "Declined" }) };

    const result = await chargePayment({ customerId: "cust_1", amountInCents: 5000 }, deps);

    expect(charge).not.toHaveBeenCalled();
    expect(result).toEqual({ success: false, error: "Declined" });
  });
});
