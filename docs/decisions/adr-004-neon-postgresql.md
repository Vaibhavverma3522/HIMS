# ADR-004: Use Neon PostgreSQL

- **Status:** Accepted by the project owner on 2026-12-01
- **Decision owner:** Vaibhav
- **Scope:** Cloud PostgreSQL provider for the HIMS backend

## Context

The PRD selects PostgreSQL as the relational database technology and prefers cloud hosting, while leaving the provider and region open. The initial database foundation uses Node.js with the `pg` driver, explicit SQL migrations, and standard PostgreSQL schema objects. The project owner selected Neon PostgreSQL as the cloud database provider.

## Decision

Use Neon PostgreSQL for the cloud database. Keep the existing `pg` driver, schema, and SQL migration architecture. Configure the API with Neon's pooled endpoint through `DATABASE_URL`, and configure migrations with the direct endpoint through `DATABASE_MIGRATION_URL`. Require TLS for remote connections and store URLs only in backend environment configuration or a managed secret store.

The API pool is bounded per process. The current default is five connections, configurable from one to twenty through `DB_POOL_MAX`; deployment sizing must account for all service instances. The migration pool uses one direct connection because the migration runner uses a session-level PostgreSQL advisory lock. Neon project region, application hosting provider, backup targets, and restore operations remain subject to DEC-003 review; this ADR does not approve them.

## Rationale

- The decision follows the project owner's explicit provider choice.
- Neon provides a standard PostgreSQL connection interface compatible with the existing driver and SQL architecture.
- Keeping the existing driver, migration runner, and schema avoids an unnecessary ORM or schema rewrite.
- A separate direct URL for migrations avoids relying on session-level advisory locks through Neon's transaction pooler.

## Consequences

- Backend runtime must receive a TLS-enabled pooled `DATABASE_URL`; migrations require a direct `DATABASE_MIGRATION_URL`.
- Connection limits must be budgeted across all running backend instances, and runtime queries must not rely on session state when using the transaction pooler.
- Migration and integration tests must use a disposable non-production branch/database. A production branch must not be used for test migrations or rollbacks.
- Select a Neon project region only after qualified privacy/legal and operations review. Configure backups, retention, RPO, RTO, access controls, and a restore drill before production readiness is claimed.
- Existing application data, if any, must be inventoried and migrated through a separately reviewed plan with validation and rollback criteria. This decision does not authorize destructive migration or data deletion.
- No live Neon connectivity or migration result is established by this ADR.

## Alternatives considered

- **Unspecified PostgreSQL provider:** rejected because the project owner has selected Neon.
- **Self-managed PostgreSQL:** remains technically possible but adds infrastructure operations not needed for the stated provider choice.
- **Change ORM or driver:** rejected because no technical incompatibility has been demonstrated; direct PostgreSQL SQL and `pg` remain in place.

## References

- [PRD](../../PRD.md)
- [Technical specifications](../specifications/technical-specifications.md)
- [Operations and security specification](../specifications/operations-and-security.md)
- [Neon connection pooling documentation](https://neon.tech/docs/connect/connection-pooling)
- [Neon connection string documentation](https://neon.tech/docs/connect/connect-from-any-app)
