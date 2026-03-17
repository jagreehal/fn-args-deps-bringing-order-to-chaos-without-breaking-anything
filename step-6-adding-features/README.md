# Step 6: Building Features on a Clean Codebase

> This is the payoff. After five steps of refactoring, adding features is straightforward.

Builds on step-5's observable codebase to add three features. The architecture is already clean, so each one lands with minimal effort and low risk.

## What changed

### New files

| File | Purpose |
| --- | --- |
| `src/domain/notify-webhook.js` | Posts order events to a webhook URL |
| `src/infra/webhook-client.js` | Thin HTTP adapter for webhook POSTs |
| `src/config.js` | Centralized config (plain CommonJS, no ESM required) |
| `tests/notify-webhook.test.js` | Tests webhook payload and error propagation |
| `tests/order-id-format.test.js` | Tests `ord_<uuid>` format and uniqueness |

### 1. UUID order IDs

One line in `src/domain/process-order.js`:

```diff
  const order = {
-   id: crypto.randomUUID(),
+   id: `ord_${crypto.randomUUID()}`,
```

Step 5 already generated IDs via `crypto.randomUUID()`. This step tightens the format to make IDs recognizable at a glance (`ord_...`) and easier to search/filter across logs, traces, and support tickets.

### 2. Webhook notifications with a feature flag

A new domain function (`src/domain/notify-webhook.js`) follows the same `fn(args, deps)` pattern as everything else:

```js
const notifyWebhook = trace(
  (ctx) =>
    async (args, deps) => {
      const payload = {
        text: `New order *${args.orderId}* -- $${...}`,
        orderId: args.orderId,
        // ...
      };
      await deps.postWebhook(payload);
    }
);

module.exports = { notifyWebhook };
```

The composition root controls whether it fires via a feature flag. This is the whole point of wiring deps in one place:

```js
// composition/create-order-service.js
const noopNotify = async () => {};

let notifyOrder = noopNotify;
if (config.webhookEnabled) {
  const webhook = createWebhookClient(config.webhookUrl);
  notifyOrder = (args) =>
    notifyWebhook(args, { postWebhook: (payload) => webhook.post(payload), logger });
}
```

When `WEBHOOK_ENABLED=false` (the default), `notifyOrder` is a no-op, zero overhead, no webhook client created. Set `WEBHOOK_ENABLED=true` and `WEBHOOK_URL=https://hooks.slack.com/...` to enable it. No domain code changes needed.

Enable it locally:

```bash
WEBHOOK_ENABLED=true \
WEBHOOK_URL="https://hooks.slack.com/services/EXAMPLE" \
pnpm start
```

### 3. Config (CommonJS)

New `src/config.js` replaces the scattered `process.env` parsing that was in `index.js`:

```js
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
```

No ad-hoc `parseInt` or `parseFloat`, no `|| "fallback"` patterns. Defaults live next to the parsing logic.

## What stayed the same

The existing domain functions (`process-order.js`, `check-inventory.js`, `charge-payment.js`, `send-confirmation.js`), infrastructure layer, observability (tracing, logging, event tracking), error handling, and all existing tests are untouched. Every new feature is additive.

## The lesson

In step-0, adding a webhook would have meant editing the god class, adding more constructor parameters, and hoping nothing breaks. Here:

- The domain function is a standalone file with its own test
- The infrastructure adapter is a thin wrapper around `fetch`
- The feature flag lives in the composition root, one `if` block
- Existing tests don't need to change (they already mock their deps)

That's the difference clean architecture makes.

## Running tests

```bash
pnpm install
pnpm test
```
