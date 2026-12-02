# HIMS Implementation Task Cards

These cards track implementation work and its verification. Do not treat a task as permission to skip the review gate in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md). Paths are expected locations from the reviewed architecture; adapt them to the existing scaffold. The database uses Neon PostgreSQL, the `pg` driver, and SQL migrations per [ADR-004](decisions/adr-004-neon-postgresql.md).

## M0 — Resolve Implementation Gates

### DEC-001 — Approve roles and permission matrix

- **Objective:** Define exactly what Super Admin, Hospital Admin, Doctor, Staff, and Patient may read and change.
- **Requirements addressed:** RBAC, least privilege, tenant isolation, Super Admin cannot view clinical records.
- **Dependencies:** None.
- **Files expected:** `docs/specifications/authorization-matrix.md`; update `docs/specifications/technical-specifications.md`.
- **Implementation steps:** List module actions; assign allowed roles; define patient self-access; separate platform administration from clinical data; review with product owner and hospital stakeholder.
- **Acceptance criteria:** Every API feature has an explicit read/create/update/delete or action rule; Super Admin has no patient-level clinical or patient-revealing report access; hospital roles are tenant-scoped.
- **Testing requirements:** Review with representative role scenarios; derive a permission test checklist for each endpoint family.
- **Potential risks:** Broad “Staff” permissions can expose health or billing data; role decisions made without hospital workflow input may need redesign.
- **Definition of done:** Matrix approved, linked from the technical specification, and ready to drive middleware and tests.

### DEC-002 — Specify module workflows and business rules

- **Objective:** Turn TBD module behavior into implementable fields, statuses, transitions, and validation rules.
- **Requirements addressed:** Appointments, OPD, IPD, records, lab, pharmacy, inventory, billing, reports, patient identity and consent.
- **Dependencies:** None; coordinate with `DEC-001`.
- **Files expected:** `docs/specifications/workflows.md`; update `PRD.md` and `docs/specifications/technical-specifications.md` where decisions change.
- **Implementation steps:** For each module, document actors, starting data, steps, outcomes, and exceptions; define appointment duration/cancellation/no-show rules; define patient profile and duplicate handling; specify clinical record visibility; define admission/lab/prescription/stock/invoice states and refund/adjustment policy; list MVP reports and fields.
- **Acceptance criteria:** Each MVP workflow has at least one normal path, invalid path, and role rule; no clinical or financial status must be guessed during coding.
- **Testing requirements:** Write example scenarios that can become acceptance and integration tests; product owner confirms expected outcomes.
- **Potential risks:** Overly broad workflows expand scope; unspecified clinical content can lead to unsafe or unusable forms.
- **Definition of done:** Workflow specification is approved and all conflicting or remaining decisions are labeled for later release.

### DEC-003 — Set operational, privacy, and launch targets

- **Objective:** Set minimum scale, availability, backup/recovery, privacy, deployment, and operational expectations.
- **Requirements addressed:** India target, cloud hosting, HTTPS, regular backups, applicable health-data/privacy review, production readiness.
- **Dependencies:** None.
- **Files expected:** `docs/specifications/operations-and-security.md`; update PRD and technical specification.
- **Implementation steps:** Select pilot hospital count and expected concurrent users; set uptime, response, backup frequency/retention and recovery targets; identify hosting region/provider constraints; assign qualified review of applicable India requirements; decide data retention/deletion and incident-response owners; document email provider choice or selection criteria.
- **Acceptance criteria:** Numeric targets or explicit launch-blocking TBDs are recorded; compliance review has a named owner and evidence requirement; hosting and email decisions have an owner.
- **Testing requirements:** Review targets against the proposed single-app/shared-database architecture; record a backup restore acceptance scenario.
- **Potential risks:** Legal or hospital-specific obligations may change storage, audit, retention, or access design; arbitrary targets may be costly.
- **Definition of done:** Product/operations owners approve documented targets and launch gates; do not claim legal compliance solely from this task.

## M1 — Application and Data Foundations

### FOUND-001 — Create the application workspace scaffold

