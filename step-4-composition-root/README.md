# Step 4: Composition Root

Delete the default dependencies. Wire everything once, at the application boundary.

In step 2 each function carried `deps = defaultDeps`, which let domain code import singletons. This step removes the defaults. Domain functions require their deps. No fallback, no hidden coupling.

## What changed

### Directory structure

```
src/
├── composition/
│   └── create-order-service.js   ← wires infra into domain
├── domain/
│   ├── process-order.js          ← business logic, no infra imports
│   ├── types.js                  ← JSDoc typedefs for args and deps
│   ├── check-inventory.js
│   ├── charge-payment.js
│   └── send-confirmation.js
├── infra/
│   ├── db.js
│   ├── stripe-payment.js
│   └── sendgrid-email.js
├── instrumentation.js
└── index.js
```

### The composition root

`create-order-service.js` is the one place where infrastructure meets domain logic:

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
```

### The boundary, as a test

The rule "domain never imports infra" used to live in this README. A README cannot fail a build. `tests/boundary.test.js` reads each file in `src/domain/` and fails on any `require()` of `infra/` or `composition/`:

```js
const forbidden = /require\(["'][^"']*\/(infra|composition)\//;

it.each(domainFiles)("%s only reaches infrastructure through deps", (file) => {
  const offending = src.split("\n").filter((line) => forbidden.test(line));
  expect(offending).toEqual([]);
});
```

Add `const { db } = require("../infra/db.js")` to a domain file and the suite goes red with the offending line in the output. A review comment that repeats belongs here.

### Rules the test enforces

- Domain code calls only what arrives in `deps`.
- Domain code does not import from `infra/` or `composition/`.
- The composition root imports both and wires them.
- Route handlers call the service from the composition root, never `infra/`.

### `OrderProcessor` is gone

The class survived steps 2 and 3 as a compatibility wrapper. `processOrder` now runs through the composition root, so the class has no callers and no reason to exist.

### `defaultDeps` is gone

Step 2: `async function processOrder(args, deps = defaultDeps)`
Step 4: `async function processOrder(args, deps)`

You can read any domain file and understand its behaviour without knowing which database or payment provider sits behind it. The migration that step 2 started is complete: the new path works and the old path is deleted.

## Adding `GET /orders/:id/status` back

The status endpoint is out of scope here so the step stays about wiring. To add it, keep the same rules:

- Add `domain/get-order-status.js` with the shape `fn(args, deps)`. Its `deps` carries what it uses (`getOrderById`), not the whole db client.
- Wire it in `create-order-service.js` from `infra/db.js`.
- The route calls the service method. The boundary test keeps you honest.

## What stayed the same

- Business logic and the maths are identical to step 3
- The `trace()` wrappers are still in place
- Tests inject deps the same way (they never used the defaults)
- `POST /orders` is unchanged

## Running

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm start
```
