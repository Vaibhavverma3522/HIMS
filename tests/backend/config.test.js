import assert from "node:assert/strict";
import test from "node:test";
import { loadConfig } from "../../src/backend/config/index.js";
import { createDatabasePool, createMigrationPool } from "../../src/backend/database/connection.js";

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

test("application pool requires a PostgreSQL URL and TLS for remote hosts", () => {
  assert.throws(() => createDatabasePool(""), /DATABASE_URL is required/);
  assert.throws(
    () => createDatabasePool("postgresql://user:password@db.example.test/hims"),
    /must use sslmode=verify-full/
  );
  assert.throws(
    () => createDatabasePool("postgresql://user:password@db.example.test/hims?sslmode=require"),
    /must use sslmode=verify-full/
  );
  assert.throws(
    () => createDatabasePool("https://user:password@db.example.test/hims?sslmode=verify-full"),
    /valid PostgreSQL connection URL/
  );
});

test("application pools accept a TLS Neon URL with bounded pool settings", async () => {
  const pool = createDatabasePool(
    "postgresql://user:password@ep-example-pooler.us-east-2.aws.neon.tech/hims?sslmode=verify-full&channel_binding=require",
    { DB_POOL_MAX: "7" }
  );

  try {
    assert.equal(pool.options.max, 7);
    assert.equal(pool.options.connectionTimeoutMillis, 5_000);
    assert.equal(pool.options.keepAlive, true);
    assert.equal(pool.options.enableChannelBinding, true);
  } finally {
    await pool.end();
  }
});

test("migration pools reject Neon's transaction pooler", async () => {
  assert.throws(
    () => createMigrationPool("postgresql://user:password@ep-example-pooler.us-east-2.aws.neon.tech/hims?sslmode=verify-full"),
    /direct endpoint/
  );

  const pool = createMigrationPool(
    "postgresql://user:password@ep-example.us-east-2.aws.neon.tech/hims?sslmode=verify-full"
  );
  try {
    assert.equal(pool.options.max, 1);
  } finally {
    await pool.end();
  }
});

test("application pool rejects a direct Neon endpoint", () => {
  assert.throws(
    () => createDatabasePool("postgresql://user:password@ep-example.us-east-2.aws.neon.tech/hims?sslmode=verify-full"),
    /must use Neon's pooled endpoint/
  );
});

test("DB_POOL_MAX is bounded", () => {
  assert.throws(
    () => createDatabasePool("postgresql://localhost:5432/hims", { DB_POOL_MAX: "21" }),
    /Invalid DB_POOL_MAX/
  );
});