- **Objective:** Establish the minimal frontend, backend, and test structure with reproducible local commands.
- **Requirements addressed:** React, Express, modular monolith, incremental development.
- **Dependencies:** `DEC-001`–`DEC-003` for settled project conventions; no domain feature dependency.
- **Files expected:** `package.json` or equivalent manifests; `src/frontend/app/`; `src/backend/app.js`; `tests/`; `.gitignore`; `README.md`.
- **Implementation steps:** Create only required workspace structure; select compatible React/Node versions; add scripts for development, build, and tests; document environment setup; avoid installing unneeded state, ORM, queue, or UI libraries.
- **Acceptance criteria:** A fresh checkout can install declared dependencies and start the minimal frontend and API using documented commands; no secrets are committed.
- **Testing requirements:** Verify install, frontend build, API startup, and smoke check. Establish a minimal test runner only if needed for the next task.
- **Potential risks:** Premature library choices create maintenance costs; frontend/backend package layout may complicate installation if overbuilt.
- **Definition of done:** Scaffold and setup instructions are reviewed and work in a clean environment.

### FOUND-002 — Add runtime configuration and health endpoints

- **Objective:** Load required configuration safely and expose non-sensitive liveness/readiness checks.
- **Requirements addressed:** Cloud deployment readiness, health checks, secret handling, safe operations.
- **Dependencies:** `FOUND-001`.
- **Files expected:** `src/backend/config/`; `src/backend/middleware/request-id.*`; `src/backend/routes/health.*`; `.env.example`; tests for configuration and health.
- **Implementation steps:** Validate required environment settings at startup; keep secrets out of source; attach request IDs; implement liveness and database readiness checks; return no credentials, SQL, or patient details.
- **Acceptance criteria:** Missing required configuration fails clearly at startup; liveness does not require database access; readiness indicates database availability without leaking connection details.
- **Testing requirements:** Unit tests for invalid/missing config and integration checks for live/ready status and safe response bodies.
- **Potential risks:** Health endpoint can leak infrastructure details; local and production configuration may diverge.
- **Definition of done:** Configuration contract is documented and endpoints are covered by automated checks.

### DB-001 — Add core hospital and account schema migrations

- **Status:** Complete. On 2026-12-02, the migration integration test applied and rolled back the core identity schema against the configured disposable test database, verifying account scope, hospital email uniqueness, patient-role/profile consistency, cross-hospital relationship rejection, and rollback. The cross-hospital assertion runs before creating the valid profile so it exercises the composite foreign key directly. `npm test` passed (16/16) and `npm run build` passed.

- **Objective:** Establish migration-managed tenant, account, role, and patient identity tables.
- **Requirements addressed:** Multiple hospitals, separate patient accounts per hospital, roles, platform-scoped Super Admin.
- **Dependencies:** `FOUND-001`, `DEC-001`, `DEC-002` for selected profile fields.
- **Files expected:** `src/backend/database/migrations/`; `src/backend/database/connection.*`; migration tests.
- **Implementation steps:** Create hospital and scoped account tables; model platform Super Admin accounts separately or with an explicit platform scope; add role/user-role relationships; add patient profile linked one-to-one to a hospital-scoped patient account; add uniqueness per hospital email and explicit foreign keys; define initial role/status checks.
- **Acceptance criteria:** Migrations apply and roll back in the chosen workflow; same email can exist at separate hospitals; duplicate email within one hospital is rejected; platform accounts cannot be mistaken for tenant accounts.
- **Testing requirements:** Database tests for migration lifecycle, constraints, and cross-hospital relationship rejection.
- **Potential risks:** Incorrect account scope makes identity and tenant boundaries difficult to change; profile fields may change after workflow review.
- **Definition of done:** Schema is documented, migration-tested, and approved before feature tables are added.

### DB-003 — Configure and verify Neon PostgreSQL connections

