# Step 0: The Blackfield

This is what you inherited. The original author left two years ago. Three people have added features since. Nobody knows what depends on what.

The code is bad on purpose. Leave it alone until you understand and lock its current behaviour.

## What you are looking at

- `OrderProcessor`, a god class with four dependencies wired in the constructor
- Global singletons (`db`, `paymentGateway`, `emailService`, `inventoryService`) created at import time
- `console.log` everywhere, and nothing else
- Business rules hardcoded in the constructor (discount tiers, tax rate)
- `process.env` read in random places
- No tests

## The problems

1. You cannot test `processOrder` without mocking every singleton: `jest.mock('./db')`, `jest.mock('./payment-gateway')`, and so on.
2. Every method sees every dependency. `getOrderStatus` needs `db`; the constructor wires four things.
3. A user reports "my order failed" and you grep timestamps and hope.
4. The business rules are invisible. Someone added the discount tiers in a hotfix; the tax rate comes from env inline.

## Known flows today

- **Create order, happy path**: `POST /orders` returns `201` with an order. Side effects: db calls, a payment charge, an inventory reserve, a confirmation email.
- **Create order, payment failure**: a huge total makes the gateway fail and the server returns `500`.
- **Order status**: `GET /orders/:id/status` returns `{ "status": "confirmed" }` (simulated).

## Try it

```bash
pnpm start
```

Create an order:

```bash
curl -sS -X POST "http://localhost:3000/orders" \
  -H "content-type: application/json" \
  -d '{"customerId":"cust_1","items":[{"sku":"sku_1","priceInCents":5000,"quantity":2}]}'
```

Trigger a payment failure (the amount exceeds a hardcoded limit):

```bash
curl -sS -X POST "http://localhost:3000/orders" \
  -H "content-type: application/json" \
  -d '{"customerId":"cust_1","items":[{"sku":"sku_big","priceInCents":2000000,"quantity":1}]}'
```

Fetch status:

```bash
curl -sS "http://localhost:3000/orders/ord_example/status"
```

## Done when

- `pnpm start` runs and both endpoints answer.
- You can reproduce one success and one failure on `POST /orders`.
- You can point at the seams you will need: singletons, hidden business rules, scattered env reads.

## Do not do yet

- Refactor for cleanliness
- Add dependency injection
- Migrate to TypeScript
- "Fix" the mysterious sleep or retry logic

## Running

```bash
pnpm install
pnpm typecheck   # tsc --noEmit with checkJs
pnpm test        # "No tests. Welcome to blackfield (JS)."
pnpm start
```
