class EmailService {
  async send(to, subject, body) {
    // Simulated SendGrid email delivery
    console.log(`Email sent to ${to}: ${subject}`);
  }
}

const emailService = new EmailService();

module.exports = { emailService };