- **Status:** Complete. On 2026-12-02, the migration lifecycle test connected to the explicitly confirmed disposable, non-production test database, applied and rolled back the core identity migration, verified its tables were removed, and confirmed no migration remained applied. The test URL used a direct endpoint with `sslmode=verify-full`; its value is kept out of the repository. The database-enabled full suite (`node --env-file-if-exists=.env --test`) passed (16/16) and `npm run build` passed.
- **Objective:** Configure the API and migration runner for Neon without changing the `pg` driver, SQL migrations, or schema.
- **Requirements addressed:** Encrypted database connections, safe environment configuration, reliable health checks, controlled migrations.
- **Dependencies:** `FOUND-002`, `DB-001`, and ADR-004.
- **Files expected:** `src/backend/database/connection.js`; `src/backend/config/`; `src/backend/routes/health.js`; `.env.example`; `README.md`; connection and readiness tests.
- **Implementation steps:** Validate PostgreSQL URLs and TLS for remote hosts; use `DATABASE_URL` with Neon's pooled endpoint for application requests; use `DATABASE_MIGRATION_URL` with its direct endpoint for advisory-lock migrations; bound API pool size and connection timeouts; wire readiness to `SELECT 1`; document backend-only secret configuration and prohibit tests on production.
- **Acceptance criteria:** Invalid or insecure remote URLs fail before listening; Neon application URLs must use the pooled endpoint; application pool limits are validated; migration pool rejects a Neon `-pooler` endpoint; liveness remains independent of the database; readiness runs a query and reports no secrets or server details; migrations succeed on an explicitly disposable non-production Neon branch or compatible disposable PostgreSQL instance.
- **Testing requirements:** Unit tests cover URL validation, TLS, pool bounds, and direct-versus-pooled endpoint selection; health tests cover actual query wiring and safe failure; integration verification is recorded without using the production branch.
- **Potential risks:** An incorrect URL or instance budget can exhaust database connections; running migrations on a production branch can alter or remove schema objects.
- **Definition of done:** Automated checks pass, non-production connectivity and migration results are recorded, and operational instructions are reviewed. This task does not authorize production migration or deployment.

### DB-002 — Implement tenant-aware data access conventions

- **Status:** In progress. The tenant-context factory and shared patient data-access layer are implemented and unit-tested; the test suite passes (18 passed, 1 database integration test skipped because `HIMS_TEST_DATABASE_URL` was unset), and the frontend build passes. The disposable-database test includes cross-tenant read/write checks but was not executed in this verification. Remaining: verify session-derived scope at the first protected route and use this access pattern from the first protected feature before marking the task complete.
- **Objective:** Provide shared, reviewable patterns that make hospital scope mandatory for tenant queries.
- **Requirements addressed:** Hospital data isolation across every module; composite relationship constraints.
- **Dependencies:** `DB-001`, `FOUND-002`, `DB-003`.
- **Files expected:** `src/backend/database/tenant-context.*`; `src/backend/shared/data-access.*`; database tests; `docs/specifications/technical-specifications.md` updates if needed.
- **Implementation steps:** Define authenticated tenant context; require tenant scope in feature data-access calls; add composite keys/foreign keys for tenant-owned relationships; index foreign keys and planned tenant lookups; decide whether PostgreSQL row-level security is in MVP after a security review.
- **Acceptance criteria:** A tenant query cannot execute without explicit scope; cross-tenant foreign-key associations fail; no client-provided hospital ID silently overrides session scope.
- **Testing requirements:** Automated tests prove tenant A cannot read/write tenant B test fixtures through the shared access layer; test missing scope fails closed.
- **Potential risks:** A bypass path in future feature code can expose data; optional RLS decision may require connection transaction handling.
- **Definition of done:** Tenant access pattern is documented, enforced by tests, and used by the first protected feature.

## M2 — Identity, Authorization, and Audit

### AUTH-001 — Implement secure sessions and authentication endpoints

- **Objective:** Support sign-in, sign-out, current-session lookup, and revocation.
- **Requirements addressed:** Secure sign-in, hospital-scoped staff/patient accounts, platform Super Admin scope.
- **Dependencies:** `DB-002`, `FOUND-002`, `DEC-001`.
- **Files expected:** `src/backend/features/auth/`; session migration under `src/backend/database/migrations/`; auth integration tests.
- **Implementation steps:** Implement password hashing using the approved implementation choice; create server-managed PostgreSQL sessions; set secure HTTP-only cookies; rotate/revoke sessions; implement sign-in/sign-out/current-user endpoints; apply generic credential errors, CSRF defense, and rate limits.
- **Acceptance criteria:** Valid users receive correct scoped sessions; invalid credentials reveal no account existence; logout/revocation prevents reuse; cookies have required flags in production configuration.
- **Testing requirements:** Tests for patient/staff/platform account scope, session expiry/revocation, CSRF rejection, rate limiting, and no sensitive response fields.
- **Potential risks:** Cookie and CORS settings can break local or production sessions; password policy and hashing parameters are security-sensitive.
- **Definition of done:** Auth endpoints pass security-focused integration checks and their session lifecycle is documented.

### AUTH-002 — Build signup, sign-in, and password recovery screens

