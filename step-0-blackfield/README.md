# Step 0: The Blackfield

This is what we inherited. The original author left two years ago. Three people have added features since. Nobody is confident about what depends on what.

This step is intentionally "bad" code. Preserve it as-is long enough to understand and lock down its current behavior before refactoring.

## What you're looking at

- `OrderProcessor` god class with 4 dependencies wired in the constructor
- Global singletons (`db`, `paymentGateway`, `emailService`, `inventoryService`) imported at module level
- `console.log` scattered everywhere, the only observability
- Business rules hardcoded in the constructor (discount tiers, tax rate)
- Config read from `process.env` in random places
- No tests

## The problems

1. **You can't test `processOrder` without mocking every singleton** (`jest.mock('./db')`, `jest.mock('./payment-gateway')`, etc.)
2. **Every method has access to every dependency** (`getOrderStatus` only needs `db`, but the constructor wires 4 things)
3. **The observability is `console.log`** (when a user reports "my order failed," you grep timestamps and hope)
4. **Business rules are invisible** (discount tiers were added in a hotfix, tax reads from env inline)

## Known flows (today)

- **Create order (happy path)**: `POST /orders` returns `201` with an order object. Side effects include db calls, a payment charge, an inventory reserve, and a confirmation email.
- **Create order (payment failure)**: if the total is huge, the payment gateway returns a failure and the server returns `500`.
- **Order status**: `GET /orders/:id/status` returns `{ "status": "confirmed" }` (simulated).

## Try it

Start the server:

```bash
pnpm start
```

Create an order:

```bash
curl -sS -X POST "http://localhost:3000/orders" \
  -H "content-type: application/json" \
  -d '{"customerId":"cust_1","items":[{"sku":"sku_1","priceInCents":5000,"quantity":2}]}'
```

Trigger a payment failure (amount exceeds the hardcoded limit):

```bash
curl -sS -X POST "http://localhost:3000/orders" \
  -H "content-type: application/json" \
  -d '{"customerId":"cust_1","items":[{"sku":"sku_big","priceInCents":2000000,"quantity":1}]}'
```

Fetch status:

```bash
curl -sS "http://localhost:3000/orders/ord_example/status"
```

## Success criteria

- You can run `pnpm start` and hit both endpoints.
- You can reproduce one success and one failure on `POST /orders`.
- You can point to the seams we need for safety: singletons, hidden business rules, and scattered env reads.

## Don’t do yet

- Don’t refactor for cleanliness.
- Don’t add dependency injection.
- Don’t add TypeScript migrations.
- Don’t "fix" the mysterious sleep or retry logic.

## Running

```bash
pnpm install
pnpm test   # "No tests. Welcome to blackfield (JS)."
pnpm start  # run the Express server
```
