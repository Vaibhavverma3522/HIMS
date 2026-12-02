import assert from "node:assert/strict";
import test from "node:test";
import { createMigrationPool } from "../../src/backend/database/connection.js";
import { migrateDown, migrateUp } from "../../src/backend/database/migrate.js";
import { createTenantContext } from "../../src/backend/database/tenant-context.js";
import { createTenantDataAccess } from "../../src/backend/shared/data-access.js";

const testDatabaseUrl = process.env.HIMS_TEST_DATABASE_URL;

test(
  "core identity migration enforces account scope, uniqueness, and rollback",
  { skip: !testDatabaseUrl && "Set HIMS_TEST_DATABASE_URL to a disposable PostgreSQL database." },
  async () => {
    const pool = createMigrationPool(testDatabaseUrl);
    let migrationApplied = false;

    try {
      const existingMigrationTable = await pool.query("SELECT to_regclass('public.schema_migrations') AS name");
      if (existingMigrationTable.rows[0].name) {
        const applied = await pool.query("SELECT count(*)::int AS count FROM public.schema_migrations");
        assert.equal(applied.rows[0].count, 0, "test database must not contain applied migrations");
      }

      assert.deepEqual(await migrateUp(pool), ["001_core_identity"]);
      migrationApplied = true;

      const hospitalA = await pool.query("INSERT INTO hospital (name) VALUES ('Hospital A') RETURNING id");
      const hospitalB = await pool.query("INSERT INTO hospital (name) VALUES ('Hospital B') RETURNING id");
      const [hospitalAId, hospitalBId] = [hospitalA.rows[0].id, hospitalB.rows[0].id];

      async function createAccount(scopeType, hospitalId, email) {
        const result = await pool.query(
          `INSERT INTO user_account (scope_type, hospital_id, email_normalized, password_hash)
           VALUES ($1, $2, $3, 'test-hash') RETURNING id`,
          [scopeType, hospitalId, email]
        );
        return result.rows[0].id;
      }

      const accountA = await createAccount("hospital", hospitalAId, "person@example.in");
      const accountB = await createAccount("hospital", hospitalBId, "person@example.in");
      const platformAccount = await createAccount("platform", null, "admin@example.in");

      await assert.rejects(
        () => createAccount("hospital", hospitalAId, "person@example.in"),
        (error) => error.code === "23505"
      );
      await assert.rejects(
        () => createAccount("platform", hospitalAId, "invalid@example.in"),
        (error) => error.code === "23514"
      );
      await assert.rejects(
        () => createAccount("hospital", hospitalAId, "Person@example.in"),
        (error) => error.code === "23514"
      );

      const patientRole = await pool.query("SELECT id FROM role WHERE code = 'patient'");
      const adminRole = await pool.query("SELECT id FROM role WHERE code = 'hospital_admin'");
      const superAdminRole = await pool.query("SELECT id FROM role WHERE code = 'super_admin'");
      await pool.query("INSERT INTO user_role (user_account_id, role_id, scope_type) VALUES ($1, $2, 'hospital')", [
        accountA,
        patientRole.rows[0].id
      ]);
      await pool.query("INSERT INTO user_role (user_account_id, role_id, scope_type) VALUES ($1, $2, 'platform')", [
        platformAccount,
        superAdminRole.rows[0].id
      ]);
      await assert.rejects(
        () =>
          pool.query("INSERT INTO user_role (user_account_id, role_id, scope_type) VALUES ($1, $2, 'platform')", [
            accountA,
            superAdminRole.rows[0].id
          ]),
        (error) => error.code === "23503"
      );

      await assert.rejects(
        () => pool.query("INSERT INTO patient (hospital_id, user_account_id) VALUES ($1, $2)", [hospitalBId, accountA]),
        (error) => error.code === "23503"
      );
      await pool.query("INSERT INTO patient (hospital_id, user_account_id) VALUES ($1, $2)", [hospitalAId, accountA]);
      await assert.rejects(
        () => pool.query("INSERT INTO patient (hospital_id, user_account_id) VALUES ($1, $2)", [hospitalAId, accountA]),
        (error) => error.code === "23505"
      );
      await assert.rejects(
        () => pool.query("INSERT INTO patient (hospital_id, user_account_id) VALUES ($1, $2)", [hospitalBId, accountB]),
        (error) => error.code === "23514"
      );
      await pool.query("INSERT INTO user_role (user_account_id, role_id, scope_type) VALUES ($1, $2, 'hospital')", [
        accountB,
        patientRole.rows[0].id
      ]);
      await pool.query("INSERT INTO patient (hospital_id, user_account_id) VALUES ($1, $2)", [hospitalBId, accountB]);
      const tenantAccess = createTenantDataAccess(pool);
      const hospitalAContext = createTenantContext({ scopeType: "hospital", hospitalId: hospitalAId, userAccountId: accountA });
      const hospitalBPatient = await pool.query("SELECT id FROM patient WHERE hospital_id = $1", [hospitalBId]);
      assert.equal(await tenantAccess.findById(hospitalAContext, "patient", hospitalBPatient.rows[0].id), null);
      assert.equal(await tenantAccess.updateById(hospitalAContext, "patient", hospitalBPatient.rows[0].id, {
        user_account_id: accountA
      }), null);
      assert.equal(await tenantAccess.deleteById(hospitalAContext, "patient", hospitalBPatient.rows[0].id), null);
      await assert.rejects(
        () =>
          pool.query("DELETE FROM user_role WHERE user_account_id = $1 AND role_id = $2", [
            accountB,
            patientRole.rows[0].id
          ]),
        (error) => error.code === "23514"
      );
      await assert.rejects(
        () =>
          pool.query("UPDATE user_role SET role_id = $3 WHERE user_account_id = $1 AND role_id = $2", [
            accountB,
            patientRole.rows[0].id,
            adminRole.rows[0].id
          ]),
        (error) => error.code === "23514"
      );
      assert.ok(adminRole.rows[0].id);

      assert.equal(await migrateDown(pool), "001_core_identity");
      migrationApplied = false;
      const remainingMigrations = await pool.query("SELECT count(*)::int AS count FROM schema_migrations");
      assert.equal(remainingMigrations.rows[0].count, 0);
    } finally {
      if (migrationApplied) await migrateDown(pool);
      await pool.end();
    }

    const remainingTables = createMigrationPool(testDatabaseUrl);
    try {
      const result = await remainingTables.query("SELECT to_regclass('public.hospital') AS name");
      assert.equal(result.rows[0].name, null);
    } finally {
      await remainingTables.end();
    }
  }
);

test("database connection requires an explicit connection URL", () => {
  assert.throws(() => createMigrationPool(""), /DATABASE_MIGRATION_URL is required/);
});