- **Objective:** Let patients self-register and users manage account access from the browser.
- **Requirements addressed:** Immediate patient access after signup, email/password sign-in, email reset links.
- **Dependencies:** `AUTH-001`, `UI-001`, `DEC-003` email provider decision.
- **Files expected:** `src/frontend/features/auth/`; frontend auth tests; `.env.example` updates for public app URL if needed.
- **Implementation steps:** Build signup with hospital context; sign-in; generic password reset request; reset-token form; call API through shared client; handle pending/success/error states; clear local session data at sign-out.
- **Acceptance criteria:** A new patient can sign up and immediately use the returned session; reset request does not expose whether an email exists; reset completion signs out/revokes old sessions as specified.
- **Testing requirements:** UI tests for valid/invalid forms, session state, reset states, and no password/token leakage in rendered errors or storage.
- **Potential risks:** Email delivery delays can confuse users; signup hospital selection and email provider depend on earlier decisions.
- **Definition of done:** Complete browser auth journey works against the API and passes automated tests.

### AUTH-003 — Enforce authorization and hospital scope on API routes

- **Objective:** Apply role/action and tenant checks consistently before feature handlers run.
- **Requirements addressed:** RBAC, patient own-record access, hospital isolation, Super Admin clinical-data restriction.
- **Dependencies:** `AUTH-001`, `DB-002`, `DEC-001`.
- **Files expected:** `src/backend/middleware/authenticate.*`; `src/backend/middleware/authorize.*`; `src/backend/features/auth/policies.*`; policy tests.
- **Implementation steps:** Add authenticated principal with account, role, and scope; define reusable action policies; enforce ownership checks for patient resources; ensure Super Admin routes are limited to platform configuration; default-deny unlisted operations.
- **Acceptance criteria:** Every protected route declares a policy; unauthorized operations return safe errors; Hospital Admin, Doctor, Staff, Patient, and Super Admin behavior matches approved matrix.
- **Testing requirements:** Table-driven policy tests and cross-tenant API tests for representative read and write requests in each role.
- **Potential risks:** Route omissions or inconsistent ownership checks create privacy exposure; overly broad role definitions are hard to audit.
- **Definition of done:** Route registration rejects unprotected feature routes in review/tests, and permission tests cover the approved matrix.

### AUD-001 — Add append-only audit events

- **Objective:** Record security and sensitive business actions without copying clinical content into logs.
- **Requirements addressed:** Auditability of authentication, role changes, clinical changes, payments, and Super Admin hospital administration.
- **Dependencies:** `DB-002`, `AUTH-001`, `DEC-003` retention decision.
- **Files expected:** `src/backend/database/migrations/*audit*`; `src/backend/shared/audit.*`; audit tests.
- **Implementation steps:** Add audit schema; capture actor, tenant, action, target, request ID, timestamp, and minimal metadata; restrict mutation access; call audit writer from approved sensitive service operations.
- **Acceptance criteria:** Required actions emit one event after successful commit; failed transactions do not create misleading success events; ordinary users cannot edit audit history.
- **Testing requirements:** Integration tests for sign-in/security events, role changes, clinical writes, payments, and hospital changes; verify no passwords/reset tokens/clinical bodies are included.
- **Potential risks:** Missing event coverage reduces usefulness; excessive event data creates additional sensitive data and storage cost.
- **Definition of done:** Audit event contract and covered action list are documented and tested.

## M3 — Shared UI and Administration

### UI-001 — Build shared frontend shell and API client

- **Objective:** Establish shared routes, navigation, session context, API calls, and common loading/error patterns.
- **Requirements addressed:** Responsive role-specific web UI, server-authoritative data, no unnecessary state library.
- **Dependencies:** `FOUND-001`, `AUTH-001` API contract.
- **Files expected:** `src/frontend/app/`; `src/frontend/shared/api/`; `src/frontend/shared/session/`; shared UI tests.
- **Implementation steps:** Add route shell; add a small fetch wrapper for cookies, JSON, request IDs, and error mapping; provide session context; add responsive layouts and accessible form primitives; keep filters in URL where useful.
- **Acceptance criteria:** Protected routes show safe loading/unauthenticated states; API errors render consistently; credentials and patient data are not persisted in browser storage.
- **Testing requirements:** Component tests for route guards, API errors, session expiry, keyboard navigation, and responsive behavior at agreed breakpoints.
- **Potential risks:** Over-general shared UI can slow feature work; frontend route guards may be mistaken for security enforcement.
- **Definition of done:** Shared shell is usable by feature screens and documents that backend authorization remains authoritative.

### ADMIN-001 — Implement hospital and staff administration

