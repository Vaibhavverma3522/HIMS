import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createMigrationPool } from "./connection.js";

const MIGRATIONS_DIRECTORY = new URL("./migrations/", import.meta.url);
const MIGRATIONS_TABLE = "schema_migrations";
const MIGRATION_LOCK_ID = 7152001;

async function readMigrations() {
  const directory = fileURLToPath(MIGRATIONS_DIRECTORY);
  const entries = await readdir(directory);
  const names = entries
    .filter((entry) => /^\d+_[a-z0-9_]+\.up\.sql$/.test(entry))
    .map((entry) => entry.replace(/\.up\.sql$/, ""))
    .sort();

  return Promise.all(
    names.map(async (name) => ({
      name,
      up: await readFile(new URL(`${name}.up.sql`, MIGRATIONS_DIRECTORY), "utf8"),
      down: await readFile(new URL(`${name}.down.sql`, MIGRATIONS_DIRECTORY), "utf8")
    }))
  );
}

async function withMigrationLock(pool, run) {
  const client = await pool.connect();

  try {
    await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_ID]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    return await run(client);
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK_ID]);
    } finally {
      client.release();
    }
  }
}

export async function migrateUp(pool) {
  const migrations = await readMigrations();

  return withMigrationLock(pool, async (client) => {
    const result = await client.query(`SELECT name FROM ${MIGRATIONS_TABLE}`);
    const applied = new Set(result.rows.map(({ name }) => name));
    const newlyApplied = [];

    for (const migration of migrations) {
      if (applied.has(migration.name)) continue;

      await client.query("BEGIN");
      try {
        await client.query(migration.up);
        await client.query(`INSERT INTO ${MIGRATIONS_TABLE} (name) VALUES ($1)`, [migration.name]);
        await client.query("COMMIT");
        newlyApplied.push(migration.name);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    return newlyApplied;
  });
}

export async function migrateDown(pool) {
  const migrations = await readMigrations();

  return withMigrationLock(pool, async (client) => {
    const result = await client.query(
      `SELECT name FROM ${MIGRATIONS_TABLE} ORDER BY applied_at DESC, name DESC LIMIT 1`
    );
    const name = result.rows[0]?.name;
    if (!name) return null;

    const migration = migrations.find((entry) => entry.name === name);
    if (!migration) throw new Error(`No rollback migration exists for ${name}.`);

    await client.query("BEGIN");
    try {
      await client.query(migration.down);
      await client.query(`DELETE FROM ${MIGRATIONS_TABLE} WHERE name = $1`, [name]);
      await client.query("COMMIT");
      return name;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  });
}

async function main() {
  const command = process.argv[2];
  if (command !== "up" && command !== "down") {
    throw new Error("Usage: npm run db:migrate -- <up|down>");
  }

  const pool = createMigrationPool();
  try {
    const result = command === "up" ? await migrateUp(pool) : await migrateDown(pool);
    process.stdout.write(`${command === "up" ? "Applied" : "Rolled back"}: ${result ?? "nothing"}\n`);
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(() => {
    process.stderr.write("Database migration failed. Check the database connection and migration files.\n");
    process.exitCode = 1;
  });
}
