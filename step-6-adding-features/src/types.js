class OrderError extends Error {
  constructor(opts) {
    super(opts.message);
    this.name = "OrderError";
    this.status = opts.status;
    this.code = opts.code;
    this.why = opts.why;
    this.fix = opts.fix;
  }
}

module.exports = { OrderError };
