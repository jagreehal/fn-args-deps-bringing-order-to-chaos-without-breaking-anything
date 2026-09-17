const { processOrder } = require("../domain/process-order.js");
const { checkInventory } = require("../domain/check-inventory.js");
const { chargePayment } = require("../domain/charge-payment.js");
const { sendConfirmation } = require("../domain/send-confirmation.js");
const { notifyWebhook } = require("../domain/notify-webhook.js");
const { createDB } = require("../infra/db.js");
const { createPaymentGateway } = require("../infra/stripe-payment.js");
const { createEmailClient } = require("../infra/sendgrid-email.js");
const { createWebhookClient } = require("../infra/webhook-client.js");
const pino = require("pino");

/**
 * No-op notifier used when the webhook feature flag is off
 * @type {(args: import("../domain/types.js").NotifyArgs) => Promise<void>}
 */
const noopNotify = async () => {};

function createOrderService(config) {
  const db = createDB(config.dbUrl);
  const payments = createPaymentGateway(config.stripeKey);
  const email = createEmailClient(config.smtpHost, config.smtpPort);
  const logger = pino({ level: "info" });

  // Feature flag: webhook notifications
  let notifyOrder = noopNotify;
  if (config.webhookEnabled) {
    const webhook = createWebhookClient(config.webhookUrl);
    notifyOrder = (args) =>
      notifyWebhook(args, { postWebhook: (payload) => webhook.post(payload), logger });
    logger.info({ webhookUrl: config.webhookUrl }, "webhook notifications enabled");
  }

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
    notifyOrder,
    discountRules: config.discountRules,
    taxRate: config.taxRate,
    logger,
  };

  return {
    processOrder: (args) => processOrder(args, deps),
  };
}

module.exports = { createOrderService };
