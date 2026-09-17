# Step 3: Autotel Trace Wrappers

Add distributed tracing without changing behaviour.

This step wraps each extracted function with [autotel](https://github.com/jagreehal/autotel)'s `trace()`. Each call now records a span.

## What changed

- `src/instrumentation.js` initialises the tracing SDK. `index.js` requires it first.
- Each domain function is wrapped:

```js
const { trace, ctx } = require("autotel");

const chargePayment = trace("chargePayment", async (args, deps = defaultDeps) => {
  ctx.setAttribute("payment.customerId", args.customerId);
  ctx.setAttribute("payment.amountInCents", args.amountInCents);
  return deps.charge(args.customerId, args.amountInCents);
});
```

`ctx` resolves to the active span from anywhere inside the traced body, so the function signature stays `fn(args, deps)`. Business logic is untouched.

## Why the existing tests still pass

`trace()` returns a function with the same signature. Without an initialised SDK, `ctx.setAttribute` is a no-op. Steps 1 and 2 tests run as before.

## The proof

`tests/tracing.test.js` initialises the SDK with an in-memory exporter and asserts three things:

- One span per traced function, and `chargePayment` nests under `processOrder` in the same trace
- The span carries the business facts: `order.customerId`, `order.totalInCents`, `customer.loyaltyTier`, `payment.amountInCents`
- A throwing function leaves its span with `ERROR` status

```js
const exporter = createMemoryExporter();
init({ service: "order-api-test", spanExporters: [exporter] });
const { processOrder } = require("../src/process-order.js"); // after init

await processOrder(args, deps);
await flush();
expect(exporter.findSpan("chargePayment").parentSpanId).toBe(exporter.findSpan("processOrder").spanId);
```

`trace()` binds its tracer when it wraps, so the SDK must be initialised before the traced modules load. `index.js` does the same thing with `require("./instrumentation.js")` on line one.

## Seeing traces locally

Print spans to stdout, no backend needed:

```bash
AUTOTEL_DEBUG=true pnpm start
```

Then `POST /orders` and watch span start and end lines with trace IDs you can use to follow one request.

Or render an in-process terminal dashboard:

```bash
AUTOTEL_TERMINAL=true pnpm start
```

`autotel-terminal` is a library, wired in `instrumentation.js` behind that flag. See its README for the full API.

In production, point the standard OpenTelemetry env vars (`OTEL_EXPORTER_OTLP_ENDPOINT` and friends) at your OTLP backend and leave `AUTOTEL_DEBUG` off.

## Running

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm start
```
