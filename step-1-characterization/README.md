# Step 1: Characterization Tests

> Lock behavior before changing anything.

This step keeps the code from step-0 as plain JavaScript (CommonJS `require()` / `module.exports`) and adds **characterization tests**, tests that assert "what happens now," not "what should happen." TypeScript is used only for type-checking via `tsc --noEmit` with `checkJs` enabled; the source files themselves are `.js` with JSDoc annotations.

## Why these tests are ugly

The tests use `jest.mock()` to intercept every dependency because the code gives us no other choice. Every service is a **global singleton** instantiated at import time. There is no constructor injection, no factory function, no seam of any kind.

This is not a testing problem. It is a design problem. The tests are ugly because the code is untestable.

What to notice: because those singletons are imported and created at module load time, the only seam you have is patching modules (`jest.mock()`), not passing dependencies.

## What the tests lock down

- The pricing calculation (subtotal, loyalty discount, tax)
- The call sequence (find customer, check inventory, charge, reserve, save, email)
- The failure paths (payment failure, missing customer, insufficient inventory)
- Side effects that do and don't happen on each path

## How to write characterization tests in a hostile codebase

- **Pick one path**: start with the happy path, then add one failure path at a time.
- **Control inputs**: use a realistic request body (customerId + a couple items) so you lock down the math.
- **Mock at the boundary you have**: in step 1, that boundary is `jest.mock()` because the app builds singletons at import time.
- **Assert sequence, not vibes**: verify which calls happened and which did not. Order matters when there are side effects.
- **Make the test a tripwire**: if a refactor changes behavior, you want an obvious failure.

## What passing means

- You have a stable snapshot of today's behavior, including the weird parts.
- You can refactor in step 2 and know when you changed behavior by accident.

## What comes next

In step 2, we refactor the code to accept dependencies as function arguments. The characterization tests protect us while we make that change. If we accidentally alter behavior, these tests will catch it.

## Running

```bash
pnpm install
pnpm test
```
