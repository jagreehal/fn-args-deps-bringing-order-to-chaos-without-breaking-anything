// The rule "domain code never imports infra" used to live only in the README.
// A README cannot fail a build. This test can.
const fs = require("node:fs");
const path = require("node:path");

const domainDir = path.join(__dirname, "../src/domain");
const domainFiles = fs.readdirSync(domainDir).filter((f) => f.endsWith(".js"));

const forbidden = /require\(["'][^"']*\/(infra|composition)\//;

describe("domain boundary", () => {
  it.each(domainFiles)("%s only reaches infrastructure through deps", (file) => {
    const src = fs.readFileSync(path.join(domainDir, file), "utf8");
    const offending = src.split("\n").filter((line) => forbidden.test(line));
    expect(offending).toEqual([]);
  });

  it("would catch a violation", () => {
    expect('const { db } = require("../infra/db.js");').toMatch(forbidden);
  });
});
