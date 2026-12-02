# HIMS Technical Specifications

**Status:** Initial specification based on the approved PRD and follow-up decisions. Product requirements and proposed implementation choices are separated below. Detailed clinical and operational workflows remain subject to domain review.

**Operations status:** DEC-003 is documented for product, operations, and qualified legal review in [operations-and-security.md](operations-and-security.md). Vaibhav is assigned as Product Owner and Operations Owner. Neon is selected for the database; application hosting, project region, targets, and unassigned specialist roles remain launch blockers. No legal compliance or production-readiness claim is made.

**Authorization status:** DEC-001 is complete. The [authorization matrix](authorization-matrix.md) records the product owner approved deny-by-default baseline. Review module-specific role grants with hospital stakeholders before adding them.

**Workflow status:** The DEC-002 [workflow specification](workflows.md) is approved as the workflow baseline. Proposed and TBD rules require explicit approval or deferral before implementation.

## 1. Confirmed Requirements and Proposed Technical Decisions

### Confirmed requirements

- Web application for multiple hospitals, using React, Node.js/Express, and PostgreSQL as preferred technologies.
- Hospital data is isolated. Each patient has a separate account at each hospital.
- Roles include Super Admin, Hospital Admin, Doctor, Staff, and Patient.
- Super Admin manages hospitals and platform configuration but cannot view clinical records.
- Patients self-register, gain access immediately, use email and password, book/cancel/reschedule available appointments, and view records after the hospital adds them.
- Password recovery uses email reset links. This requires an email delivery service.
- MVP payments are recorded as paid at the hospital. Online payment processing and other third-party system integrations are excluded.
- Security requirements include secure sign-in, role permissions, HTTPS, regular backups, and tenant data isolation.

### Proposed technical decisions

- Provide a versioned JSON REST API under `/api/v1`.
- Use a shared PostgreSQL database with `hospital_id` on all hospital-owned records. Enforce tenant scope in backend authorization and database relationships.
- Use Neon PostgreSQL as the cloud database provider. The backend uses the existing `pg` driver, explicit SQL migrations, and the schema in `src/backend/database/migrations/`; this decision does not add an ORM or change the schema. See [ADR-004](../decisions/adr-004-neon-postgresql.md).
- Configure `DATABASE_URL` with Neon's TLS-required pooled endpoint for API traffic and `DATABASE_MIGRATION_URL` with the direct endpoint for migrations. Neon's pooler uses transaction mode; the migration runner's session advisory lock therefore requires a direct connection. Preserve the connection string's `channel_binding=require` option when present; the `pg` client enables its SCRAM channel-binding support for such URLs when the server offers it. Local loopback PostgreSQL may be used for development. URLs are backend secrets and must not be exposed to frontend code.
- Configure the `pg` application pool with a bounded per-process maximum (`DB_POOL_MAX`, default 5, allowed 1–20), idle timeout, connection timeout, and keepalive. Budget the aggregate maximum across deployment instances. The migration pool has a single connection. Use `sslmode=verify-full` for remote connections and reject weaker TLS modes.
- Validate required database configuration before the API listens. Readiness performs a bounded `SELECT 1` against the application pool and reports only availability; liveness does not access the database. A successful health response is evidence only for that running process and environment.
- Apply ordered SQL migrations through the backend `db:migrate up` command using the direct migration URL. Treat `down` scripts as destructive schema operations. Test migrations only against a disposable database; production backup, restore, and rollout decisions remain under DEC-003/OPS-001 and require their own approval.
- Use server-managed sessions in secure, HTTP-only cookies. Store session records in PostgreSQL; do not store authentication tokens or patient data in browser local storage.
- Store money as integer paise with currency `INR`; store timestamps as `TIMESTAMPTZ` and display using the hospital's configured time zone (default `Asia/Kolkata`).
- Use database transactions for operations that must update related records together, including appointment slot reservation, invoice/payment recording, and stock movements.
- Use PostgreSQL identity `BIGINT` primary keys, explicit foreign keys, `CHECK` constraints for states, and indexes for tenant-scoped lookups. Keep tenant identifiers in composite unique and foreign-key constraints where needed to prevent cross-hospital relationships.
- API and schema choices below are proposals; they do not imply an ORM, state-management package, or other dependency.

