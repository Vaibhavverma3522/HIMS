import { requireTenantContext } from "../database/tenant-context.js";

const TENANT_TABLES = new Set(["patient"]);
const IDENTIFIER = /^[a-z_][a-z0-9_]*$/;

function requireTenant(context) {
  return requireTenantContext(context);
}

function requireTable(table) {
  if (!TENANT_TABLES.has(table)) throw new TypeError("Unsupported tenant table.");
  return table;
}

function requireFields(fields) {
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) throw new TypeError("Data fields are required.");
  const entries = Object.entries(fields);
  if (!entries.length || entries.some(([key]) => !IDENTIFIER.test(key) || key === "hospital_id")) {
    throw new TypeError("Invalid tenant data fields.");
  }
  return entries;
}

/** All statements in this module add hospital_id from server-side context. */
export function createTenantDataAccess(pool) {
  if (!pool || typeof pool.query !== "function") throw new TypeError("A PostgreSQL query pool is required.");

  return Object.freeze({
    async findById(context, table, id) {
      const hospitalId = requireTenant(context);
      table = requireTable(table);
      const result = await pool.query(`SELECT * FROM ${table} WHERE hospital_id = $1 AND id = $2`, [hospitalId, id]);
      return result.rows[0] ?? null;
    },

    async insert(context, table, fields) {
      const hospitalId = requireTenant(context);
      table = requireTable(table);
      const entries = requireFields(fields);
      const columns = ["hospital_id", ...entries.map(([key]) => key)];
      const values = [hospitalId, ...entries.map(([, value]) => value)];
      const placeholders = values.map((_, index) => `$${index + 1}`);
      const result = await pool.query(
        `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders.join(", ")}) RETURNING *`,
        values
      );
      return result.rows[0];
    },

    async updateById(context, table, id, fields) {
      const hospitalId = requireTenant(context);
      table = requireTable(table);
      const entries = requireFields(fields);
      const assignments = entries.map(([key], index) => `${key} = $${index + 3}`);
      const values = [hospitalId, id, ...entries.map(([, value]) => value)];
      const result = await pool.query(
        `UPDATE ${table} SET ${assignments.join(", ")} WHERE hospital_id = $1 AND id = $2 RETURNING *`,
        values
      );
      return result.rows[0] ?? null;
    },

    async deleteById(context, table, id) {
      const hospitalId = requireTenant(context);
      table = requireTable(table);
      const result = await pool.query(`DELETE FROM ${table} WHERE hospital_id = $1 AND id = $2 RETURNING *`, [hospitalId, id]);
      return result.rows[0] ?? null;
    }
  });
}
