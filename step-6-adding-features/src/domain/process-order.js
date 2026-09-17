const { trace, ctx, track, createStructuredError } = require("autotel");
const { calculateTotals } = require("./calculate-totals.js");

const processOrder = trace(
  "processOrder",
  /**
   * @param {import("./types.js").ProcessOrderArgs} args
   * @param {import("./types.js").ProcessOrderDeps} deps
   */
  async (args, deps) => {
    const {
      findCustomer,
      checkInventory,
      chargePayment,
      reserveStock,
      saveOrder,
      sendConfirmation,
      notifyOrder,
      discountRules,
      taxRate,
      logger,
    } = deps;

    const log = logger.child({ operation: "processOrder", customerId: args.customerId });

    ctx.setAttribute("order.customerId", args.customerId);
    ctx.setAttribute("order.itemCount", args.items.length);

    // Step 1: Find customer
    const customer = await findCustomer(args.customerId);
    if (!customer) {
      throw createStructuredError({
        message: "Customer not found",
        status: 404,
        code: "CUSTOMER_NOT_FOUND",
        why: `No customer with ID "${args.customerId}"`,
        fix: "Check the customer ID and try again",
      });
    }

    ctx.setAttribute("customer.tier", customer.tier);
    log.info({ customerName: customer.name, tier: customer.tier }, "customer found");

    // Step 2: Check inventory
    const stockResult = await checkInventory({ items: args.items });
    if (!stockResult.available) {
      throw createStructuredError({
        message: "Insufficient inventory",
        status: 409,
        code: "INVENTORY_SHORTAGE",
        why: `Items out of stock: ${stockResult.unavailableItems.join(", ")}`,
        fix: "Reduce quantities or remove out-of-stock items",
      });
    }

    // Step 3: Calculate totals. Pure; see calculate-totals.js and its table test.
    const { subtotalInCents, discountInCents, taxInCents, totalInCents } = calculateTotals({
      items: args.items,
      tier: customer.tier,
      discountRules,
      taxRate,
    });

    ctx.setAttribute("order.subtotalInCents", subtotalInCents);
    ctx.setAttribute("order.discountInCents", discountInCents);
    ctx.setAttribute("order.taxInCents", taxInCents);
    ctx.setAttribute("order.totalInCents", totalInCents);
    log.info({ subtotalInCents, discountInCents, taxInCents, totalInCents }, "totals calculated");

    // Step 4: Charge payment
    const paymentResult = await chargePayment({
      customerId: args.customerId,
      amountInCents: totalInCents,
    });
    if (!paymentResult.success) {
      throw createStructuredError({
        message: "Payment failed",
        status: 402,
        code: "PAYMENT_FAILED",
        why: "Payment processor declined",
        fix: "Try a different payment method",
      });
    }

    ctx.setAttribute("payment.transactionId", paymentResult.transactionId);
    log.info({ transactionId: paymentResult.transactionId }, "payment charged");

    // Step 5: Reserve inventory
    await reserveStock(args.items);

    // Step 6: Save order
    const order = {
      id: `ord_${crypto.randomUUID()}`,
      customerId: args.customerId,
      items: args.items,
      subtotalInCents,
      discountInCents,
      taxInCents,
      totalInCents,
      status: "confirmed",
      transactionId: paymentResult.transactionId,
      createdAt: new Date(),
    };
    const savedOrder = await saveOrder(order);

    ctx.setAttribute("order.id", savedOrder.id);
    ctx.setAttribute("order.status", savedOrder.status);
    log.info({ orderId: savedOrder.id, status: savedOrder.status }, "order saved");

    // Step 7: Send confirmation
    await sendConfirmation({
      email: customer.email,
      orderId: savedOrder.id,
      totalInCents,
    });

    // Step 8: Webhook notification (no-op when feature flag is off)
    await notifyOrder({
      orderId: savedOrder.id,
      customerId: args.customerId,
      customerName: customer.name,
      tier: customer.tier,
      totalInCents,
      itemCount: args.items.length,
    });

    // Track business event
    track("order.completed", {
      orderId: savedOrder.id,
      customerId: args.customerId,
      totalInCents,
      itemCount: args.items.length,
      tier: customer.tier,
      discountInCents,
    });

    log.info({ orderId: savedOrder.id, totalInCents }, "order completed");

    return savedOrder;
  }
);

module.exports = { processOrder };
