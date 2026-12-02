import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { createApp } from "../../src/backend/app.js";

async function withServer(app, run) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    assert.ok(address && typeof address === "object");
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("liveness succeeds without checking database availability", async () => {
  await withServer(
    createApp({
      databaseHealthCheck: () => {
        throw new Error("Database should not be checked for liveness");
      }
    }),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/health/live`);

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { status: "live" });
      assert.ok(response.headers.get("x-request-id"));
    }
  );
});

test("readiness reports database availability", async () => {
  await withServer(createApp({ databaseHealthCheck: async () => true }), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health/ready`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: "ready",
      dependencies: { database: "available" }
    });
  });
});

test("readiness performs a database query when given the application pool", async () => {
  const queries = [];
  await withServer(
    createApp({ databasePool: { query: async (sql) => queries.push(sql) } }),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/health/ready`);
      assert.equal(response.status, 200);
      assert.deepEqual(queries, [{ text: "SELECT 1", query_timeout: 3_000 }]);
    }
  );
});

test("readiness fails safely when the database is unavailable", async () => {
  await withServer(createApp(), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health/ready`);
    const body = await response.json();

    assert.equal(response.status, 503);
    assert.deepEqual(body, {
      status: "not_ready",
      dependencies: { database: "unavailable" }
    });
    assert.doesNotMatch(JSON.stringify(body), /password|secret|sql|connection/i);
  });
});

test("readiness hides database check errors", async () => {
  const loggedRequestIds = [];

  await withServer(
    createApp({
      databaseHealthCheck: async () => {
        throw new Error("private database detail");
      },
      logDatabaseHealthFailure: (requestId) => loggedRequestIds.push(requestId)
    }),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/health/ready`);
      const body = await response.text();

      assert.equal(response.status, 503);
      assert.doesNotMatch(body, /private database detail/);
      assert.deepEqual(loggedRequestIds, [response.headers.get("x-request-id")]);
    }
  );
});
