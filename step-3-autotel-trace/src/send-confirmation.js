const { trace, ctx } = require("autotel");
const { emailService: _emailService } = require("./email-service.js");

/** @type {{ sendEmail: (to: string, subject: string, body: string) => Promise<void> }} */
const defaultDeps = {
  sendEmail: (to, subject, body) => _emailService.send(to, subject, body),
};

const sendConfirmation = trace(
  "sendConfirmation",
  /**
   * @param {{ email: string, orderId: string, totalInCents: number }} args
   * @param {typeof defaultDeps} [deps]
   */
  async (args, deps = defaultDeps) => {
    ctx.setAttribute("confirmation.orderId", args.orderId);
    await deps.sendEmail(
      args.email,
      "Order Confirmed",
      `Your order ${args.orderId} for $${(args.totalInCents / 100).toFixed(2)} has been confirmed.`
    );
  }
);

module.exports = { sendConfirmation };
