# fn(args, deps) - Bringing Order to Chaos Without Breaking Anything

You inherited a legacy JavaScript codebase. No tests, god classes, global singletons, `console.log` as observability. The kind of code where every change is a gamble.

This repo shows how to incrementally transform it into a clean, testable, observable system without rewriting, without TypeScript, and without breaking anything along the way.

![John Bercow Shouting Order In House of Commons](./john-bercow-order.gif)

Every step is a working application. You can run each one independently, compare the diffs, and see exactly what changed and why.

## The problem

Most codebases fall into one of three realities:

**Greenfield** is what the demos show. Net new code. You define intent, write a failing test, and build toward green. Every AI coding tool is optimized for this world.

**Brownfield** is where most teams actually work. Existing codebase, still evolving. Tests exist but coverage is uneven. Documentation is chasing the code, not leading it.

**Blackfield** is something different. Legacy systems under high load, on a deprecation path everyone agrees on and nobody has time to execute. Original authors gone. Tests, if they exist, describe the system as it was. Documentation, if it exists, lies. You're not trying to improve something. You're trying not to break something while slowly making it possible to change.

Spec-driven development assumes you know what your system is supposed to do. In greenfield, true. In brownfield, partially true. In blackfield, false. Legacy systems accumulate behavior nobody planned: business rules encoded in conditionals that outlived everyone who understood them. The spec was never written, or was written and then made irrelevant by a decade of undocumented decisions.

AI agents see the code but not the contract. They see the tests but not whether those tests still describe reality. The result is output that violates constraints nobody wrote down.

This repo shows one sequence that works in blackfield systems: lock behavior with characterization tests, extract testable seams, add observability, then build features safely.

## Why plain JavaScript?

Most legacy refactoring guides assume you'll migrate to TypeScript first. That's a luxury many teams don't have. This repo proves you don't need it. Every pattern here (dependency injection, composition roots, distributed tracing, structured logging, feature flags) works in plain JS. TSConfig with `checkJs` gives you type-checking where you want it, without a migration.

## The approach

Two ideas make the whole thing work:

**`fn(args, deps)`**: Extract business logic into standalone functions that take their dependencies as arguments. No classes, no singletons, no module-mocking hacks everywhere. Tests pass in fakes directly.

**[autotel](https://github.com/jagreehal/autotel)**: Wrap those functions with `trace()` to get distributed tracing for free. The wrapper is transparent: same function signature, tests don't change, but every call now creates a span in your tracing system.

Two ideas make it safe:

**Production telemetry as the spec that survived**: In blackfield systems, you often can't trust tickets, docs, or even old tests. What *did* survive is runtime behavior: real users kept triggering real workflows. This repo uses traces + structured logs (step-5) to make that behavior legible and queryable, so you can change code without inventing a spec you can't verify.

**Defaults as a strangler fig**: Many extracted functions start as `fn(args, deps = defaultDeps)` so existing callers keep working. New tests and new call sites can inject clean fakes. Once callers migrate, you remove the defaults and wire everything once at the boundary (step-4).

The techniques aren't new. Characterization tests, strangler figs, contract testing, composition roots: the legacy code community worked out most of the answers before AI entered the picture. What's new is combining them into a sequence that makes legacy systems legible, to humans and to agents, by capturing runtime behavior as structured, queryable context.

## The steps

| Step | What you learn (one line) |
| --- | --- |
| [step-0](./step-0-blackfield) | Identify blackfield pain points and establish a baseline you can’t safely change yet |
| [step-1](./step-1-characterization) | Lock current behavior with characterization tests, even when the code is hostile to testing |
| [step-2](./step-2-fn-args-deps) | Create a safe refactoring seam with `fn(args, deps)` and injected dependencies (no more module-mocking everywhere) |
| [step-3](./step-3-autotel-trace) | Add distributed tracing as a transparent wrapper around domain functions (no behavior changes) |
| [step-4](./step-4-composition-root) | Move wiring to a composition root and enforce domain/infra boundaries by requiring deps |
| [step-5](./step-5-observable-codebase) | Make the system operable: structured logs, actionable errors, traces, and business events |
| [step-6](./step-6-adding-features) | Add real features (IDs, webhook + flag, config) safely because the architecture stays clean |

Steps 0-5 are the refactoring journey. Step 6 is the payoff: adding real features to a codebase that's now easy to work with.

The sequence for legacy systems is not *write a spec, generate code, run tests*. It is: **observe production, extract behavioral contracts, encode as tests, use those as the spec, then bring the agent in.**

## What you can verify after each step

- **Step 0**: You can run the server and trigger at least one happy path and one failure path.
- **Step 1**: Tests pass and you can see which side effects happen on each path.
- **Step 2**: Tests no longer need `jest.mock()` to swap singletons. They pass deps directly.
- **Step 3**: You can enable tracing locally (no code changes) and see spans for domain calls.
- **Step 4**: Domain code has no imports from `infra/`. Wiring happens in one place.
- **Step 5**: You get request-scoped logs and structured errors you can query and alert on.
- **Step 6**: New features land as additive modules with focused tests.

## The honest sequence (what changes, what you get)

| Step | What changes | Public API changes? | What you get |
| ---- | ------------ | ------------------- | ------------ |
| 0 | Nothing. This is the mess | - | Starting point |
| 1 | Add characterization tests | None | Behavioral lock (tripwires) |
| 2 | Extract to `fn(args, deps = defaultDeps)` | Usually none | Testable seams |
| 3 | Wrap with `trace()` | None | End-to-end visibility without rewrites |
| 4 | Remove defaults, wire at boundary | At the boundary | Clean architecture + explicit deps |
| 5 | Structured logs + actionable errors + events | Error shapes may change | Operable, queryable system |
| 6 | Add features on a clean codebase | None | Fast feature work without regressions |

## The domain

An order processing system with payment (Stripe), inventory, and notification (email + webhook) integrations. Realistic enough to show real pain points, small enough to follow in a single sitting.

## Running

Each step is a standalone package. From the repo root:

```bash
pnpm install          # install all steps
pnpm test             # run tests in every step
```

Or in a single step:

```bash
cd step-2-fn-args-deps
pnpm install
pnpm test
```

## Key libraries

- [autotel](https://github.com/jagreehal/autotel): distributed tracing with zero-config `trace()` wrappers
- [node-env-resolver](https://github.com/jagreehal/node-env-resolver): type-safe environment variable resolution (step-6)
- [jest](https://jestjs.io/): test runner
- [pino](https://getpino.io/): structured JSON logging (step-5+)

## Companion blog post

[fn(args, deps) — Bringing Order to Chaos Without Breaking Anything](https://arrangeactassert.com/posts/fn-args-deps-bringing-order-to-chaos-without-breaking-anything)
