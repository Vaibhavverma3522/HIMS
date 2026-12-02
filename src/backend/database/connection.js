import pg from "pg";

const { Pool } = pg;
const DEFAULT_POOL_MAX = 5;
const MAX_POOL_MAX = 20;

function parseConnectionUrl(connectionString, variableName) {
  if (!connectionString) {
    throw new Error(`${variableName} is required to connect to PostgreSQL.`);
  }

  let url;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error(`${variableName} must be a valid PostgreSQL connection URL.`);
  }

  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || !url.pathname.slice(1)) {
    throw new Error(`${variableName} must be a valid PostgreSQL connection URL.`);
  }

  const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
  const sslMode = url.searchParams.get("sslmode");
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (!localHosts.has(hostname) && sslMode !== "verify-full") {
    throw new Error(`${variableName} must use sslmode=verify-full for non-local PostgreSQL connections.`);
  }

  if (
    variableName === "DATABASE_URL" &&
    url.hostname.endsWith(".neon.tech") &&
    !url.hostname.includes("-pooler.")
  ) {
    throw new Error("DATABASE_URL must use Neon's pooled endpoint (the hostname includes -pooler).");
  }

  return url;
}

function parsePoolMax(value = process.env.DB_POOL_MAX) {
  if (value === undefined) return DEFAULT_POOL_MAX;
  if (!/^\d+$/.test(value)) {
    throw new Error("Invalid DB_POOL_MAX: expected an integer between 1 and 20.");
  }
  const max = Number(value);
  if (max < 1 || max > MAX_POOL_MAX) {
    throw new Error("Invalid DB_POOL_MAX: expected an integer between 1 and 20.");
  }
  return max;
}

export function createDatabasePool(connectionString = process.env.DATABASE_URL, env = process.env) {
  parseConnectionUrl(connectionString, "DATABASE_URL");

  return new Pool({
    connectionString,
    enableChannelBinding: new URL(connectionString).searchParams.get("channel_binding") === "require",
    max: parsePoolMax(env.DB_POOL_MAX),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    keepAlive: true
  });
}

export function createMigrationPool(
  connectionString = process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL
) {
  const url = parseConnectionUrl(connectionString, "DATABASE_MIGRATION_URL");
  if (url.hostname.includes("-pooler.")) {
    throw new Error("DATABASE_MIGRATION_URL must use Neon's direct endpoint, not its pooled -pooler endpoint.");
  }

  return new Pool({
    connectionString,
    enableChannelBinding: new URL(connectionString).searchParams.get("channel_binding") === "require",
    max: 1,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true
  });
}
