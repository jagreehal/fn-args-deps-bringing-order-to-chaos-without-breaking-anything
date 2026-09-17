require("./instrumentation.js");
const express = require("express");
const { createOrderService } = require("./composition/create-order-service.js");

const app = express();
app.use(express.json());

const orderService = createOrderService();

app.post("/orders", async (req, res) => {
  try {
    const { customerId, items } = req.body;
    const order = await orderService.processOrder({ customerId, items });
    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal server error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Running on port ${PORT}`));
