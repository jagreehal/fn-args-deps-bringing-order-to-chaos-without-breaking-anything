const { chargePayment } = require("../src/charge-payment.js");

describe("chargePayment", () => {
  it("should return success when charge succeeds", async () => {
    const deps = {
      charge: jest.fn().mockResolvedValue({ success: true, transactionId: "txn_abc" }),
    };

    const result = await chargePayment(
      { customerId: "cust_1", amountInCents: 5000 },
      deps
    );

    expect(result.success).toBe(true);
    expect(result.transactionId).toBe("txn_abc");
    expect(deps.charge).toHaveBeenCalledWith("cust_1", 5000);
  });

  it("should return failure when charge fails", async () => {
    const deps = {
      charge: jest.fn().mockResolvedValue({ success: false, error: "Declined" }),
    };

    const result = await chargePayment(
      { customerId: "cust_1", amountInCents: 5000 },
      deps
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("Declined");
  });
});
