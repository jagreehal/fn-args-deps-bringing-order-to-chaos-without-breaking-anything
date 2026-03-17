const { processOrder } = require("../domain/process-order.js");
const { checkInventory } = require("../domain/check-inventory.js");
const { chargePayment } = require("../domain/charge-payment.js");
const { sendConfirmation } = require("../domain/send-confirmation.js");
const { createDB } = require("../infra/db.js");
const { createPaymentGateway } = require("../infra/stripe-payment.js");
const { createEmailClient } = require("../infra/sendgrid-email.js");
const pino = require("pino");

function createOrderService(config) {
  const db = createDB(config.dbUrl);
  const payments = createPaymentGateway(config.stripeKey);
  const email = createEmailClient(config.smtpHost, config.smtpPort);
  const logger = pino({ level: "info" });

  const deps = {
    findCustomer: (customerId) => db.findCustomer(customerId),
    checkInventory: (args) =>
      checkInventory(args, {
        checkStock: (items) => db.checkStock(items),
      }),
    chargePayment: (args) =>
      chargePayment(args, {
        charge: (customerId, amount) => payments.charge(customerId, amount),
      }),
    reserveStock: (items) => db.reserveStock(items),
    saveOrder: (order) => db.saveOrder(order),
    sendConfirmation: (args) =>
      sendConfirmation(args, {
        sendEmail: (to, subject, body) => email.send(to, subject, body),
      }),
    discountRules: config.discountRules,
    taxRate: config.taxRate,
    logger,
  };

  return {
    processOrder: (args) =>
      processOrder(args, deps),
  };
}

module.exports = { createOrderService };