- **Objective:** Allow Super Admin to manage hospitals and Hospital Admin to manage users/roles within their own hospital.
- **Requirements addressed:** Platform hospital setup, hospital user administration, tenant boundaries.
- **Dependencies:** `AUTH-003`, `AUD-001`, `UI-001`, `DEC-001`.
- **Files expected:** `src/backend/features/hospitals/`; `src/backend/features/users/`; `src/frontend/features/hospitals/`; `src/frontend/features/users/`; related tests/migrations.
- **Implementation steps:** Implement hospital create/update/activation; implement staff creation/invitation and role assignment; scope admin actions to current hospital; keep Super Admin screens limited to hospital configuration; audit sensitive changes.
- **Acceptance criteria:** Super Admin can administer hospital metadata but cannot call clinical endpoints; Hospital Admin cannot list or change another hospital's users; role assignment follows approved matrix.
- **Testing requirements:** API/UI tests for permitted and denied actions across two hospitals; audit event assertions.
- **Potential risks:** Staff invitation requires reliable email behavior; deactivation and role changes must revoke or update existing sessions.
- **Definition of done:** Hospital setup and staff administration work end-to-end with cross-tenant denial tests.

### PAT-001 — Implement patient profile management

- **Objective:** Let patients view their own hospital profile and authorized staff manage profiles.
- **Requirements addressed:** Patient management and separate patient account per hospital.
- **Dependencies:** `AUTH-003`, `DB-001`, `UI-001`, `DEC-002` profile fields.
- **Files expected:** `src/backend/features/patients/`; `src/frontend/features/patients/`; profile migrations if required; tests.
- **Implementation steps:** Implement scoped profile endpoints; apply approved identity fields and duplicate rules; create staff patient search/list with allowlisted filters; support patient self-view/edit only for approved fields.
- **Acceptance criteria:** Patient sees only their own profile at the active hospital; hospital staff can manage only their tenant; same person can have distinct accounts at two hospitals.
- **Testing requirements:** API tests for ownership, cross-hospital denial, duplicate handling, field validation, and UI tests for profile states.
- **Potential risks:** Duplicate patient handling may create fragmented records; collecting unnecessary identity data increases privacy risk.
- **Definition of done:** Patient and staff profile workflows satisfy approved field and access rules.

## M4 — Appointments and Clinical Care

### APT-001 — Implement doctor availability and appointment API

- **Objective:** Let hospital users manage availability and patients reserve, cancel, or reschedule a slot.
- **Requirements addressed:** Patient appointment booking and hospital-managed doctor availability.
- **Dependencies:** `PAT-001`, `AUTH-003`, `DB-002`, `DEC-002` appointment rules.
- **Files expected:** `src/backend/features/appointments/`; appointment/availability migrations; API integration tests.
- **Implementation steps:** Add availability endpoints; expose patient-safe doctor/slot search; create booking transaction with conflict protection; implement approved cancel/reschedule transitions; audit relevant changes.
- **Acceptance criteria:** Only available slots can be booked; concurrent requests cannot double-book a doctor; patients change only their appointments; hospital staff see only tenant appointments.
- **Testing requirements:** Tests for slot conflicts under concurrent booking, timezone boundaries, invalid transitions, role checks, and cross-tenant access.
- **Potential risks:** Time-zone and cancellation rules are not defined until `DEC-002`; concurrency bugs can create operational conflicts.
- **Definition of done:** Appointment API passes workflow, conflict, and tenant isolation tests.

### APT-002 — Build patient and staff appointment screens

- **Objective:** Provide the browser flows for finding availability and managing bookings.
- **Requirements addressed:** Patient booking, cancellation, rescheduling; hospital appointment operations.
- **Dependencies:** `APT-001`, `UI-001`.
- **Files expected:** `src/frontend/features/appointments/`; appointment UI tests.
- **Implementation steps:** Add doctor/slot search; show available times in hospital timezone; build booking confirmation; add patient appointment list and cancel/reschedule actions; add staff schedule/appointment views per permissions.
- **Acceptance criteria:** User can complete all allowed appointment actions; stale/conflicting slot response is explained and refreshes availability; controls match approved role matrix.
- **Testing requirements:** UI tests for date selection, timezone display, conflict/empty/loading states, and role-aware actions; end-to-end patient booking scenario.
- **Potential risks:** Confusing timezone display or stale availability can lead to missed appointments.
- **Definition of done:** Patient and staff appointment journeys work against the API and pass tests.

### OPD-001 — Implement OPD encounters and patient records API

