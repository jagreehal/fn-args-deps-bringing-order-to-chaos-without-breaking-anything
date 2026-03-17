const { init } = require("autotel");

init({
  service: "order-api",
  debug: true,
  environment: process.env.NODE_ENV || "development",
});

module.exports = {};
