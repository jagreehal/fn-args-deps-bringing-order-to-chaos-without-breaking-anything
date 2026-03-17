const { emailService: _emailService } = require("./email-service.js");

/**
 * @param {Object} args
 * @param {string} args.email
 * @param {string} args.orderId
 * @param {number} args.totalInCents
 * @param {Object} [deps]
 * @param {(to: string, subject: string, body: string) => Promise<void>} deps.sendEmail
 * @returns {Promise<void>}
 */
async function sendConfirmation(args, deps = defaultDeps) {
  await deps.sendEmail(
    args.email,
    "Order Confirmed",
    `Your order ${args.orderId} for $${(args.totalInCents / 100).toFixed(2)} has been confirmed.`
  );
}

const defaultDeps = {
  sendEmail: (to, subject, body) => _emailService.send(to, subject, body),
};

module.exports = { sendConfirmation };