- **Objective:** Let authorized clinicians create outpatient encounters and patient-visible records.
- **Requirements addressed:** OPD management; patient can view records once added.
- **Dependencies:** `PAT-001`, `AUTH-003`, `AUD-001`, `DEC-002` clinical fields and visibility rules.
- **Files expected:** `src/backend/features/clinical-records/`; encounter/record migrations; API tests.
- **Implementation steps:** Add encounter and record services; validate patient/author share hospital; implement record visibility rule; write audit events; return patient-safe record fields only.
- **Acceptance criteria:** Authorized clinician can create the approved OPD record; patient can read it immediately after successful creation; other hospitals and Super Admin cannot read clinical details.
- **Testing requirements:** API tests for role access, patient ownership, visibility, tenant isolation, validation, and audit event creation.
- **Potential risks:** Clinical fields or drafts are not fully defined; premature schema choices can be harmful or costly to migrate.
- **Definition of done:** Approved OPD record workflow is complete and protected by automated isolation tests.

### OPD-002 — Build OPD and patient record screens

- **Objective:** Provide staff encounter entry and patient record viewing.
- **Requirements addressed:** OPD workflow, patient access to hospital-added records.
- **Dependencies:** `OPD-001`, `UI-001`.
- **Files expected:** `src/frontend/features/clinical-records/`; tests for clinical forms and patient record list.
- **Implementation steps:** Build patient lookup within tenant; add encounter/record form based on approved fields; show save status; build patient read-only record list/detail; handle empty/error/loading states.
- **Acceptance criteria:** Form fields and visibility match approved workflow; patient record views are read-only unless explicit edit rights are approved; no clinical data is retained in browser storage.
- **Testing requirements:** UI tests for role-specific rendering, required fields, errors, and patient view; end-to-end create-then-view scenario.
- **Potential risks:** Incomplete validation or confusing clinical forms can affect care records.
- **Definition of done:** Staff creation and patient viewing journeys pass tests using two hospital fixtures.

### IPD-001 — Implement inpatient admission workflow

- **Objective:** Create, view, and update approved inpatient admission states.
- **Requirements addressed:** IPD and admission management.
- **Dependencies:** `PAT-001`, `AUTH-003`, `AUD-001`, `DEC-002` admission workflow.
- **Files expected:** `src/backend/features/admissions/`; admission migrations; `src/frontend/features/admissions/`; API/UI tests.
- **Implementation steps:** Implement admission fields and allowed transitions; validate patient and staff tenant; build admission list/detail/forms; audit state changes.
- **Acceptance criteria:** Authorized hospital users can complete approved admission workflow; illegal transitions and cross-tenant access are rejected; patient-visible fields follow approved record rules.
- **Testing requirements:** API tests for transitions and isolation; UI tests for forms and status changes; end-to-end admission scenario.
- **Potential risks:** Transfer/discharge requirements are TBD; unclear workflow can expand scope.
- **Definition of done:** Approved IPD workflow works end-to-end and all state transitions are tested.

## M5 — Laboratory, Inventory, and Pharmacy

### LAB-001 — Implement laboratory orders and results

- **Objective:** Let authorized users request tests and record patient results.
- **Requirements addressed:** Laboratory management and patient record access.
- **Dependencies:** `OPD-001`, `AUTH-003`, `AUD-001`, `DEC-002` lab states and fields.
- **Files expected:** `src/backend/features/laboratory/`; lab migrations; `src/frontend/features/laboratory/`; tests.
- **Implementation steps:** Implement approved order/result states; validate same-hospital patient and author; add lab staff list/detail/result entry; expose results through patient records when saved; audit sensitive changes.
- **Acceptance criteria:** Lab staff complete approved workflow; patient sees released/added results per confirmed visibility rule; cross-tenant and unauthorized access fail.
- **Testing requirements:** API/UI tests for state transitions, result validation, role/tenant access, patient visibility, and audit.
- **Potential risks:** Result units/reference ranges and release rules need clinical review; avoid implying unsupported interpretation.
- **Definition of done:** Lab workflow is end-to-end and covered by tenant and visibility tests.

### INV-001 — Implement inventory catalogue and stock movements