## 2. Frontend Responsibilities

- Provide responsive patient and hospital-staff experiences in the React web application.
- Provide signup, sign-in, sign-out, password recovery, appointment search/booking/change, patient record viewing, and the hospital workflows listed under API endpoints.
- Show navigation and actions according to the signed-in role and active hospital. UI checks improve usability only; the backend remains authoritative for access control.
- Validate forms for immediate feedback, display server validation and authorization errors clearly, and prevent duplicate submissions while a request is pending.
- Keep temporary form and view state in memory. Keep filters, pagination, and selected date in URL query parameters when useful. Do not persist clinical details or credentials in local storage.
- Treat API responses as the source of truth; refresh or invalidate affected data after mutations. Do not implement optimistic updates for clinical records, payments, or inventory until conflict behavior is defined.
- Use built-in React state and context for session and small shared UI state. Add no client-state library unless measured needs justify it.

## 3. Backend Responsibilities

- Implement Express routes, request validation, authentication middleware, role authorization, tenant scoping, and a centralized error handler.
- Derive the user's hospital scope from the authenticated session and membership. Never trust a client-supplied `hospitalId` for an authenticated hospital action without checking membership.
- Build tenant data-access context only from validated server-side authenticated hospital session state, and route hospital-owned reads and writes through the shared tenant data-access module. The module accepts only contexts issued by its factory, supplies `hospital_id` from that context in every statement, and rejects attempts to supply it as data. Never pass request body or query values as authenticated session state. Add tenant tables to its allowlist only as those tables are implemented. Existing patient-to-account relationships use a composite `(user_account_id, hospital_id)` foreign key to reject cross-hospital associations.
- PostgreSQL row-level security is not enabled for the MVP at this stage. Revisit it alongside a security review and a defined transaction/connection context strategy.
- For patient sign-up, accept a hospital identifier and create a hospital-scoped account only after verifying that the hospital is active. Email uniqueness is per hospital; the same email may be used for separate accounts at different hospitals.
- Enforce workflow invariants and access checks in services/database operations, not only in React.
- Use database transactions for multi-record changes, and return success only after the transaction commits.
- Write audit events for sign-in/security events and sensitive changes such as clinical record creation/update, payment recording, role changes, and administrative hospital changes. Audit records must include actor, hospital scope where applicable, action, target, timestamp, and request ID without copying unnecessary clinical content.
- Send password reset messages through the selected email provider. Never log passwords, reset tokens, session identifiers, or unnecessary health information.
- Provide liveness/readiness health endpoints without exposing configuration, database details, or patient data.

## 4. API Conventions and Endpoint Specifications

All endpoints use HTTPS and JSON (`Content-Type: application/json`) except health checks. Base path: `/api/v1`. IDs are opaque decimal strings in JSON to avoid JavaScript integer precision issues. Dates are ISO 8601; timestamps include an offset and are stored in UTC. List endpoints accept `limit` (default 25, maximum 100) and an opaque `cursor`; responses return `items` and `nextCursor`.

### Request/response examples

Patient signup request:

```json
{
  "hospitalId": "42",
  "email": "patient@example.in",
  "password": "example password",
  "givenName": "Asha",
  "familyName": "Rao"
}
```

Created response (`201`):

```json
{
  "data": {
    "id": "108",
    "hospitalId": "42",
    "email": "patient@example.in",
    "role": "patient"
  }
}
```

Appointment request:

```json
{
  "doctorId": "305",
  "startsAt": "2026-12-10T09:30:00+05:30",
  "reason": "Consultation"
}
```

Appointment response (`201`):

```json
{
  "data": {
    "id": "9001",
    "doctorId": "305",
    "startsAt": "2026-12-10T04:00:00Z",
    "status": "booked"
  }
}
```

### Endpoint catalogue

All endpoints except signup, sign-in, password reset request, and health checks require an authenticated session unless specified otherwise. Every hospital-scoped operation checks tenant membership and role.

