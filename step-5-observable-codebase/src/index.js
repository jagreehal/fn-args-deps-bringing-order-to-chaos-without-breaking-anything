require("./instrumentation.js");
const express = require("express");
const { structuredErrorToJSON } = require("autotel");
const { createOrderService } = require("./composition/create-order-service.js");

const app = express();
app.use(express.json());

const orderService = createOrderService({
  dbUrl: process.env.DB_URL || "postgres://localhost:5432/orders",
  stripeKey: process.env.STRIPE_KEY || "sk_test_fake",
  smtpHost: process.env.SMTP_HOST || "localhost",
  smtpPort: parseInt(process.env.SMTP_PORT || "587"),
  taxRate: parseFloat(process.env.TAX_RATE || "0.08"),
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

app.listen(3000, () => {
  console.log("Order API listening on port 3000");
});
