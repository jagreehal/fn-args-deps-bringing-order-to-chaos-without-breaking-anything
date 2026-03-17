# Step 5: Observable Codebase

Request-scoped logging, structured errors, and a queryable spec.

## What changed

Step 0 had one form of observability: `console.log`. When someone reported "my order failed," you grepped logs and hoped. Step 4 gave you a clean architecture, but it didn't make production behavior easy to understand. Step 5 does.

You get one place to answer "what happened in this request?" (a canonical log line), spans that tie business events to traces, and errors that tell support why something failed and what to do next.

Builds on step-4's composition root by adding observability throughout.

## What changed

- Structured logging with pino, using child loggers scoped to each operation
- Distributed tracing via autotel's trace() wrapper, which creates spans automatically and exposes TraceContext for setting business-relevant span attributes
- Business event tracking with track() for analytics (e.g. order.completed)
- Custom OrderError class with structured fields (status, code, why, fix) for actionable error reporting

## Questions you can answer now

- Which step failed for this request, and how far did it get (inventory, payment, save, email)?
- How many orders failed today due to payment limits vs inventory shortages?
- For one customer or order ID, what happened across logs and spans?

## What "structured logging" means (concretely)

Instead of ad-hoc strings, logs are JSON objects with stable fields you can query/aggregate. A typical line looks like:

```json
{"level":30,"operation":"processOrder","customerId":"cust_1","orderId":"...","totalInCents":1836,"msg":"order completed"}
```

## What "structured errors" means (concretely)

Instead of throwing generic `Error("something went wrong")`, domain code throws an error with fields you can log and map to an HTTP response:

```json
{"status":402,"code":"payment_failed","why":"Amount exceeds limit","fix":"Try a smaller amount or split the charge"}
```

## Running

```bash
pnpm install
pnpm test
```