- **Objective:** Track hospital stock items and auditable receipts/issues/adjustments.
- **Requirements addressed:** Inventory management and pharmacy stock foundation.
- **Dependencies:** `ADMIN-001`, `AUTH-003`, `DB-002`, `DEC-002` stock rules.
- **Files expected:** `src/backend/features/inventory/`; inventory migrations; `src/frontend/features/inventory/`; tests.
- **Implementation steps:** Add item catalogue; record stock movement events; update/derive balances transactionally; validate nonnegative quantity and approved adjustment permissions; build staff list and movement forms.
- **Acceptance criteria:** Stock totals reconcile to movements; invalid negative stock is prevented under approved rules; items and movements are tenant-scoped.
- **Testing requirements:** Database/API tests for transaction rollback, concurrent movement, quantity constraints, auditability, and cross-tenant denial; UI tests for forms.
- **Potential risks:** Units, batch/expiry tracking, and stock adjustment policy are not specified; do not build advanced warehouse behavior unless approved.
- **Definition of done:** Minimum agreed stock flow is usable and movement history explains current quantity.

### PHARM-001 — Implement prescriptions and pharmacy dispensing

- **Objective:** Manage approved prescriptions and record dispensing while updating stock.
- **Requirements addressed:** Pharmacy management and inventory integration.
- **Dependencies:** `INV-001`, `OPD-001`, `AUTH-003`, `AUD-001`, `DEC-002` dispensing rules.
- **Files expected:** `src/backend/features/pharmacy/`; prescription migrations; `src/frontend/features/pharmacy/`; tests.
- **Implementation steps:** Add medicine catalogue use; create authorized prescription; implement dispensing state; commit dispensing and stock movement together; expose appropriate patient record; audit changes.
- **Acceptance criteria:** Only authorized roles prescribe/dispense; stock and dispensing records stay consistent on success or rollback; records remain tenant-scoped.
- **Testing requirements:** Transaction integration tests, prescription and quantity validation, role and tenant checks, audit tests, and UI workflow tests.
- **Potential risks:** Dose, refill, substitution, controlled medicine, and partial fill rules require stakeholder decisions; scope to approved MVP rules.
- **Definition of done:** Approved prescription-to-dispensing workflow passes end-to-end and consistency tests.

## M6 — Billing and Reporting

### BILL-001 — Implement invoices and in-person payment recording

- **Objective:** Create patient invoices and record payments collected at the hospital.
- **Requirements addressed:** Billing, payment records, patient ability to review payments; no online payment processing.
- **Dependencies:** `PAT-001`, `AUTH-003`, `AUD-001`, `DEC-002` billing/refund rules.
- **Files expected:** `src/backend/features/billing/`; invoice/payment migrations; `src/frontend/features/billing/`; tests.
- **Implementation steps:** Add invoice and line item creation; store INR in integer paise; record payment method/reference according to approved fields; compute outstanding amount transactionally; expose patient-owned invoice/payment summaries; audit financial changes.
- **Acceptance criteria:** No card or bank credential collection; payment cannot exceed allowed balance unless approved rules permit; totals are reproducible from line items/payments; tenant and patient ownership are enforced.
- **Testing requirements:** Tests for amount arithmetic, rounding, duplicate payment submission, transaction rollback, authorization, and patient visibility.
- **Potential risks:** Taxes, refunds, discounts, partial payments, and receipt numbering need decisions; financial record changes require traceability.
- **Definition of done:** Staff can create bill and record in-person payment; patient can view own result; all calculation/security tests pass.

### DASH-001 — Implement authorized dashboards and reports

- **Objective:** Provide operational summaries from the shared database without exposing data outside role scope.
- **Requirements addressed:** Dashboard, reports and analytics.
- **Dependencies:** Relevant feature tasks (`APT-001`, `OPD-001`, `IPD-001`, `LAB-001`, `PHARM-001`, `BILL-001`), `DEC-001` report definitions.
- **Files expected:** `src/backend/features/reports/`; `src/frontend/features/dashboards/`; `src/frontend/features/reports/`; tests.
- **Implementation steps:** Implement only approved report definitions; apply hospital scope to every aggregation; exclude clinical detail from Super Admin views; build summary cards and report filters; paginate larger result sets.
- **Acceptance criteria:** Each report has an owner, definition, and permission; hospital data is isolated; Super Admin gets only approved platform configuration/operational metadata and no patient-revealing clinical outputs.
- **Testing requirements:** Fixture-based aggregate correctness tests, role/tenant isolation tests, and UI tests for empty/error/filter states.
- **Potential risks:** Undefined analytics can grow into a data warehouse project; aggregated information can still reveal a patient in a small cohort.
- **Definition of done:** Approved MVP reports match documented examples and pass data-scope tests.

