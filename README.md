# fn(args, deps): Bringing Order to Chaos Without Breaking Anything

You inherit a legacy JavaScript codebase. No tests, god classes, global singletons, `console.log` as the only observability. Each change is a gamble.

This repo walks that codebase, step by step, into a testable and observable system. No rewrite, no TypeScript migration, and the API contract holds at every step.

![John Bercow Shouting Order In House of Commons](./john-bercow-order.gif)

Each step is a working application. Run any one on its own, diff it against its neighbours, and see the exact change and the reason for it.

## The problem

Codebases fall into three kinds.

**Greenfield** is what the demos show. You define intent, write a failing test, and build toward green. Coding tools are tuned for this world.

**Brownfield** is where most teams work. The codebase exists and keeps evolving. Coverage is uneven. Documentation chases the code.

**Blackfield** is worse. The system runs under load, sits on a deprecation path everyone agrees on, and nobody has time to execute. The original authors left. The tests, if any, describe the system as it was. The docs lie. The job is to keep it running while making it possible to change.

Spec-driven development assumes you know what the system should do. In greenfield that holds. In brownfield it half holds. In blackfield it fails: the business rules live in conditionals that outlived the people who wrote them, and the spec was either never written or made irrelevant by a decade of undocumented decisions.

An agent sees the code and misses the contract. It sees the tests and cannot tell whether they still describe reality. It ships output that breaks constraints nobody wrote down.

This repo shows one sequence that works: lock behaviour with characterization tests, extract testable seams, add observability, then build features.

## Why plain JavaScript

Most legacy refactoring guides start with "migrate to TypeScript". Many teams cannot afford that. Every pattern here (dependency injection, composition roots, distributed tracing, structured logging, feature flags) works in plain JS. `tsc` with `checkJs` type-checks every step. From step 4 the domain's argument and dependency shapes live as JSDoc typedefs in `src/domain/types.js`, so a wrong `deps` object fails the typecheck, not the request.

## The approach

Two ideas do the work.

**`fn(args, deps)`.** Extract business logic into standalone functions that receive their dependencies as arguments. No classes, no singletons, no module-mocking. Tests pass fakes in directly.