| Method and path | Purpose | Access |
|---|---|---|
| `POST /auth/patient-signups` | Create patient account for active hospital; sign in immediately | Public; hospital identifier required |
| `POST /auth/sessions` | Sign in with hospital, email, password | Public |
| `DELETE /auth/sessions/current` | End current session | Authenticated |
| `GET /auth/me` | Return account, role, and hospital scope | Authenticated |
| `POST /auth/password-reset-requests` | Request reset email; always return generic accepted response | Public |
| `POST /auth/password-resets` | Redeem single-use reset token and set password | Public with valid token |
| `GET /hospitals` | List/configure platform hospitals | Super Admin |
| `POST /hospitals`, `PATCH /hospitals/{id}` | Create/update hospital configuration | Super Admin; no clinical data |
| `GET /users`, `POST /users/invitations`, `PATCH /users/{id}/roles` | Manage hospital staff accounts and roles | Hospital Admin, hospital scoped |
| `GET /doctors`, `GET/POST/PATCH /doctors/{id}/availability` | Find doctors and manage available appointment times | Patient reads doctors/availability; hospital users manage availability |
| `GET/POST /appointments`, `GET/PATCH /appointments/{id}` | List, book, reschedule, cancel, and manage appointments | Patient owns own bookings; authorized hospital users manage hospital appointments |
| `GET/POST /patients`, `GET/PATCH /patients/{id}` | Patient directory and profile management | Patient reads own profile; assigned hospital users per role |
| `GET /patients/me/records`, `GET /patients/{id}/records`, `POST /patients/{id}/records` | Read patient-visible records and add clinical records | Patient own records; authorized doctor/staff in same hospital |
| `POST /encounters`, `PATCH /encounters/{id}` | Create/update OPD encounter | Doctor, authorized clinical staff |
| `POST /admissions`, `GET/PATCH /admissions/{id}` | Create/read/update IPD admission | Authorized clinical staff |
| `POST /lab-orders`, `GET/PATCH /lab-orders/{id}`, `POST /lab-orders/{id}/results` | Order tests and record results | Authorized doctor/lab staff |
| `GET/POST /medicines`, `POST /prescriptions`, `POST /prescriptions/{id}/dispensations` | Manage medicine catalogue, prescriptions, and dispensing | Authorized doctor/pharmacy staff |
| `GET/POST /inventory/items`, `POST /inventory/movements` | Manage items and record stock movements | Authorized inventory/pharmacy staff |
| `GET/POST /invoices`, `GET /invoices/{id}`, `POST /invoices/{id}/payments` | Manage bills and record in-person payment | Authorized billing staff; patient reads own invoices/payments |
| `GET /dashboard/summary`, `GET /reports/{reportType}` | Hospital operational summaries and reports | Hospital roles by permission; no clinical access for Super Admin |
| `GET /health/live`, `GET /health/ready` | Process/database health checks | Public or infrastructure-restricted; no sensitive details |

For `PATCH` and `POST` workflow bodies, accept only fields relevant to that operation; clients cannot set `hospitalId`, ownership, audit fields, or privileged status directly. Detailed per-module fields and state transitions require workflow review before implementation.

## 5. Authentication and Authorization

- Patient and staff credentials are scoped to a hospital. Super Admin accounts are platform-scoped. A hospital-scoped email may exist at another hospital as a distinct account.
- Proposed session cookie: `Secure`, `HttpOnly`, `SameSite=Lax`, short idle and absolute expiry, with session rotation after sign-in and password reset. Exact expiry values are an operational policy to set before launch.
- Store password hashes using a memory-hard password hashing function with per-password salts; never store or return plaintext passwords. The exact algorithm and parameters must be selected during implementation review.
- Password reset tokens must be random, single-use, short-lived, stored hashed, and invalidated after successful reset. Reset request responses must not reveal whether an email exists.
- Protect cookie-authenticated state changes against CSRF; rate-limit sign-in and reset endpoints; use generic invalid-credential responses.
- Authorize every API request by role, hospital scope, and record relationship. Patient access is restricted to their own account and records at that hospital. Super Admin can manage hospital/platform configuration but cannot query clinical records, encounters, lab results, prescriptions, or patient-level reports.
- Hospital Admin manages staff accounts within their hospital. The [authorization matrix](authorization-matrix.md) records current grants, default-deny rules, and role/action decisions that need stakeholder approval. Doctor and Staff permissions require explicit module/action assignments; default to least privilege.

