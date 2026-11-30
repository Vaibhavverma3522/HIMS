# Who can access HIMS data and actions?

**Status:** Product owner approved the default-deny baseline on 2026-11-30. Hospital stakeholder validation of role assignments remains outstanding. Unassigned role/action pairs are denied until stakeholders approve an explicit grant.

## Purpose and rules

Use this matrix to decide which roles may perform each API action and which records they may reach. The API enforces every rule; frontend visibility does not grant access.

Apply these rules to every request:

- **Allow:** the requirement explicitly grants the action to the listed actor.
- **Deny:** the requirement explicitly prohibits the action.
- **Deny until approved:** the available requirements do not assign the action. Grant it only after product and hospital stakeholders approve the actor and scope.
- Hospital roles and patient accounts may access only records in their own hospital. Derive hospital scope from the authenticated session and membership, not a client-supplied `hospitalId`.
- Patients may access only their own account, bookings, visible records, invoices, and payments at that hospital.
- Super Admin access is platform-scoped. Super Admin may administer hospital configuration but may not access clinical records or patient-revealing reports.
- A broad `Staff` role does not grant access to every hospital module. Module assignments and exact actions remain pending where this matrix says so.
- Do not expose the existence of another tenant's or patient's records in authorization errors.

## Permission matrix

The endpoint names below follow the API catalogue in the [technical specification](technical-specifications.md). “Own” means the authenticated patient's own account or records. “Same hospital” means the tenant from the authenticated session.

| API surface and actions | Super Admin | Hospital Admin | Doctor | Staff | Patient | Scope or decision needed |
|---|---|---|---|---|---|---|
| Patient signup: `POST /auth/patient-signups` | Deny as a patient signup action | Deny as a patient signup action | Deny as a patient signup action | Deny as a patient signup action | Allow public self-signup for an active hospital | Signup creates a hospital-scoped patient account and session |
| Sign in: `POST /auth/sessions` | Allow platform account sign-in | Allow own account sign-in | Allow own account sign-in | Allow own account sign-in | Allow own account sign-in | Authenticate within the account's platform or hospital scope |
| Password recovery: `POST /auth/password-reset-requests`, `POST /auth/password-resets` | Allow own account recovery | Allow own account recovery | Allow own account recovery | Allow own account recovery | Allow own account recovery | Public token flow; responses must not reveal whether an account exists |
| Current session: `DELETE /auth/sessions/current`, `GET /auth/me` | Allow own session actions and identity read | Allow own session actions and identity read | Allow own session actions and identity read | Allow own session actions and identity read | Allow own session actions and identity read | Never return another account's session or identity |
| Hospital configuration: `GET /hospitals`, `POST /hospitals`, `PATCH /hospitals/{id}` | Allow platform hospital administration | Deny | Deny | Deny | Deny | Configuration only; exclude patient-level and clinical data |
| Staff accounts and roles: `GET /users`, `POST /users/invitations`, `PATCH /users/{id}/roles` | Deny | Allow within own hospital | Deny until a specific staff-management action is approved | Deny until a specific staff-management action is approved | Deny | Confirm whether Hospital Admin may assign every hospital role; never permit tenant role changes to create or modify a Super Admin |
| Doctor directory and availability: `GET /doctors`, `GET/POST/PATCH /doctors/{id}/availability` | Deny | Deny until a specific availability action is approved | Deny until own-schedule or other availability actions are approved | Deny until a specific availability action is approved | Allow read of doctors and availability | Confirm which hospital roles manage availability and whether doctors may manage only their own availability |
| Appointments: `GET/POST /appointments`, `GET/PATCH /appointments/{id}` | Deny | Deny until a specific appointment action is approved | Deny until assigned-appointment actions are approved | Deny until a specific appointment action is approved | Allow create, read, cancel, and reschedule own bookings; deny access to other patients' bookings | Confirm which hospital roles may view and manage appointments, and whether doctors may see only assigned appointments |
| Patient profiles: `GET/POST /patients`, `GET/PATCH /patients/{id}` | Deny | Deny until specific profile actions are approved | Deny until specific profile actions are approved | Deny until specific profile actions are approved | Allow read own profile; deny directory access and changes to another patient's profile | Confirm profile create/update roles, patient self-editable fields, and staff assignment rules |
| Clinical records: `GET /patients/me/records`, `GET /patients/{id}/records`, `POST /patients/{id}/records` | Deny | Deny; no clinical access | Deny until clinical role and record scope are approved | Deny until clinical role and record scope are approved | Allow read of own patient-visible records | Confirm which clinical staff may read or add records and whether assignment or care relationship limits access |
| OPD encounters: `POST /encounters`, `PATCH /encounters/{id}` | Deny | Deny | Deny until clinical role and encounter scope are approved | Deny until clinical role and encounter scope are approved | Deny | Confirm doctor and clinical staff create/update rules, including encounter assignment |
| IPD admissions: `POST /admissions`, `GET/PATCH /admissions/{id}` | Deny | Deny | Deny until clinical role and admission scope are approved | Deny until clinical role and admission scope are approved | Deny | Confirm which clinical roles may create, read, and update admissions and how assignment works |
| Laboratory: `POST /lab-orders`, `GET/PATCH /lab-orders/{id}`, `POST /lab-orders/{id}/results` | Deny | Deny | Deny until ordering actions and scope are approved | Deny until lab assignment and result actions are approved | Deny | Confirm ordering, lab processing, result entry, and result visibility roles |
| Medicines and prescriptions: `GET/POST /medicines`, `POST /prescriptions`, `POST /prescriptions/{id}/dispensations` | Deny | Deny | Deny until catalogue and prescribing actions are approved | Deny until pharmacy assignment and dispensing actions are approved | Deny | Confirm catalogue management, prescribing, dispensing, and patient visibility actions |
| Inventory: `GET/POST /inventory/items`, `POST /inventory/movements` | Deny | Deny until a specific inventory action is approved | Deny until inventory duties are approved | Deny until inventory assignment and actions are approved | Deny | Confirm item reads, item maintenance, and stock movement roles |
| Billing: `GET/POST /invoices`, `GET /invoices/{id}`, `POST /invoices/{id}/payments` | Deny | Deny until a specific billing action is approved | Deny unless billing duties are approved | Deny until billing assignment and actions are approved | Allow read of own invoices and recorded payments; deny create or payment actions | Confirm billing staff assignment and Hospital Admin oversight; online payment processing remains out of scope |
| Dashboard and reports: `GET /dashboard/summary`, `GET /reports/{reportType}` | Deny patient-level or patient-revealing reports; deny other platform reports until approved | Deny until a report and its fields are approved | Deny until a report and its fields are approved | Deny until a report and its fields are approved | Deny | Approve each report, its fields, minimum cohort protections, and allowed roles; hospital reports remain tenant-scoped |
| Health: `GET /health/live`, `GET /health/ready` | Allow only if endpoint is public or infrastructure-restricted | Same rule | Same rule | Same rule | Same rule | Endpoint policy is based on deployment exposure, not clinical role; responses reveal no sensitive details |

