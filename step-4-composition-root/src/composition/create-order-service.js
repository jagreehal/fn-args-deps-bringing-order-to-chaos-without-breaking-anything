const { db } = require("../infra/db.js");
const { paymentGateway } = require("../infra/stripe-payment.js");
const { emailService } = require("../infra/sendgrid-email.js");
const { processOrder } = require("../domain/process-order.js");
const { checkInventory } = require("../domain/check-inventory.js");
const { chargePayment } = require("../domain/charge-payment.js");
const { sendConfirmation } = require("../domain/send-confirmation.js");

function createOrderService() {
  const deps = {
    findCustomer: (id) => db.findCustomer(id),
    checkInventory: (args) =>
      checkInventory(args, { checkStock: (items) => db.checkStock(items) }),
    chargePayment: (args) =>
      chargePayment(args, {
        charge: (id, amount) => paymentGateway.charge(id, amount),
      }),
    reserveStock: (items) => db.reserveStock(items),
    saveOrder: (order) => db.saveOrder(order),
    sendConfirmation: (args) =>
      sendConfirmation(args, {
        sendEmail: (to, subject, body) => emailService.send(to, subject, body),
      }),
    discountRules: new Map([
      ["gold", 0.15],
      ["silver", 0.1],
      ["bronze", 0.05],
    ]),
    taxRate: parseFloat(process.env.TAX_RATE || "0.08"),
  };

  return {
    processOrder: (args) => processOrder(args, deps),
  };
}

module.exports = { createOrderService };
