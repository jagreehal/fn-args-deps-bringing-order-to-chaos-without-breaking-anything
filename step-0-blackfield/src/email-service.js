const { SMTP_HOST, SMTP_PORT } = require("./config.js");

// Yet another global singleton
class EmailService {
  constructor() {
    this.host = SMTP_HOST;
    this.port = SMTP_PORT;
    console.log(`[Email] Ready: ${this.host}:${this.port}`);
  }

  async send(to, subject, body) {
    console.log(`[Email] Sending to ${to}: "${subject}"`);
    // In production this hits SMTP. Here we simulate.
  }
}

const emailService = new EmailService();

module.exports = {
  EmailService,
  emailService,
};
