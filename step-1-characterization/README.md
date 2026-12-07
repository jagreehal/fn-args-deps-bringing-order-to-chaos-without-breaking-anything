# Step 1: Characterization Tests

Lock behaviour before you change anything.

The code is identical to step 0. This step adds characterization tests: tests that assert what happens now, not what should happen. The tests pin the ugly parts too, because in an old system some of that ugliness is what the business runs on, and an agent will "fix" it behind a green suite.

## Why these tests are ugly

Every dependency is a global singleton built at import time. There is no constructor injection, no factory, no seam. The only hook you have is patching modules, so the tests lean on `jest.mock()` for every service.

The tests are ugly because the code resists testing. Fix the code (step 2), and the tests get simpler.

## What the tests lock

- The pricing calculation: subtotal, loyalty discount, tax
- The call sequence: find customer, check inventory, charge, reserve, save, email, in that order
- The record that gets saved, field by field: it is a contract of its own, separate from the response
- The failure paths: payment failure, missing customer, insufficient inventory
- The side effects that fire, and the ones that do not, on each path

## How to write them in a hostile codebase

- **Pick one path.** Start with the happy path, then add one failure path at a time.
- **Control the inputs.** Use a realistic request (a customerId and a couple of items) so you lock the maths.
- **Mock at the boundary you have.** Here that boundary is `jest.mock()`, because the app builds singletons at import time.
- **Assert the sequence.** Check which calls happened and which did not. Order matters when there are side effects, and `toHaveBeenCalledWith` does not check it: compare `mock.invocationCallOrder`.
- **Pin what gets stored.** A mock that echoes its input makes the response look like the saved record. Assert the record passed to the save call, so a refactor that changes the stored shape fails.
- **Make it a tripwire.** A refactor that changes behaviour should fail loudly.

## Who writes them

A person, or a separate agent session, before anyone touches the implementation. If the same session writes the tests and then makes them pass, the suite encodes whatever that session invented. Pin first, then let the agent work.

## Passing means

- You have a snapshot of today's behaviour, weird parts included.
- You can refactor in step 2 and find out when you changed behaviour by accident.

## Running

```bash
pnpm install
pnpm test
pnpm typecheck
```
