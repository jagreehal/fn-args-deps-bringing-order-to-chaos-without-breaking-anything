const { init } = require("autotel");

const config = {
  service: "order-api",
  environment: process.env.NODE_ENV || "development",
  debug: process.env.AUTOTEL_DEBUG === "true",
};

if (process.env.AUTOTEL_TERMINAL === "true") {
  // Development only: render spans in an in-process terminal dashboard.
  // autotel-terminal is ESM, so it loads with import(); the SDK cannot take a
  // processor after init(), so init() waits for the module. Wrappers created
  // before init() still trace: the tracer is resolved per call.
  import("autotel-terminal").then(({ StreamingSpanProcessor, createTerminalSpanStream, renderTerminal }) => {
    const processor = new StreamingSpanProcessor(null);
    init({ ...config, spanProcessors: [processor] });
    renderTerminal({ title: "order-api traces" }, createTerminalSpanStream(processor));
  });
} else {
  init(config);
}
