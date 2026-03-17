const { trace } = require("autotel");

const processOrder = trace(
  (ctx) =>
    async (args, deps) => {
      const {
        findCustomer,
        checkInventory,
        chargePayment,
        reserveStock,
        saveOrder,
        sendConfirmation,
        discountRules,
        taxRate,
      } = deps;

      ctx.setAttribute("customer.id", args.customerId);
      ctx.setAttribute("items.count", args.items.length);

      // 1. Find customer
      const customer = await findCustomer(args.customerId);
      if (!customer) {
        throw new Error(`Customer ${args.customerId} not found`);
      }

      // 2. Check inventory
      const inventory = await checkInventory({ items: args.items });
      if (!inventory.available) {
        throw new Error(
          `Items unavailable: ${inventory.unavailableItems.join(", ")}`
        );
      }

      // 3. Calculate totals
      const subtotalInCents = args.items.reduce(
        (sum, item) => sum + item.priceInCents * item.quantity,
        0
      );

      const discountRate = discountRules.get(customer.tier) ?? 0;
      const discountInCents = Math.round(subtotalInCents * discountRate);
      const afterDiscount = subtotalInCents - discountInCents;
      const taxInCents = Math.round(afterDiscount * taxRate);
      const totalInCents = afterDiscount + taxInCents;

      ctx.setAttribute("order.subtotal", subtotalInCents);
      ctx.setAttribute("order.discount", discountInCents);
      ctx.setAttribute("order.tax", taxInCents);
      ctx.setAttribute("order.total", totalInCents);

      // 4. Charge payment
      const payment = await chargePayment({
        customerId: args.customerId,
        amountInCents: totalInCents,
      });
      if (!payment.success) {
        throw new Error("Payment failed");
      }

      // 5. Reserve stock
      await reserveStock(args.items);

      // 6. Save order
      const order = {
        id: crypto.randomUUID(),
        customerId: args.customerId,
        items: args.items,
        subtotalInCents,
        discountInCents,
        taxInCents,
        totalInCents,
        status: "confirmed",
        transactionId: payment.transactionId,
        createdAt: new Date(),
      };

      const saved = await saveOrder(order);

      // 7. Send confirmation
      await sendConfirmation({
        email: customer.email,
        orderId: saved.id,
        totalInCents: saved.totalInCents,
      });

      return saved;
    }
);

module.exports = { processOrder };
