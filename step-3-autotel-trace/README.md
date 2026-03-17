# Step 3: Autotel Trace Wrappers

> Add distributed tracing without changing behavior.

This step wraps every extracted function with [autotel](https://github.com/jagreehal/autotel)'s `trace()` to create spans in your distributed tracing system.

## What changed

- Added `instrumentation.js`, which initializes the tracing SDK (OpenTelemetry provider, exporters, etc.)
- Every domain function is wrapped with `trace()`, which creates a span each time the function is called
- Business logic is unchanged

## Why tests still pass

`trace()` is transparent when the tracing SDK is not initialized. The function signature stays the same, so existing tests work without modification.

## Seeing traces locally

For local development you can either:

1) Use a terminal dashboard (in-process) via `autotel-terminal` (recommended):

`autotel-terminal` is a library, not a standalone CLI. You wire it into your app during development by adding a streaming span processor and calling `renderTerminal()`.

Minimal wiring looks like this (development-only):

```js
const { init } = require("autotel");
const {
  StreamingSpanProcessor,
  createTerminalSpanStream,
  renderTerminal,
} = require("autotel-terminal");

const streamingProcessor = new StreamingSpanProcessor(null);

init({
  service: "order-api",
  spanProcessors: [streamingProcessor],
});

const stream = createTerminalSpanStream(streamingProcessor);
renderTerminal({ title: "order-api traces" }, stream);
```

For a complete working example, see the upstream docs in `autotel-terminal`'s README.

2) Or just print spans to the console (no backend needed):

```bash
AUTOTEL_DEBUG=true pnpm start
```

What you should see: span start and end lines in stdout for the wrapped domain functions, along with trace IDs you can use to correlate a single request.

In real deployments, you typically send spans to an OTLP backend by setting standard OpenTelemetry env vars (for example, `OTEL_EXPORTER_OTLP_ENDPOINT`) and keeping `AUTOTEL_DEBUG` off.

## Running

```bash
pnpm install
pnpm test
```

## Try it out

Run the server:

```bash
pnpm start
```

Run the server with the terminal dashboard:

```bash
AUTOTEL_TERMINAL=true pnpm start
```