The matrix grants only actions supported by confirmed requirements. Every other role/action pair is denied. Add grants only after product and hospital stakeholders approve the exact action, record scope, and assignment rule.

## Permission test checklist

Use these scenarios to derive policy and API tests for each endpoint family:

- A Super Admin can administer hospital configuration but cannot read patient profiles, clinical records, encounters, admissions, lab results, prescriptions, invoices, or patient-revealing reports.
- A Hospital Admin can manage staff accounts only in the admin's hospital and cannot create or modify a Super Admin account.
- A hospital account cannot read or change a record belonging to another hospital, including when it supplies another hospital's identifier.
- A patient can read their own profile, visible records, bookings, invoices, and payments, but cannot read or change another patient's data.
- A patient can create and manage only their own bookings; hospital appointment actions remain denied until stakeholder-approved role assignments exist.
- A Doctor or Staff account receives no clinical, lab, pharmacy, inventory, or billing access from its role name alone; each grant requires the approved module assignment and action.
- Every unlisted role/action pair is denied, and authorization errors do not disclose whether another tenant's record exists.
- Public authentication and health responses reveal no account existence, credentials, session details, database details, or patient data.
- Dashboard and report tests verify approved fields, tenant scope, role scope, and protections against patient identification in small cohorts.

## Items for hospital stakeholder validation

The product owner approved the deny-by-default baseline. Review these operational needs before granting additional access:

- Which Doctor and Staff assignments may read, create, update, or administer each module's records?
- May Hospital Admins read patient profiles, appointments, clinical records, admissions, laboratory records, inventory, invoices, or reports? For each allowed action, what operational need and scope apply?
- Which users may manage doctor availability, and may doctors edit only their own schedules?
- Which hospital roles may view or manage appointments, and what assignment limits apply?
- Which patient profile fields may patients update themselves?
- Which report definitions and fields may each hospital role access, and what prevents patient identification in small groups?
- Which platform-level operational reports, if any, may Super Admin access without exposing patient-level or patient-revealing data?

Record any approved additions here with the actor, action, hospital or patient scope, and corresponding test scenario. This review does not weaken the current denials until stakeholders approve a specific change.
