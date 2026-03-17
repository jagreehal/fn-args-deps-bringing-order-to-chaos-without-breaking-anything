require("./instrumentation.js");
const express = require("express");
const { createOrderService } = require("./composition/create-order-service.js");
const { OrderError } = require("./types.js");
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
    if (error instanceof OrderError) {
      res.status(error.status).json({
        error: error.message,
        code: error.code,
        why: error.why,
        fix: error.fix,
      });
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
