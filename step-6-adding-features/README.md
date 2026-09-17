# Step 6: Adding Features on a Clean Codebase

The payoff. Three features land on step 5's architecture, each as an additive module with its own test, and one refactor shows where `fn(args, deps)` should stop.

The webhook is pseudo-greenfield work: a new module built in isolation from the rest of the codebase. The usual cost of that pattern is a second copy of the shared concerns (logging, tracing, error handling) that drifts from the first. Here the module receives them through `deps`, so nothing is duplicated and nothing drifts.

## What changed

### New files

| File | Purpose |
| --- | --- |
| `src/domain/notify-webhook.js` | Posts order events to a webhook URL |
| `src/infra/webhook-client.js` | Thin HTTP adapter around `fetch` |
| `src/config.js` | One place that reads and parses `process.env` |
| `tests/notify-webhook.test.js` | Payload shape and error propagation |
| `tests/order-id-format.test.js` | `ord_<uuid>` format and uniqueness |
| `src/domain/calculate-totals.js` | The order's money maths as a pure function |
| `tests/calculate-totals.test.js` | One table row per pricing rule |

### 1. Prefixed order IDs

One line in `src/domain/process-order.js`:

```diff
  const order = {
-   id: crypto.randomUUID(),
+   id: `ord_${crypto.randomUUID()}`,
```

Step 5 already used `crypto.randomUUID()`. The prefix makes an order ID recognisable at a glance in logs, traces, and support tickets. `tests/order-id-format.test.js` locks the format.

### 2. Webhook notifications behind a flag

`src/domain/notify-webhook.js` has the same shape as every other domain function:

```js
const notifyWebhook = trace("notifyWebhook", async (args, deps) => {
  ctx.setAttribute("webhook.orderId", args.orderId);
  const payload = { text: `New order *${args.orderId}* ...`, orderId: args.orderId, /* ... */ };
  await deps.postWebhook(payload);
  deps.logger.info({ orderId: args.orderId }, "webhook notification sent");
});
```

The composition root decides whether it fires. That is the point of wiring deps in one place:

```js
// composition/create-order-service.js
let notifyOrder = async () => {};
if (config.webhookEnabled) {
  const webhook = createWebhookClient(config.webhookUrl);
  notifyOrder = (args) =>
    notifyWebhook(args, { postWebhook: (payload) => webhook.post(payload), logger });
}
```

With `WEBHOOK_ENABLED=false` (the default) `notifyOrder` is a no-op and no client is created. Domain code does not know the flag exists.

Enable it locally:

```bash
WEBHOOK_ENABLED=true \
WEBHOOK_URL="https://hooks.slack.com/services/EXAMPLE" \
pnpm start
```

### 3. Config

`src/config.js` replaces the `process.env` parsing that sat in `index.js`:

```js
const config = {
  DB_URL: envString("DB_URL", "postgres://localhost:5432/orders"),
  STRIPE_KEY: envString("STRIPE_KEY", "sk_test_fake"),
  TAX_RATE: envNumber("TAX_RATE", 0.08),
  PORT: envNumber("PORT", 3000),
  WEBHOOK_ENABLED: envBoolean("WEBHOOK_ENABLED", false),
  WEBHOOK_URL: envString("WEBHOOK_URL", "https://hooks.slack.com/services/EXAMPLE"),
  // ...
};
```

Three small helpers, no library. Defaults sit next to the parsing.

### 4. The pure core

`processOrder` used to do its own arithmetic between the inventory check and the charge. Nine lines of subtotal, discount, tax, and two roundings, tested only through the orchestrator: every case needed a `makeDeps()` with seven fakes to check a number.

`src/domain/calculate-totals.js` is that arithmetic as a function of its inputs. No deps, no async, no fakes:

```js
function calculateTotals({ items, tier, discountRules, taxRate }) {
  const subtotalInCents = items.reduce((sum, item) => sum + item.priceInCents * item.quantity, 0);
  const discountInCents = Math.round(subtotalInCents * (discountRules.get(tier) ?? 0));
  const afterDiscount = subtotalInCents - discountInCents;
  const taxInCents = Math.round(afterDiscount * taxRate);
  return { subtotalInCents, discountInCents, taxInCents, totalInCents: afterDiscount + taxInCents };
}
```

Its test is a table: one row per tier, the rounding edges, the one-cent order, the empty order. `process-order.test.js` lost its per-tier case and keeps one assertion that the total reaches the charge.

This is the limit of `fn(args, deps)`. It is a pattern for the shell, the code that talks to a database or a gateway. Rules do not need collaborators; they need inputs. Inject at the edge, keep the middle pure, and most of your tests stop needing fakes at all.

## What stayed the same

The existing domain functions, the infra layer, tracing, logging, event tracking, error handling, and every existing test. The boundary test from step 4 still passes: the webhook client lives in `infra/`, and the domain reaches it through `deps.postWebhook`.

## The lesson

In step 0, adding a webhook meant editing the god class, adding a constructor parameter, and hoping. Here:

- The domain function is one file with one test
- The infra adapter is a thin wrapper around `fetch`
- The flag is one `if` in the composition root
- Existing tests did not change, because they already inject their deps

## Running

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm start
```
