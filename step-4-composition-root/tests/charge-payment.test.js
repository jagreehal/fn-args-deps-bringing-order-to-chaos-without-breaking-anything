const { chargePayment } = require("../src/domain/charge-payment.js");

describe("chargePayment", () => {
  it("should return success when payment succeeds", async () => {
    const deps = {
      charge: jest.fn().mockResolvedValue({
        success: true,
        transactionId: "txn-abc",
      }),
    };

    const result = await chargePayment(
      { customerId: "cust-1", amountInCents: 5000 },
      deps
    );

    expect(result.success).toBe(true);
    expect(result.transactionId).toBe("txn-abc");
    expect(deps.charge).toHaveBeenCalledWith("cust-1", 5000);
  });

  it("should return failure when payment fails", async () => {
    const deps = {
      charge: jest.fn().mockResolvedValue({
        success: false,
        transactionId: "",
      }),
    };

    const result = await chargePayment(
      { customerId: "cust-1", amountInCents: 5000 },
      deps
    );

    expect(result.success).toBe(false);
  });
});
