import assert from "node:assert/strict";
import test from "node:test";
import { loadConfig } from "../../src/backend/config/index.js";

test("configuration defaults to port 3000 without required environment values", () => {
  assert.deepEqual(loadConfig({}), { port: 3000 });
});

test("configuration accepts a valid port", () => {
  assert.deepEqual(loadConfig({ PORT: "8080" }), { port: 8080 });
});

test("configuration rejects invalid ports", () => {
  for (const PORT of ["", "abc", "3.5", "0", "65536"]) {
    assert.throws(
      () => loadConfig({ PORT }),
      { message: "Invalid PORT: expected an integer between 1 and 65535." }
    );
  }
});