## 6. Database Entities and Relationships

All tables use `BIGINT` identity primary keys, `created_at TIMESTAMPTZ`, and `updated_at` where mutable. Hospital-owned tables include non-null `hospital_id`; indexes and relationships include tenant scope. Exact clinical fields are subject to clinical workflow review.

| Entity | Main relationships and purpose |
|---|---|
| `hospital` | Tenant root; has users, patients, schedules, operational records, and settings. |
| `user_account` | Belongs to one hospital, or is platform-scoped for Super Admin; unique normalized email per hospital scope; has password hash and active status. |
| `role` / `user_role` | Defines assigned role(s) per account; permissions map roles to module actions. |
| `patient` | Hospital-scoped patient profile linked to that hospital's patient account. No cross-hospital patient foreign key. |
| `doctor_availability` | Hospital and doctor scoped available intervals; used to offer bookable times. |
| `appointment` | Belongs to hospital, patient, and doctor; stores start/end and status. Prevent overlapping active bookings in a transaction. |
| `encounter` / `clinical_record` | Hospital-scoped OPD visit and patient-visible clinical information authored by staff. |
| `admission` | Hospital-scoped IPD admission linked to patient and responsible staff. |
| `lab_order` / `lab_result` | Test request and its results, linked to patient and encounter/admission as applicable. |
| `medicine` / `prescription` / `dispensation` | Hospital medicine catalogue, doctor order, and pharmacy dispensing record. |
| `inventory_item` / `stock_movement` | Hospital-scoped stock item and immutable receipt/issue/adjustment events; current stock is derived or transactionally maintained. |
| `invoice` / `invoice_line` / `payment` | Patient bill, line items, and in-person payment entries. Payment records are not card/bank credentials. |
| `session` / `password_reset_token` | Authentication lifecycle records with expiry and revocation state. |
| `audit_event` | Actor, hospital scope, action, target type/ID, request ID, timestamp, and minimal metadata. Append-only to application roles. |

Index foreign keys and common tenant-scoped access paths, including `(hospital_id, email_normalized)`, `(hospital_id, patient_id, starts_at)`, and `(hospital_id, status, created_at)` where matching query patterns are implemented. Use explicit foreign keys and `CHECK` constraints for statuses and nonnegative amounts/quantities. Use restrictive deletion or soft deactivation for clinical, payment, and audit history; retention/deletion policy remains to be approved.

## 7. Validation Rules

- Validate JSON shape, required fields, types, lengths, and allowed fields on the server for every write; client validation is supplementary.
- Normalize email (trim and lowercase for comparison); enforce uniqueness within hospital scope. Do not treat email as verified unless a later requirement adds verification.
- Password policy should reject common/weak values and enforce a documented minimum length; exact policy and hashing parameters are deployment decisions. Never echo password fields.
- IDs must be valid positive decimal identifiers. Reject unknown or cross-hospital IDs without disclosing other-tenant existence.
- Appointment times must be valid future instants, align to doctor availability and hospital time zone rules, and not conflict with another active booking. Slot duration, lead time, and cancellation cutoff are open business rules.
- Amounts and quantities must be nonnegative; use integer paise for INR and avoid floating-point arithmetic. Payment amount cannot exceed outstanding balance unless an approved credit/refund workflow is defined.
- Validate state transitions server-side (for example, only active appointments may be cancelled); exact transition tables for clinical, lab, IPD, pharmacy, and billing workflows remain TBD.
- Apply pagination limits and allowlisted sort/filter fields; reject arbitrary SQL-like field names and excessive page sizes.

## 8. Error Response Convention

