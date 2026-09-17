# Step 5: Observable Codebase

Request-scoped logging, structured errors, and a queryable record of what production does.

Step 0 had `console.log`. A user reported "my order failed" and you grepped and hoped. Step 4 gave you a clean architecture and no better answer to that report. This step gives you one place to ask "what happened in this request?", spans that tie business events to traces, and errors that tell support what went wrong and what to do.

## What changed

- **Structured logging** with pino. Each operation gets a child logger with `operation` and `customerId` bound, so every line in a request carries the same context.
- **Span attributes** via `ctx.setAttribute()`: totals, tier, transaction ID, order ID land on the span.
- **Business events** via `track("order.completed", {...})` for analytics.
- **Structured errors** via autotel's `createStructuredError`, carrying `status`, `code`, `why`, `fix`. The route maps them to HTTP with `structuredErrorToJSON`.

## Questions you can answer now

- Which step failed for this request, and how far did it get (inventory, payment, save, email)?
- How many orders failed today on payment limits versus inventory shortages?
- For one customer or order ID, what happened across logs and spans?

## Structured logging, concretely

Log lines are JSON with stable fields you can query and aggregate:

```json
{"level":30,"operation":"processOrder","customerId":"cust_1","orderId":"...","totalInCents":1836,"msg":"order completed"}
```

`tests/structured-logging.test.js` pipes pino into a stream and asserts the fields on each line.

## Structured errors, concretely

Domain code throws an error with fields the route can map straight to a response:

```js
throw createStructuredError({
  message: "Payment failed",
  status: 402,
  code: "PAYMENT_FAILED",
  why: "Payment processor declined",
  fix: "Try a different payment method",
});
```

The route:

```js
} catch (error) {
  if (error.status) {
    res.status(error.status).json(structuredErrorToJSON(error));
  } else {
    res.status(500).json({ error: error.message });
  }
}
```

On the wire:

```json
{"name":"StructuredError","message":"Payment failed","status":402,"code":"PAYMENT_FAILED","data":{"why":"Payment processor declined","fix":"Try a different payment method"}}
```

A client can hand that to autotel's `parseError()` and get `message`, `why`, `fix` back for the UI.

`tests/process-order.test.js` asserts the whole shape:

```js
await expect(processOrder(args, deps)).rejects.toMatchObject({
  status: 404,
  code: "CUSTOMER_NOT_FOUND",
  fix: expect.any(String),
});
```

## The boundary test carries over

`tests/boundary.test.js` from step 4 is here too. Adding a logger did not open a hole in the layering.

## Running

```bash
pnpm install
pnpm test
pnpm typecheck
AUTOTEL_DEBUG=true pnpm start
```