**[autotel](https://github.com/jagreehal/autotel).** Wrap those functions with `trace()` and each call records a span. The wrapper keeps the function signature, so tests do not change.

Two ideas keep it safe.

**Production telemetry as the surviving spec.** In blackfield you cannot trust tickets, docs, or old tests. Runtime behaviour survived: real users kept triggering real workflows. Traces and structured logs (step 5) make that behaviour queryable, so you change code against evidence instead of a spec you invented.

**Defaults as branch by abstraction.** Extracted functions start as `fn(args, deps = defaultDeps)` so existing callers keep working. New tests and new call sites inject fakes. Once the callers migrate, you delete the defaults and wire everything once at the boundary (step 4). That is branch by abstraction: a seam inside the app, both paths alive behind it, then the old one deleted. A strangler fig does the same job at the edge, with a routing layer shifting traffic. This repo never needs one, because it is allowed to edit the legacy code. When you are not, see [When you may not touch the legacy code](#when-you-may-not-touch-the-legacy-code). Step 4 finishes the migration by deleting the old path, which is the step half-finished migrations skip.

**Where `fn(args, deps)` stops.** It is a pattern for the shell: code that talks to a database, a gateway, a mailer. Rules need inputs, not collaborators. Step 6 pulls the order arithmetic out of `processOrder` into a pure `calculateTotals()` with a table test and no fakes. Inject at the edge; keep the middle pure. Most of a codebase's tests should need no `deps` object at all.

None of these techniques is new. Characterization tests, branch by abstraction, contract tests, composition roots: the legacy-code community worked them out long before agents. The sequence is the contribution. It makes a legacy system legible to people and to agents by capturing runtime behaviour as structured, queryable context.

## The steps

| Step | You learn |
| --- | --- |
| [step-0](./step-0-blackfield) | Name the blackfield pain points and set a baseline you cannot yet change safely |
| [step-1](./step-1-characterization) | Lock current behaviour with characterization tests, even when the code resists testing |
| [step-2](./step-2-fn-args-deps) | Cut a refactoring seam with `fn(args, deps)` and injected dependencies |
| [step-3](./step-3-autotel-trace) | Add distributed tracing as a wrapper around domain functions, with a test that proves spans exist |
| [step-4](./step-4-composition-root) | Move wiring to a composition root and enforce the domain/infra boundary with a test |
| [step-5](./step-5-observable-codebase) | Make the system operable: structured logs, structured errors, traces, business events |
| [step-6](./step-6-adding-features) | Add real features (IDs, webhook behind a flag, config) on the clean architecture |

Steps 0 to 5 are the refactor. Step 6 is the payoff.

This repo makes one flow changeable. [Using AI Agents in Legacy Apps](https://github.com/jagreehal/using-ai-agents-in-legacy-apps) picks up where step 6 ends: the same service with green, yellow and red zones around it, and the harness (zone map, blast-radius check, migration ratchet, observability gate, telemetry as the spec) that lets agents work on it safely.

For a legacy system the sequence runs: observe production, extract behavioural contracts, encode them as tests, treat the tests as the spec, then bring the agent in.

## Rules that live in tests, not prose

A rule written in a README cannot fail a build. Each rule this repo cares about has a test that fails when someone breaks it:

| Rule | Proof |
| --- | --- |
| Refactoring preserves today's behaviour: the answer, the call order, and the record that gets saved | `step-1/tests/order-processor.characterization.test.js` |
| No deps passed means the old singleton answers; deps passed means it is never touched | `step-2/tests/default-deps-seam.test.js` |
| `trace()` records a span per call, nested under the caller, carrying business attributes | `step-3/tests/tracing.test.js` |
| Domain code never imports `infra/` or `composition/` | `step-4..6/tests/boundary.test.js` |
| Errors carry `status`, `code`, `why`, `fix` | `step-5..6/tests/process-order.test.js` |
| The pricing rules hold for every tier and rounding edge, with no fakes | `step-6/tests/calculate-totals.test.js` |

A review comment that repeats belongs in a test like these.

## What you can verify after each step

- **Step 0**: run the server and trigger one happy path and one failure path.
- **Step 1**: tests pass and show which side effects fire on each path.
- **Step 2**: tests pass deps directly. No `jest.mock()` to swap singletons.
- **Step 3**: `AUTOTEL_DEBUG=true pnpm start` prints spans for domain calls, and a test asserts them.
- **Step 4**: domain code has no imports from `infra/`, and a test enforces it.
- **Step 5**: request-scoped logs and structured errors you can query and alert on.
- **Step 6**: new features land as additive modules with focused tests.

## The honest sequence

| Step | Change | Public API changes | Result |
| ---- | ------ | ------------------ | ------ |
| 0 | Nothing. This is the mess | none | Starting point |
| 1 | Add characterization tests | none | Behavioural tripwires |
| 2 | Extract to `fn(args, deps = defaultDeps)` | none | Testable seams |
| 3 | Wrap with `trace()` | none | Visibility without rewrites |
| 4 | Delete defaults, wire at the boundary | at the boundary | Explicit deps, enforced layering |
| 5 | Structured logs, errors, events | error shape changes | Queryable system |
| 6 | Add features | none | Fast feature work |

## When you may not touch the legacy code

Everything above edits the legacy code: the seam in step 2 goes inside it. Sometimes that is the
risk you can't take. Other services depend on its quirks, its hooks run on every save, and any
fix, however small, can break a caller nobody knows about. Then keep the legacy code running
exactly as it is and move the seam to the edge:

1. **Proxy.** Put the new service in front of the legacy one, forwarding everything untouched.
   It changes nothing a client sees, and every later step needs it.
2. **Shadow.** Legacy still answers. The new code (written as `fn(args, deps)`, as here) answers
   the same request as a dry run, on a store that writes nothing, and the two answers are
   compared. Count matches and mismatches, by route, with field names and never values.
3. **Serve.** The new code answers a route only once the mismatch count has stayed at zero.
   Routes it doesn't port are still forwarded.

Production traffic then does step 1's job, on every path real users take.

Three things that approach teaches, which apply here too:

- **Compare what gets stored, not only what gets answered.** Two answers can match while the
  stored records differ: JSON shows a database id and its text form alike, and a mock that
  echoes its input hides the difference entirely. Step 1 pins the saved record for that reason.
- **Write accepted differences down, in code.** A timestamp, a version key, an id each side
  mints for itself: keep them in a list next to the comparison, each with its reason, so that
  deleting an entry makes the difference count again.
- **Match the warts first, fix them later.** If the legacy code silently drops a field, the new
  code drops it too. Each fix is its own step, measured the same way.

## The domain

An order-processing service with payment (Stripe), inventory, and notification (email and webhook) integrations. Realistic enough to hurt, small enough to read in one sitting.

## Running

Each step is a standalone package. From the repo root:

```bash
pnpm install
pnpm test        # run tests in every step
pnpm typecheck   # tsc --noEmit with checkJs, every step
```

Or in one step:

```bash
cd step-2-fn-args-deps
pnpm test
pnpm start
```

## Key libraries

- [autotel](https://github.com/jagreehal/autotel): `trace()` wrappers, structured errors, in-memory exporters for tests
- [pino](https://getpino.io/): structured JSON logging (step 5 onward)
- [jest](https://jestjs.io/): test runner

## Companion blog post

[fn(args, deps): Bringing Order to Chaos Without Breaking Anything](https://arrangeactassert.com/posts/fn-args-deps-bringing-order-to-chaos-without-breaking-anything)
