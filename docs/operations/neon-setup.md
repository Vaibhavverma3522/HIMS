# Neon PostgreSQL setup

This guide connects a local HIMS backend to a non-production Neon branch. It does not authorize production migrations or a data migration.

## Configure local credentials

1. In the Neon Console, create or select a **non-production project/branch** for HIMS. Confirm the project region against the pending operations and qualified privacy/legal review before using real patient data; use synthetic data for development.
2. Open **Connect** and select the non-production branch, database, and database role.
3. Copy the connection string with **Connection pooling enabled**. In the Console's connection string, the hostname should include `-pooler`. Put that value in the root `.env` as `DATABASE_URL`.
4. In the same Connect dialog, disable **Connection pooling** and copy the direct string for the same branch, database, and role. The hostname must not include `-pooler`. Put that value in `.env` as `DATABASE_MIGRATION_URL`.
5. Use `sslmode=verify-full` in each URL so the TLS certificate and hostname are verified. The Neon Console may provide `sslmode=require`; replace that parameter with `sslmode=verify-full`. Do not commit `.env`, paste either URL into an issue, or add either URL to frontend variables. Set `DB_POOL_MAX=5` or a lower value if the deployment's instance count requires a smaller total connection budget.

Example shape only; replace every placeholder with the Console's values and never use these example credentials:

```dotenv
DATABASE_URL=postgresql://ROLE:PASSWORD@ENDPOINT-pooler.REGION.aws.neon.tech/DATABASE?sslmode=verify-full
DATABASE_MIGRATION_URL=postgresql://ROLE:PASSWORD@ENDPOINT.REGION.aws.neon.tech/DATABASE?sslmode=verify-full
DB_POOL_MAX=5
```

## Verify a non-production connection

1. Verify `.env` points both URLs to the intended non-production branch. Do not put a production URL in `HIMS_TEST_DATABASE_URL`.
2. Start the API with `npm run dev:backend`.
3. In a second terminal, request `http://localhost:3000/health/ready`. A `200` response with `database: available` confirms this running backend reached the configured database. A `503` means connectivity is not established; check the local environment and Neon endpoint status without sharing credentials.
4. To test migrations, use a separate, freshly created disposable test branch/database. Set `HIMS_TEST_DATABASE_URL` to its **direct** URL for that command only, then run `npm test`. The migration integration test creates and drops its test schema objects and requires the database to have no applied migrations. Without this variable, the database integration test is skipped.
5. To initialize a disposable development branch, run `npm run db:migrate --workspace=@hims/backend -- up`. The migration CLI uses `DATABASE_MIGRATION_URL`. Review the migration files before applying them.

Do not use `db:migrate down` against production; it drops schema objects. Do not run integration tests against a production branch. Production branch migrations and any import of existing data require a separately reviewed rollout, verified backup/restore plan, and explicit approval.

## Deployment configuration

Configure `DATABASE_URL`, `DATABASE_MIGRATION_URL`, and `DB_POOL_MAX` as backend-only deployment secrets/settings. Do not expose them as client-side build variables. Configure `DATABASE_MIGRATION_URL` for a restricted migration job or operator workflow; the API itself uses only `DATABASE_URL`. Select and document the Neon project region, backup schedule, retention, recovery targets, and restore process through DEC-003/OPS-001 before production readiness is claimed.
