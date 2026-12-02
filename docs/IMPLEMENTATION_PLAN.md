# HIMS Implementation Plan

## Purpose

This roadmap breaks the approved PRD, technical specifications, and reviewed architecture into small increments. It plans a React web application, an Express modular monolith, and a shared Neon PostgreSQL database with hospital-scoped records. Database provider and connection conventions are recorded in [ADR-004](decisions/adr-004-neon-postgresql.md). Implementation is underway on `feature/db-001-core-schema-migrations`; task status is tracked in [TASKS.md](TASKS.md).

The repository now has the React/Express workspace, package manifests, Node test runner, runtime health checks, and an initial PostgreSQL schema migration. `DB-001` and `DB-003` track the remaining database verification; expected paths in older cards should be read against the existing scaffold.

## Delivery Principles

- Deliver one working, testable feature slice at a time.
- Keep the API responsible for authentication, role checks, and hospital scope; frontend visibility is not a security boundary.
- Add and test tenant scoping with each feature, rather than postponing isolation checks until the end.
- Use database migrations for schema changes and transactions for related writes.
- Do not add microservices, a message broker, Redis, a reporting warehouse, native apps, online payments, or external clinical integrations for this MVP.
- Do not implement unclear clinical, financial, or operational behavior by guessing. Resolve the related decision task first.
- Each task is complete only when its acceptance criteria and tests pass, documentation is updated where needed, and the change is reviewable in isolation.

## Milestones

### M0 — Resolve implementation gates

Complete `DEC-001` through `DEC-003`. The PRD leaves role permissions, module workflows, and production targets open. This milestone records decisions and acceptance rules so implementation does not invent access to patient data, clinical states, money handling, or regulatory obligations.

### M1 — Establish application and data foundations

Complete `FOUND-001`, `FOUND-002`, `DB-001`, `DB-003`, and `DB-002`. The result is a runnable React/Express application with Neon-compatible connection configuration, PostgreSQL migrations, database-backed readiness, and enforced hospital-scoped persistence patterns. `DB-001` and `DB-003` remain in progress until the configured non-production database verification is recorded.

### M2 — Identity, authorization, and audit

Complete `AUTH-001`, `AUTH-002`, `AUTH-003`, and `AUD-001`. The result is hospital-scoped patient/staff access, platform-scoped Super Admin access, secure sessions, account recovery, and audit events.

### M3 — Shared UI and hospital/patient administration

Complete `UI-001`, `ADMIN-001`, and `PAT-001`. This adds shared browser conventions, hospital configuration, staff accounts, and patient profiles.

### M4 — Appointments and clinical records

Complete `APT-001`, `APT-002`, `OPD-001`, `OPD-002`, and `IPD-001`. Patient booking and hospital-managed care workflows become usable end to end.

### M5 — Laboratory, inventory, and pharmacy

Complete `LAB-001`, `INV-001`, and `PHARM-001`. Deliver each operational feature with tenant isolation and any related stock movement in the same transaction.

### M6 — Billing and reporting

Complete `BILL-001` and `DASH-001`. Support in-hospital payment recording and authorized operational views.

### M7 — Production readiness

Complete `OPS-001`, `QA-001`, and `REL-001`. Configure deployment and backups, run cross-feature and security verification, and document release readiness. Production rollout is a separate decision after review.

## Dependency Order

```mermaid
flowchart TD
  DEC[DEC-001 to DEC-003: decide open rules]
  F1[FOUND-001: scaffold]
  F2[FOUND-002: runtime foundation]
  DB1[DB-001: core schema]
  DB3[DB-003: Neon connection/config verification]
  DB2[DB-002: tenant data access]
  AUTH[AUTH-001 to AUTH-003 and AUD-001]
  UI[UI-001: shared frontend]
  ADMIN[ADMIN-001 and PAT-001]
  APT[APT-001 API] --> APTUI[APT-002 UI]
  OPD[OPD-001 API] --> OPDUI[OPD-002 UI]
  IPD[IPD-001]
  LAB[LAB-001]
  INV[INV-001] --> PHARM[PHARM-001]
  BILL[BILL-001]
  REPORT[DASH-001]
  OPS[OPS-001]
  QA[QA-001]
  REL[REL-001]

  DEC --> F1 --> F2 --> DB1 --> DB3 --> DB2 --> AUTH
  AUTH --> UI
  UI --> ADMIN
  ADMIN --> APT
  ADMIN --> OPD
  ADMIN --> IPD
  DB2 --> INV
  OPD --> LAB
  OPD --> PHARM
  ADMIN --> BILL
  APTUI --> REPORT
  OPDUI --> REPORT
  IPD --> REPORT
  LAB --> REPORT
  PHARM --> REPORT
  BILL --> REPORT
  F2 --> OPS
  REPORT --> QA
  OPS --> REL
  QA --> REL
```

## Safe Parallel Work

Tasks may be parallelized only after their dependencies are complete and their interfaces are agreed.

- In M0, `DEC-001`, `DEC-002`, and `DEC-003` can be prepared in parallel, then reviewed together.
- In M1, frontend scaffold work (`FOUND-001`) and database schema planning (`DB-001`) can proceed in parallel after M0 if they coordinate shared names and scripts. `FOUND-002` depends on the scaffold; `DB-002` depends on schema.
- In M2, `AUD-001` can proceed alongside authentication after the audit table/interface is agreed. Auth UI (`AUTH-002`) requires `UI-001`; backend authorization rules (`AUTH-003`) depend on `AUTH-001` and `DEC-001`.
- After `ADMIN-001` and `PAT-001`, appointment, OPD, IPD, and billing feature slices can be developed in parallel by separate agents/branches, provided each owns its feature folder and migration files are reviewed for conflicts. Do not parallel-edit shared database migrations or authorization policy files.
- `INV-001` and `OPD-001` can proceed in parallel; `PHARM-001` waits for inventory and prescription decisions. `LAB-001` depends on the clinical record conventions.
- `OPS-001` can begin after the runtime foundation; final settings depend on `DEC-003`. `QA-001` should start early with test scaffolding, then expand as feature slices land.

## Sequential Work and Gates

- Do not build protected feature endpoints before `AUTH-003` defines server-side tenant and role enforcement.
- Do not implement each module's statuses or financial rules before its relevant outcomes are captured in `DEC-002`.
- Do not expose patient records, dashboards, or reports until their role scope and Super Admin restrictions are covered by tests.
- Do not call the application production-ready until a backup restore is demonstrated and the security/regulatory review gate in `REL-001` is documented.
- Do not verify by running migrations against the production Neon branch. Use a dedicated disposable branch/database and retain the result; do not claim Neon connectivity until a real non-production connection succeeds.

## Definition of Project Completion

The MVP is ready for release review when all task cards are done, every major workflow works for at least two isolated hospital tenants, patients can use self-service signup and appointment/record/payment views, hospital users can complete the agreed operational workflows, and the security, backup, and release checks pass. Numeric targets (scale, uptime, recovery point/time, and pilot size) must be approved in `DEC-003` before a production claim is made.

## Task Catalog

Detailed objectives, file expectations, implementation steps, acceptance criteria, testing requirements, risks, and definitions of done are in [TASKS.md](TASKS.md).
