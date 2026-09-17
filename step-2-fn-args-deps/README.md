# Step 2: fn(args, deps = defaultDeps)

The migration step. Business logic moves out of the `OrderProcessor` god class into standalone functions, by branch by abstraction: a seam goes in, both implementations run behind it, and step 4 deletes the old one.

## What changed

Each extracted function has this shape:

```js
async function doSomething(args, deps = defaultDeps) { ... }
```

- `args`: the business inputs (customerId, items, amounts)
- `deps`: the side-effecting collaborators (database calls, payment charges, emails)
- `defaultDeps`: wired to the existing singletons so current callers keep working

`defaultDeps` is a deliberate, temporary compromise. It gives you a seam for testing and gradual migration, and it still lets domain code reach infrastructure through an import. Step 4 removes it.

## The seam, as a test

`tests/default-deps-seam.test.js` states the contract of this step in two assertions:

```js
// No deps: the old singleton answers, so existing callers keep working
await chargePayment({ customerId: "cust_1", amountInCents: 5000 });
expect(paymentGateway.charge).toHaveBeenCalledWith("cust_1", 5000);

// Deps: the singleton is never touched
await chargePayment(args, { charge: fake });
expect(paymentGateway.charge).not.toHaveBeenCalled();
```

Step 4 deletes the first half of that file along with `defaultDeps`. A later step where the first test still passes has an unfinished migration.

## Extracted functions

| File | Extracted from |
|------|----------------|
| `src/check-inventory.js` | `InventoryService.check()` |
| `src/charge-payment.js` | the direct `paymentGateway.charge()` call |
| `src/send-confirmation.js` | the direct `emailService.send()` call |
| `src/process-order.js` | `OrderProcessor.processOrder()` |

## What stayed the same

- `src/config.js`, `src/db.js`, `src/payment-gateway.js`, `src/email-service.js`, `src/inventory-service.js`: identical to step 1. `defaultDeps` still imports them.
- `src/order-processor.js`: the class remains, and `processOrder` now delegates to the extracted function.
- `src/index.js`: the Express routes and the API contract are unchanged.

## Testing

Tests pass fake deps straight in. No `jest.mock()`, no constructor ceremony, no module patching:

```js
const deps = {
  findCustomer: jest.fn().mockResolvedValue(mockCustomer),
  checkInventory: jest.fn().mockResolvedValue({ available: true }),
  // ...
};

const order = await processOrder({ customerId: "c1", items }, deps);
```

Each test controls the dependencies it cares about. No shared mutable state, no test-ordering bugs.

## Avoid

- Reaching for `jest.mock()` as the primary seam in new tests
- Letting an extracted function import a singleton directly
- Growing `deps` into a grab bag. Pass what the function uses.

## Running

```bash
pnpm install
pnpm test
pnpm typecheck
```
