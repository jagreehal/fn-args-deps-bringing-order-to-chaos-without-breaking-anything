const { init } = require("autotel");

init({
  service: "order-api",
  environment: process.env.NODE_ENV || "development",
  debug: process.env.AUTOTEL_DEBUG === "true",
});
