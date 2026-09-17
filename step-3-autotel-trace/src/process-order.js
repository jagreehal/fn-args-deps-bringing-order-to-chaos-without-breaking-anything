const { trace, ctx } = require("autotel");
const { db: _db } = require("./db.js");
const { checkInventory: _checkInventory } = require("./check-inventory.js");
const { chargePayment: _chargePayment } = require("./charge-payment.js");
const { sendConfirmation: _sendConfirmation } = require("./send-confirmation.js");
const { inventoryService: _inventoryService } = require("./inventory-service.js");

const defaultDeps = {
  findCustomer: (customerId) => _db.findCustomer(customerId),
  checkInventory: (items) => _checkInventory({ items }),
  chargePayment: (customerId, amount) => _chargePayment({ customerId, amountInCents: amount }),
  reserveStock: (items) => _inventoryService.reserve(items),
  saveOrder: (order) => _db.saveOrder(order),
  sendConfirmation: (email, orderId, totalInCents) =>
    _sendConfirmation({ email, orderId, totalInCents }),
  discountRules: new Map([
    ["gold", 0.15],
    ["silver", 0.1],
    ["bronze", 0.05],
  ]),
  taxRate: parseFloat(process.env.TAX_RATE || "0.08"),
};

const processOrder = trace(
  "processOrder",
  /**
   * @param {{ customerId: string, items: Array<{productId: string, name: string, quantity: number, priceInCents: number}> }} args
   * @param {typeof defaultDeps} [deps]
   */
  async (args, deps = defaultDeps) => {
    const { customerId, items } = args;
    ctx.setAttribute("order.customerId", customerId);
    ctx.setAttribute("order.itemCount", items.length);
    console.log(`[processOrder] Processing order for ${customerId}`);
    const startTime = Date.now();

    // Step 1: Look up customer
    const customer = await deps.findCustomer(customerId);
    if (!customer) {
      console.log(`[processOrder] Customer ${customerId} not found`);
      throw new Error(`Customer not found: ${customerId}`);
    }
    console.log(`[processOrder] Found customer: ${customer.name}`);

    // Step 2: Check inventory
    const stockResult = await deps.checkInventory(items);
    if (!stockResult.available) {
      console.log(`[processOrder] Inventory shortage`);
      throw new Error("Insufficient inventory");
    }

    // Step 3: Calculate total with discount and tax
    const subtotal = items.reduce(
      (sum, item) => sum + item.priceInCents * item.quantity,
      0
    );
    const discount = deps.discountRules.get(customer.loyaltyTier) || 0;
    const discountedTotal = Math.round(subtotal * (1 - discount));
    const totalWithTax = Math.round(discountedTotal * (1 + deps.taxRate));

    console.log(
      `[processOrder] Subtotal: ${subtotal}, discount: ${discount}, total: ${totalWithTax}`
    );

    // Step 4: Charge payment
    const paymentResult = await deps.chargePayment(customerId, totalWithTax);
    if (!paymentResult.success) {
      console.log(`[processOrder] Payment failed: ${paymentResult.error}`);
      throw new Error(`Payment failed: ${paymentResult.error}`);
    }

    // Step 5: Reserve inventory
    await deps.reserveStock(items);

    // Step 6: Save order
    const order = {
      id: `ord_${Date.now()}`,
      customerId,
      items,
      totalInCents: totalWithTax,
      status: "confirmed",
      createdAt: new Date(),
    };
    const savedOrder = await deps.saveOrder(order);

    // Step 7: Send confirmation email
    await deps.sendConfirmation(customer.email, savedOrder.id, totalWithTax);

    ctx.setAttribute("order.totalInCents", totalWithTax);
    ctx.setAttribute("order.id", savedOrder.id);
    ctx.setAttribute("customer.loyaltyTier", customer.loyaltyTier);

    const duration = Date.now() - startTime;
    console.log(
      `[processOrder] Order ${savedOrder.id} completed in ${duration}ms`
    );

    return savedOrder;
  }
);

module.exports = { processOrder };
