# Step 4: Composition Root

> Remove default dependencies. Wire everything once at the application boundary.

In step-2, every function had `deps = defaultDeps`, which kept singletons importable from domain code. This step removes those defaults entirely. Domain functions now _require_ their dependencies to be passed in. No fallback, no hidden coupling.

## What changed

### New directory structure

```
src/
├── composition/
│   └── create-order-service.js   ← wires infra → domain
├── domain/
│   ├── process-order.js          ← pure business logic, no imports from infra
│   ├── check-inventory.js
│   ├── charge-payment.js
│   └── send-confirmation.js
├── infra/
│   ├── db.js                     ← database client
│   ├── stripe-payment.js         ← payment gateway
│   └── sendgrid-email.js         ← email client
├── instrumentation.js            ← autotel tracing init
└── index.js
```

### The composition root

`create-order-service.js` is the single place where infrastructure meets domain logic. It instantiates the infra clients and wires them into the domain function's `deps` object:

```js
function createOrderService() {
  const deps = {
    findCustomer: (id) => db.findCustomer(id),
    checkInventory: (args) => checkInventory(args, { checkStock: ... }),
    chargePayment: (args) => chargePayment(args, { charge: ... }),
    // ...
  };

  return {
    processOrder: (args) => processOrder(args, deps),
  };
}

module.exports = { createOrderService };
```

### Boundary rules

- Domain code can call only what it receives via `deps`.
- Domain code should not import from `infra/`.
- The composition root can import both `domain/` and `infra/` and wire them together.
- Route handlers call the service from the composition root, not `infra/` directly.

### The `OrderProcessor` class is removed

The class existed in steps 2-3 as a backward-compatible wrapper. Now that `processOrder` is called through the composition root, there is no need for the class at all.

### Domain functions have no `defaultDeps`

In step-2: `async function processOrder(args, deps = defaultDeps)`
In step-4: `async function processOrder(args, deps)`, where deps is required.

This means domain code has zero imports from `infra/`. You can read any domain file and understand its behavior without knowing which database or payment provider is in use.

## Reintroducing `GET /orders/:id/status` safely

If you want the status endpoint back, keep the same boundary rules:

- Add a small domain function like `get-order-status.js` with the same shape as everything else: `fn(args, deps)`.
  - Its `deps` should include only what it needs (for example `getOrderStatusById(orderId)` or `getOrderById(orderId)`), not the whole database client.
- Wire it in `src/composition/create-order-service.js` by passing in infra functions from `infra/db.js`.
- The route handler calls the composition-root service method, never `infra/` directly.

That way the endpoint is additive, testable via injected deps, and doesn’t pull infrastructure back into the domain.

## What stayed the same

- Business logic and calculation math are identical to step-3
- `trace()` wrappers from step-3 are still in place
- Tests inject deps the same way as before (they never relied on defaults)
- The order-creation API (`POST /orders`) is unchanged. The status endpoint (`GET /orders/:id/status`) is not reimplemented in this step (intentionally out of scope so the step can focus on dependency wiring rather than endpoint parity)

## Running tests

```bash
pnpm install
pnpm test
```
