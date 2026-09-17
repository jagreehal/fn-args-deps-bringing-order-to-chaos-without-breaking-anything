require("./instrumentation.js");
const express = require("express");
const { structuredErrorToJSON } = require("autotel");
const { createOrderService } = require("./composition/create-order-service.js");
const { config } = require("./config.js");

const app = express();
app.use(express.json());

const orderService = createOrderService({
  dbUrl: config.DB_URL,
  stripeKey: config.STRIPE_KEY,
  smtpHost: config.SMTP_HOST,
  smtpPort: config.SMTP_PORT,
  taxRate: config.TAX_RATE,
  webhookEnabled: config.WEBHOOK_ENABLED,
  webhookUrl: config.WEBHOOK_URL,
  discountRules: new Map([
    ["gold", 0.15],
    ["silver", 0.1],
    ["bronze", 0.05],
  ]),
});

app.post("/orders", async (req, res) => {
  try {
    const order = await orderService.processOrder(req.body);
    res.status(201).json(order);
  } catch (error) {
    const structured = /** @type {import("autotel").StructuredError} */ (error);
    if (structured.status) {
      res.status(structured.status).json(structuredErrorToJSON(structured));
    } else {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  }
});

app.listen(config.PORT, () => {
  console.log(`Order API listening on port ${config.PORT}`);
});
