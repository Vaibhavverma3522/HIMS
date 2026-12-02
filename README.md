# HIMS

HIMS is a multi-hospital information system. This repository contains the initial React frontend and Express API workspace.

## Requirements

- Node.js 26.13.0 or a later Node.js 26 release
- npm bundled with Node.js

The repository pins the expected Node.js version in `.nvmrc` and checks the supported major in the root package manifest.

## Install

From the repository root:

```sh
npm install
```

## Develop

Run each workspace in a separate terminal from the repository root.

Frontend:

```sh
npm run dev:frontend
```

Backend:

```sh
npm run dev:backend
```

The frontend runs at `http://localhost:5173`. The API listens on port `3000` by default; set `PORT` to use another local port.

Backend scripts load the optional root `.env` file using Node.js. The API requires `DATABASE_URL`; `PORT` is optional and must be an integer from `1` to `65535`. Set `DATABASE_URL` to the pooled Neon connection string from the Neon Console (the hostname includes `-pooler`) and use `sslmode=verify-full` to verify the server certificate and hostname. Set `DATABASE_MIGRATION_URL` to the direct connection string for the same Neon branch (no `-pooler`) with the same TLS mode; migration commands require this direct endpoint because the migration runner uses a PostgreSQL session advisory lock. Keep both URLs in `.env` locally and in the deployment platform's backend-only secret store. Never expose either URL to frontend build variables or commit a populated `.env`.

`DB_POOL_MAX` optionally sets the per-process application pool size from 1 to 20 (default 5). Choose a value with the deployment instance count and Neon compute connection limit in mind. Neon pools connections in transaction mode; application code must not depend on session state. Migrations use a single direct connection. Local PostgreSQL is supported for development when its URLs point to `localhost`.

For the exact Neon Console setup and safe non-production verification steps, see [Neon database setup](docs/operations/neon-setup.md).

## Database migrations

Set `DATABASE_MIGRATION_URL` in `.env` to the direct Neon endpoint, then run migrations from the repository root:

```sh
npm run db:migrate --workspace=@hims/backend -- up
```

The `up` command applies pending migrations in order. The `down` command rolls back the most recently applied migration and drops that migration's objects; use it only against an explicitly selected development or test database. Do not point it at production. Keep a separate disposable PostgreSQL database for integration tests and set `HIMS_TEST_DATABASE_URL` to its direct connection URL only when intentionally running the migration lifecycle test; that test creates and drops its schema objects. Without this variable, the integration test is skipped. Never use a production branch for tests.

The backend validates the PostgreSQL URL and requires TLS for non-local hosts before opening its pool. `/health/ready` runs `SELECT 1` against the configured database and returns only availability status. `/health/live` checks only the process. A passing local test does not establish connectivity to your Neon project.

## Build and smoke check

Build the frontend:

```sh
npm run build
```

Run the API startup and request smoke test:

```sh
npm test
```

The test uses Node.js's built-in test runner. No separate test framework is required for the scaffold.