Use a consistent JSON response. Example:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are invalid.",
    "requestId": "req_abc123",
    "fields": [
      { "field": "startsAt", "code": "INVALID_TIME", "message": "Choose an available time." }
    ]
  }
}
```

Use HTTP statuses consistently: `400` malformed request, `401` unauthenticated, `403` authenticated but forbidden, `404` resource absent or intentionally concealed across tenants, `409` conflicting state/slot, `422` well-formed but invalid business input, `429` rate limited, and `500` unexpected failure. Error messages must not expose stack traces, SQL, secrets, or another tenant's data. Include a request ID for support and logs; production responses contain no debug details.

## 9. Security Requirements

- Enforce HTTPS in production; configure secure headers and strict CORS allowlists.
- Apply authentication, RBAC, tenant isolation, server-side input validation, CSRF defenses, and rate limits on sensitive endpoints.
- Use parameterized database queries; keep secrets in environment/managed secret storage; rotate credentials and session secrets.
- Encrypt database connections and backups; require provider-supported encryption at rest and document key ownership/rotation before production.
- Minimize PHI returned by endpoints and avoid PHI in URLs, analytics, application logs, error messages, and audit metadata.
- Record security-relevant access and mutations; protect audit logs from alteration by normal application users.
- Define backup retention, recovery objectives, access review, data retention/deletion, incident response, and applicable India-specific compliance controls before production. These values and legal obligations are not established by the PRD.
- Track operational targets, assigned owners, qualified India privacy/legal review, and restore acceptance evidence in the [operations and security specification](operations-and-security.md).
- Super Admin endpoints must not expose patient-level clinical data or patient-level aggregate reports that could reveal it.

## 10. Frontend State Management

- Keep server-owned data on the server; fetch it through the API and refresh after changes.
- Use React component state for forms and transient UI; React context for authenticated user, role, and selected hospital context. Do not persist credentials or clinical records in local storage/session storage.
- Encode list filters, sort, and pagination in the URL when they should survive refresh or be shareable within the same authorized session.
- Clear in-memory user and patient data on logout, session expiration, or hospital-context change. The API must independently enforce the selected scope.
- Avoid adding a global state or server-cache dependency until the application demonstrates a need.

## 11. External Integrations

- **Required proposal:** email delivery for password reset links. Provider, sender-domain setup, delivery monitoring, and retention are TBD. Do not put patient diagnoses or other clinical details in reset messages.
- **Excluded from MVP:** online payment gateways and integrations with external hospital, laboratory, pharmacy, insurance, or government systems.
- No analytics, advertising, or third-party patient-data services are specified.

## 12. Testing Requirements

No test framework is selected. The implementation team should select a minimal framework consistent with the eventual project setup. Required test coverage:

- Unit tests for validation, role policy, tenant scope, state transitions, amount calculations, and password reset token lifecycle.
- API integration tests for signup/sign-in/reset, appointments, patient records, admissions, lab, pharmacy, inventory, invoices/payments, and reports.
- Cross-tenant authorization tests for every resource family: hospital A users/patients cannot read or mutate hospital B records; Super Admin hospital management works while clinical-record access is denied.
- Database tests for foreign keys, uniqueness per hospital, transaction rollback, appointment booking conflicts, and nonnegative money/stock constraints.
- Frontend tests for role-aware navigation, signup/login/reset, booking/rescheduling/cancellation, record visibility, loading/empty/error states, and form validation.
- End-to-end tests for representative patient and staff workflows across at least two hospitals.
- Security checks for injection, CSRF, session expiry/revocation, brute-force rate limiting, reset-token reuse, sensitive response leakage, and audit events.
- Before production, demonstrate backup restoration and verify that health checks/logging contain no credentials or unnecessary PHI.

## 13. Decisions Still Needed Before Implementation

- Approval or explicit later-release deferral of the remaining decisions in the [workflow specification](workflows.md), including module fields, statuses, transitions, validation rules, report definitions, and scenarios.
- Detailed role-to-module/action permission matrix.
- Appointment slot length, cancellation cutoff, booking limits, and no-show behavior.
- Patient identity/profile fields, duplicate detection, and account recovery support contact policy.
- OPD/IPD, lab, prescription/dispensing, inventory, billing/refund, and report field/state definitions.
- Indian regulatory and operational review, consent/retention policy, expected scale, availability target, and backup/recovery objectives.
- Email delivery provider and deployment/cloud provider.
