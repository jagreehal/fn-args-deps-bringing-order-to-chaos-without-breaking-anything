function envString(key, fallback) {
  const v = process.env[key];
  return v == null || v === "" ? fallback : v;
}

function envNumber(key, fallback) {
  const raw = process.env[key];
  if (raw == null || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function envBoolean(key, fallback) {
  const raw = process.env[key];
  if (raw == null || raw === "") return fallback;
  const v = raw.toLowerCase();
  if (v === "true" || v === "1" || v === "yes") return true;
  if (v === "false" || v === "0" || v === "no") return false;
  return fallback;
}

const config = {
  DB_URL: envString("DB_URL", "postgres://localhost:5432/orders"),
  STRIPE_KEY: envString("STRIPE_KEY", "sk_test_fake"),
  SMTP_HOST: envString("SMTP_HOST", "localhost"),
  SMTP_PORT: envNumber("SMTP_PORT", 587),
  TAX_RATE: envNumber("TAX_RATE", 0.08),
  PORT: envNumber("PORT", 3000),
  NODE_ENV: envString("NODE_ENV", "development"),
  WEBHOOK_ENABLED: envBoolean("WEBHOOK_ENABLED", false),
  WEBHOOK_URL: envString("WEBHOOK_URL", "https://hooks.slack.com/services/EXAMPLE"),
};

module.exports = { config };
