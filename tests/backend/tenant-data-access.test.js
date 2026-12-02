import assert from "node:assert/strict";
import test from "node:test";
import { createTenantContext } from "../../src/backend/database/tenant-context.js";
import { createTenantDataAccess } from "../../src/backend/shared/data-access.js";

test("tenant context requires authenticated hospital scope", () => {
  assert.throws(() => createTenantContext(), /authenticated hospital session/);
  assert.throws(() => createTenantContext({ scopeType: "platform", hospitalId: "1" }), /authenticated hospital session/);
  assert.throws(() => createTenantContext({ scopeType: "hospital", hospitalId: "not-an-id", userAccountId: 1 }), /invalid account or hospital scope/);
  assert.throws(() => createTenantContext({ scopeType: "hospital", hospitalId: 12 }), /invalid account or hospital scope/);
  assert.deepEqual(createTenantContext({ scopeType: "hospital", hospitalId: 12, userAccountId: 7 }), {
    scopeType: "hospital", hospitalId: "12", userAccountId: "7"
  });
});

test("tenant access always scopes statements to the authenticated hospital", async () => {
  const calls = [];
  const pool = { async query(text, values) { calls.push({ text, values }); return { rows: [{ id: "1" }] }; } };
  const access = createTenantDataAccess(pool);
  const context = createTenantContext({ scopeType: "hospital", hospitalId: "12", userAccountId: "3" });

  await access.findById(context, "patient", "8");
  await access.insert(context, "patient", { user_account_id: "8" });
  await access.updateById(context, "patient", "8", { user_account_id: "9" });
  await access.deleteById(context, "patient", "8");

  assert.deepEqual(calls.map(({ values }) => values), [["12", "8"], ["12", "8"], ["12", "8", "9"], ["12", "8"]]);
  assert.ok(calls.every(({ text }) => /hospital_id = \$1/.test(text) || /\(hospital_id,/.test(text)));
});

test("missing scope and client attempts to set tenant scope fail closed", async () => {
  const access = createTenantDataAccess({ async query() { throw new Error("query should not run"); } });
  await assert.rejects(access.findById({}, "patient", "1"), /authenticated hospital context/);
  await assert.rejects(access.findById({ scopeType: "hospital", hospitalId: "1", userAccountId: "3" }, "patient", "1"), /authenticated hospital context/);
  await assert.rejects(access.insert(createTenantContext({ scopeType: "hospital", hospitalId: 1, userAccountId: 3 }), "patient", {
    hospital_id: "2", user_account_id: "3"
  }), /Invalid tenant data fields/);
  await assert.rejects(access.findById(createTenantContext({ scopeType: "hospital", hospitalId: 1, userAccountId: 3 }), "user_account", "1"), /Unsupported tenant table/);
});
