const { init } = require("autotel");

const baseConfig = {
  service: "order-api",
  environment: process.env.NODE_ENV || "development",
  debug: process.env.AUTOTEL_DEBUG === "true",
};

if (process.env.AUTOTEL_TERMINAL === "true") {
  // Development-only: render traces to an in-process terminal UI.
  // (Loaded lazily so normal runs don't pay startup cost.)
  // If the package isn't available, fall back to normal tracing init.
  try {
    const {
      StreamingSpanProcessor,
      createTerminalSpanStream,
      renderTerminal,
    } = require("autotel-terminal");

    const streamingProcessor = new StreamingSpanProcessor(null);

    init({
      ...baseConfig,
      spanProcessors: [streamingProcessor],
    });

    const stream = createTerminalSpanStream(streamingProcessor);
    renderTerminal({ title: "order-api traces" }, stream);
  } catch {
    init(baseConfig);
  }
} else {
  init(baseConfig);
}

module.exports = {};
