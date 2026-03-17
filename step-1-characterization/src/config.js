// Config scattered across the codebase. Some values read here,
// others read inline wherever someone felt like it.

const DB_URL = process.env.DB_URL || "postgres://localhost:5432/orders";
const STRIPE_KEY = process.env.STRIPE_KEY || "sk_test_fake";
const SMTP_HOST = process.env.SMTP_HOST || "localhost";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587", 10);

module.exports = {
  DB_URL,
  STRIPE_KEY,
  SMTP_HOST,
  SMTP_PORT,
};
