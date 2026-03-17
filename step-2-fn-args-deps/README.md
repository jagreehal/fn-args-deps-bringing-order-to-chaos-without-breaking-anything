# Step 2: fn(args, deps = defaultDeps)

This is the key migration step in the strangler fig pattern. Business logic has been extracted from the god class (`OrderProcessor`) into standalone functions.

## What changed

Every extracted function now has the shape:

```js
async function doSomething(args, deps = defaultDeps) { ... }
```

- **`args`**: the business inputs (customerId, items, amounts, etc.)
- **`deps`**: the side-effecting dependencies (database calls, payment charges, emails)
- **`defaultDeps`**: wired to the existing singletons so callers don't break

`defaultDeps` is a deliberate *temporary compromise*: it gives you a seam for testing and gradual migration, but it still means domain code can silently depend on infrastructure via imports. Step 4 removes this.

## The rule of this step

- Domain logic should live in standalone functions that take `(args, deps)`.
- In step 2, the only reason domain code can still reach infrastructure is `defaultDeps`.
- The target state is step 4: no defaults, no infra imports from domain, wiring happens once.

## Extracted functions

| File | Extracts from |
|------|---------------|
| `src/check-inventory.js` | `InventoryService.check()` |
| `src/charge-payment.js` | Direct `paymentGateway.charge()` call |
| `src/send-confirmation.js` | Direct `emailService.send()` call |
| `src/process-order.js` | `OrderProcessor.processOrder()` |

## What stayed the same

- `src/config.js`, `src/db.js`, `src/payment-gateway.js`, `src/email-service.js`, `src/inventory-service.js`: identical to step-1. They still exist because `defaultDeps` imports them.
- `src/order-processor.js`: the class still exists but its `processOrder` method now delegates to the extracted standalone function.
- `src/index.js`: Express routes are unchanged. The API contract is identical.

## Why this matters for testing

Tests inject mock deps directly. No `jest.mock()`, no constructor ceremony, no module-level patching:

```js
const deps = {
  findCustomer: jest.fn().mockResolvedValue(mockCustomer),
  checkInventory: jest.fn().mockResolvedValue({ available: true }),
  // ...
};

const order = await processOrder({ customerId: "c1", items }, deps);
```

Each test controls exactly which dependencies it cares about. No shared mutable state. No mysterious test ordering bugs.

## Avoid

- Adding new `jest.mock()` in tests as your primary seam.
- Letting extracted domain functions import singletons directly.
- Growing `deps` into a grab bag. Keep it to what the function actually needs.

## Running tests

```bash
pnpm install
pnpm test
```
