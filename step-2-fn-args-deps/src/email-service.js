const { SMTP_HOST, SMTP_PORT } = require("./config.js");

// Yet another global singleton
class EmailService {
  /** @type {string} */
  #host;
  /** @type {number} */
  #port;

  constructor() {
    this.#host = SMTP_HOST;
    this.#port = SMTP_PORT;
    console.log(`[Email] Ready: ${this.#host}:${this.#port}`);
  }

  /**
   * @param {string} to
   * @param {string} subject
   * @param {string} body
   * @returns {Promise<void>}
   */
  async send(to, subject, body) {
    console.log(`[Email] Sending to ${to}: "${subject}"`);
    // In production this hits SMTP. Here we simulate.
  }
}

const emailService = new EmailService();

module.exports = { emailService };
