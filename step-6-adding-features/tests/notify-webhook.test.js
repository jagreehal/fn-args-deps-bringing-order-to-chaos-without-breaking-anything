const { notifyWebhook } = require("../src/domain/notify-webhook.js");
const pino = require("pino");

const silentLogger = pino({ level: "silent" });

const sampleArgs = {
  orderId: "ord_abc-123",
  customerId: "cust_1",
  customerName: "Alice",
  tier: "gold",
  totalInCents: 1836,
  itemCount: 2,
};

describe("notifyWebhook", () => {
  it("should post a payload with order details", async () => {
    const postWebhook = jest.fn().mockResolvedValue(undefined);

    await notifyWebhook(sampleArgs, { postWebhook, logger: silentLogger });

    expect(postWebhook).toHaveBeenCalledTimes(1);

    const payload = postWebhook.mock.calls[0][0];
    expect(payload.orderId).toBe("ord_abc-123");
    expect(payload.customerId).toBe("cust_1");
    expect(payload.totalInCents).toBe(1836);
    expect(payload.itemCount).toBe(2);
    expect(payload.text).toContain("ord_abc-123");
    expect(payload.text).toContain("$18.36");
    expect(payload.text).toContain("Alice");
  });

  it("should not swallow errors from the webhook client", async () => {
    const postWebhook = jest.fn().mockRejectedValue(new Error("Webhook failed: 500"));

    await expect(
      notifyWebhook(sampleArgs, { postWebhook, logger: silentLogger })
    ).rejects.toThrow("Webhook failed: 500");
  });
});
