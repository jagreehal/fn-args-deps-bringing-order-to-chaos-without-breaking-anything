require("./instrumentation.js");
const express = require("express");
const { orderProcessor } = require("./order-processor.js");

const app = express();
app.use(express.json());

app.post("/orders", async (req, res) => {
  try {
    const { customerId, items } = req.body;
    const order = await orderProcessor.processOrder(customerId, items);
    res.status(201).json(order);
  } catch (error) {
    console.error("[Server] Order failed:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal server error" });
  }
});

app.get("/orders/:id/status", async (req, res) => {
  const status = await orderProcessor.getOrderStatus(req.params.id);
  res.json({ status });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`[Server] Running on port ${PORT}`);
});