## M7 — Production Readiness

### OPS-001 — Prepare cloud deployment, HTTPS, secrets, and backups

- **Objective:** Provide repeatable deployment configuration and documented encrypted backup/restore operations.
- **Requirements addressed:** Cloud hosting preference, HTTPS, secret management, regular backups, health monitoring.
- **Dependencies:** `FOUND-002`, `DEC-003`; can start before feature completion.
- **Files expected:** `deploy/` or selected platform configuration; `.env.example`; `docs/operations/deployment.md`; `docs/operations/backup-restore.md`.
- **Implementation steps:** Choose hosting based on approved target; configure HTTPS and secure headers; store secrets outside source; configure database backups and retention; document restore steps; expose health checks to deployment platform.
- **Neon-specific steps:** Store `DATABASE_URL` and `DATABASE_MIGRATION_URL` only as backend secrets; use pooled URL for runtime and direct URL for migrations; retain the approved Neon project region only after DEC-003 review; document provider backup/PITR settings and a tested restore procedure against approved recovery targets.
- **Acceptance criteria:** Deployment is repeatable; TLS is required; secrets are not committed; a backup restore meets approved recovery targets; health checks reveal no sensitive details.
- **Testing requirements:** Deployment smoke test, HTTPS/header check, backup restore drill, and configuration secret scan.
- **Potential risks:** Provider limits may conflict with target region or privacy review; backups can be unusable until restore is tested.
- **Definition of done:** Operational docs, deployment configuration, and restore evidence are reviewed and approved.

### QA-001 — Complete cross-feature, tenant, and security verification

- **Objective:** Verify the MVP as an integrated system across two or more hospitals and all roles.
- **Requirements addressed:** Complete multi-hospital workflows, privacy, security, acceptance criteria.
- **Dependencies:** All feature tasks through `DASH-001`; test work should begin earlier and be maintained continuously.
- **Files expected:** `tests/integration/`; `tests/e2e/`; `docs/testing/`; CI test configuration if selected.
- **Implementation steps:** Build two-hospital fixtures; execute patient signup/appointment/records/payment path; execute hospital clinical/operational path; test Super Admin boundaries; add security regressions and end-to-end smoke path; document manual checks that cannot be automated.
- **Acceptance criteria:** No cross-hospital read/write is possible through tested API/UI paths; all approved MVP workflows complete; failures have actionable diagnostics and do not expose PHI.
- **Testing requirements:** Unit, API/database integration, browser end-to-end, permission matrix, session/CSRF/rate-limit, and backup restore checks defined in the technical spec.
- **Potential risks:** Large end-to-end suites can become flaky; passing tests do not replace India-specific compliance review or clinical validation.
- **Definition of done:** Required checks pass in the agreed environment and defects blocking release are resolved or formally deferred.

### REL-001 — Run production readiness review and approve release

- **Objective:** Make an explicit go/no-go decision for the pilot release.
- **Requirements addressed:** Success across multiple hospitals, approved NFRs, security, recovery, operational readiness.
- **Dependencies:** `OPS-001`, `QA-001`, `DEC-003`.
- **Files expected:** `docs/operations/release-checklist.md`; release notes; links to test and restore evidence.
- **Implementation steps:** Review acceptance criteria and unresolved items; confirm owner for support/incidents; review security and privacy findings; confirm backup restore, access review, deployment rollback, and monitoring; record go/no-go and pilot scope.
- **Acceptance criteria:** All launch-blocking items are closed; open risks have named owner and approval; pilot hospitals and success measures are recorded.
- **Testing requirements:** Verify CI results, production-like smoke test, access controls, backup restore evidence, and rollback rehearsal.
- **Potential risks:** Launching with unresolved clinical workflow or regulatory requirements creates safety, privacy, and compliance risk.
- **Definition of done:** Authorized stakeholders approve release readiness in writing; this task does not itself deploy or expand the pilot.

## Cross-Cutting Task Rules

- Every feature task adds or updates focused automated tests in its own change; `QA-001` is not a substitute for feature tests.
- Database migrations must be reviewed for tenant scope, foreign keys, constraints, and rollback impact before merge.
- Do not put real patient information in development fixtures, screenshots, logs, or test reports.
- If a task discovers a new product rule, pause only that dependent behavior, record the question in the relevant decision document, and continue unrelated work.
- Keep pull requests limited to one task card where practical; include the task ID and acceptance evidence in the description.
