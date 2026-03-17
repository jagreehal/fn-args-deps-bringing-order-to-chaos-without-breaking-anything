const { sendConfirmation } = require("../src/domain/send-confirmation.js");

describe("sendConfirmation", () => {
  it("should send an email with order details", async () => {
    const deps = {
      sendEmail: jest.fn().mockResolvedValue(undefined),
    };

    await sendConfirmation(
      { email: "jane@example.com", orderId: "order-1", totalInCents: 1836 },
      deps
    );

    expect(deps.sendEmail).toHaveBeenCalledWith(
      "jane@example.com",
      "Order Confirmation - order-1",
      "Thank you for your order! Your order order-1 for $18.36 has been confirmed."
    );
  });
});
