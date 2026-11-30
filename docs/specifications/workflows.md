# HIMS module workflows and business rules

**Status:** Approved by the product owner on 2026-11-30 as the workflow baseline. Proposed decisions and **TBD** items are not approved requirements; obtain the relevant hospital stakeholder decision before implementing an affected workflow.

This specification describes MVP actors, inputs, normal and invalid paths, outcomes, role rules, and validation needs. It does not add a workflow beyond the PRD. Where the PRD and technical specification do not settle a behavior, the item remains an explicit decision.

## Decision labels and shared rules

- **Confirmed:** stated in the PRD or a completed decision record.
- **Proposed:** a candidate rule for review; it is not approved behavior.
- **TBD:** requires a product owner or hospital stakeholder decision before implementation.
- **Role gate:** DEC-001 allows the action. **Pending role review:** the authorization matrix leaves the action denied until a stakeholder approves it.

Apply these rules across workflows:

- Derive hospital scope from the authenticated account. Reject or ignore client-supplied scope that conflicts with that account.
- Check role, tenant, ownership, and workflow state on the server for every read or write. A hidden UI action is not an access control.
- Validate request shape, required fields, types, lengths, allowed values, and relationships on the server. Exact limits remain TBD when this document does not state them.
- Do not reveal whether an identifier belongs to another hospital. Return a safe not-found or forbidden response according to the API convention.
- Commit related writes in one transaction. Report success only after commit; on failure, leave related records unchanged.
- Record approved sensitive actions in the audit log without copying clinical content, credentials, reset tokens, or unnecessary personal data.
- Super Admin may manage platform and hospital configuration but cannot access clinical details or patient-revealing reports. Patients may access only their own hospital-scoped information where the PRD grants access.

## Patient signup, identity, and consent

**Actors:** prospective patient; patient; platform/API. Staff profile management is pending role review.

**Confirmed rules:** a patient may self-register at an active hospital, use the account immediately, and have a separate account at each hospital. Email uniqueness is scoped to a hospital. The technical specification uses given and family name in the signup example; the full profile field set is TBD.

**Normal path:** the patient selects a hospital and submits the approved signup fields. The service verifies the hospital is active, validates the fields, creates a patient account and hospital-scoped profile, and establishes a session. The patient can then use permitted patient functions.

**Invalid path:** reject malformed input, an inactive or unknown hospital, or an email already used by an account at that hospital. Do not reveal accounts at another hospital. Do not merge profiles automatically.

**Role rule:** signup is public and creates only a patient account in the selected hospital. A patient can read only their own profile. Staff create, search, or edit profiles only after the relevant role and field permissions are approved. Super Admin has no patient-level access.

**Validation and decisions:** normalize email for comparison and enforce per-hospital uniqueness. Confirm the profile fields, duplicate-detection inputs and process, patient self-editable fields, account recovery contact policy, and consent text, capture point, and versioning. Until confirmed, collect no additional identity or consent data beyond fields needed for the approved signup flow.

**Review scenarios:**

- Valid signup at an active hospital creates a usable patient session.
- Signup at an inactive hospital or with an email already used at that hospital fails without exposing another tenant's account.
- A patient cannot read another patient's profile; a patient account at hospital A cannot access the same person's separate account at hospital B.

## Doctor availability and appointments

**Actors:** patient; doctor; hospital users who receive approved scheduling permissions.

**Confirmed rules:** patients can find available doctors and times, book an available slot, and cancel or reschedule their own bookings. Hospital users manage doctor availability and appointment operations. Times are stored as instants and displayed in the hospital time zone; the technical specification proposes `Asia/Kolkata` as the default.

**Normal path:** an authorized user publishes availability. A patient searches patient-safe doctor and slot information, chooses a slot, and submits a booking. The service checks current availability and commits the reservation atomically. The patient can view the booking and request an allowed cancellation or a change to another available time.

**Invalid path:** reject a past or malformed time, a time outside published availability, a conflicting or already reserved slot, a disallowed state change, or another patient's booking. A concurrent booking request must not reserve the same doctor/time twice.

**Role rule:** a patient reads public-to-patients doctor/availability information and manages only their own appointments. Appointment and availability actions for Doctor, Staff, and Hospital Admin remain pending role review. Super Admin receives no patient-level appointment or revealing report access.

**Validation and decisions:** validate the instant, hospital time-zone conversion, availability interval, and booking conflict. Confirm slot duration, scheduling horizon, lead time, cancellation cutoff, booking limits, reschedule semantics, cancellation effects, no-show behavior and statuses, appointment reason fields, and role assignments. Do not infer a no-show status or cutoff.

**Review scenarios:**

- A patient books a currently available slot; the booking appears in that patient's appointment list.
- Two concurrent requests for one slot result in at most one booking; a stale slot request receives a conflict response.
- A patient cannot cancel, reschedule, or read another patient's booking; unauthorized hospital roles cannot manage availability.

## OPD encounters and clinical records

**Actors:** doctor and other clinical staff with explicitly approved permissions; patient.

**Confirmed rules:** the MVP supports outpatient visits and associated records. Patients may view records after the hospital adds them, without a separate approval step. The record fields and clinical workflow remain subject to review.

**Normal path:** an authorized clinician selects a patient in the same hospital, records an outpatient encounter and its approved record fields, and saves. After a successful save, the patient can read the patient-visible record.

**Invalid path:** reject an unknown or cross-hospital patient, a write by a role without the required clinical action, invalid fields, or a state transition not approved for the encounter. Do not return a record to another patient or hospital.

**Role rule:** only approved clinical roles may create or update encounters and records. Patients read their own patient-visible records. Hospital Admin and Super Admin receive no clinical access under the current authorization baseline.

**Validation and decisions:** confirm encounter and record fields, requiredness, author attribution, draft/final/signature behavior, amendments and corrections, deletion policy, and which record fields are patient-visible. Define a state model only after those decisions. The immediate patient-access rule applies once the hospital adds the record; any proposed review gate would change the PRD and requires explicit approval.

**Review scenarios:**

- An authorized clinician saves an approved outpatient record for a patient in the same hospital; the patient can then read its approved patient-visible fields.
- A write with a missing required field or a patient from another hospital fails without creating an encounter or record.
- A patient cannot read another patient's record; Hospital Admin and Super Admin cannot read clinical details.

## IPD admission, transfer, and discharge

**Actors:** clinical staff with approved admission permissions; patient where patient-visible admission information is approved.

**Confirmed rules:** the MVP includes inpatient admission and related records. Admission, transfer, discharge details, fields, and statuses are TBD.

**Normal path:** an authorized user creates an admission for a same-hospital patient, updates it through stakeholder-approved transitions, and records approved related information. Patient visibility follows the approved record rule.

**Invalid path:** reject cross-hospital patient or staff relationships, missing required approved fields, duplicate or conflicting operations as defined by the approved workflow, and transitions absent from the approved transition table.

**Role rule:** admission create/read/update actions remain pending clinical role approval. Patients receive only explicitly approved patient-visible information. Super Admin cannot read admission or clinical details.

**Validation and decisions:** confirm admission identifiers and fields, bed/ward requirements if any, responsible staff, transfer behavior, discharge reasons and outcomes, reopening or correction policy, state transitions, and patient visibility. Do not implement a guessed status sequence.

**Review scenarios:**

- An authorized user creates and updates an admission using approved fields and transitions.
- An invalid transition or cross-hospital relationship fails without partial changes.
- An unauthorized user and Super Admin cannot read or change admission details; patient visibility follows the approved field rule.

## Laboratory orders and results

**Actors:** ordering clinician; laboratory staff with approved permissions; patient.

**Confirmed rules:** the MVP supports test requests and results. Detailed statuses and approval steps are TBD. The technical specification describes results as available to the patient once saved, consistent with the PRD rule that patients can view records after the hospital adds them.

**Normal path:** an authorized clinician submits an approved test request for a same-hospital patient. Authorized laboratory staff process the request and save results using approved fields. Saved results appear to the patient when classified as patient-visible under the approved rule.

**Invalid path:** reject a cross-hospital patient/order association, a write by an unauthorized role, invalid result fields, or an unapproved state transition. A failed result save must not expose a partial result to the patient.

**Role rule:** ordering and laboratory actions require explicit module/action grants. Patients may read only their own results approved for patient visibility. Super Admin cannot read laboratory results or patient-level reports.

**Validation and decisions:** confirm test catalogue and request fields, collection and processing fields, result units and reference ranges, abnormal flags, result correction/versioning, approval/release states, and whether any results have a clinically justified release delay. A release delay would need explicit approval because the PRD currently says records are visible once added.

**Review scenarios:**

- An authorized clinician orders an approved test; authorized lab staff save a valid result; the patient can view the result according to the confirmed visibility rule.
- A result with invalid required fields or a cross-hospital order reference fails without publishing partial data.
- A patient cannot read another patient's result; unapproved staff roles and Super Admin cannot read or change laboratory details.

## Medicines, prescriptions, and dispensing

**Actors:** clinician; pharmacy staff; patient for explicitly approved patient-visible prescription information.

**Confirmed rules:** the MVP includes medicine catalogue, prescription, and pharmacy workflows. Detailed dispensing rules are TBD. Prescription and dispensing actions must use approved role grants.

**Normal path:** an authorized clinician creates a prescription using approved medicine and instruction fields. Authorized pharmacy staff dispense according to the approved workflow and record the dispensing event. Any linked stock change commits with the dispensing record.

**Invalid path:** reject an unauthorized prescriber or dispenser, a medicine from another hospital, invalid approved fields, a disallowed prescription state, or a dispensing request whose related stock update cannot commit. Roll back the related writes together.

**Role rule:** catalogue maintenance, prescribing, and dispensing receive separate action grants. The current authorization matrix leaves these grants pending stakeholder approval. Patient access to prescription details must be confirmed; Super Admin has no clinical or patient-level access.

**Validation and decisions:** confirm medicine catalogue fields, dose and route representation, duration/refill rules, substitution, partial fills, cancellation, controlled medicine handling, dispensing states, patient visibility, and whether dispensing can proceed when recorded stock is insufficient. Do not infer a prescribing or substitution rule.

**Review scenarios:**

- An authorized clinician creates a valid prescription and an authorized pharmacy user records an allowed dispensing with its stock movement.
- Invalid prescription fields, an unauthorized action, or a failed stock update leaves no partial dispensing or stock change.
- A pharmacy user cannot dispense for another hospital; patient access is limited to explicitly approved information.

## Inventory and stock movements

**Actors:** inventory or pharmacy staff with approved permissions; hospital users with approved catalogue permissions.

**Confirmed rules:** the MVP includes hospital stock workflows and relevant pharmacy inventory. Stock controls and alerts remain TBD. The technical specification requires nonnegative quantities and describes immutable receipt, issue, and adjustment movements.

**Normal path:** an authorized user maintains an approved item catalogue and records a permitted receipt, issue, or adjustment. The service stores each movement and updates or derives the balance transactionally. The resulting balance reconciles to the movement history.

**Invalid path:** reject a cross-hospital item, invalid quantity or unit, unauthorized movement, or a movement that would create a negative balance under the approved stock policy. A failed movement must not change the balance.

**Role rule:** item reads, catalogue maintenance, receipts, issues, and adjustments need explicit action grants. The authorization matrix leaves these grants pending. Super Admin may not access patient-revealing inventory or clinical reports.

**Validation and decisions:** confirm item fields, units, fractional quantities, batch and expiry tracking, adjustment reasons and approvers, negative-stock policy, reorder thresholds and alert recipients, and whether every movement requires a reference. Do not add advanced warehouse behavior without approval.

**Review scenarios:**

- An authorized user records an approved stock receipt; the balance and movement history agree.
- An invalid or over-issue movement fails without changing stock; concurrent movements preserve the approved balance invariant.
- A user cannot read or change another hospital's items or movements; an unapproved role cannot adjust stock.

## Invoices, in-person payments, and adjustments

**Actors:** billing staff with approved permissions; patient; authorized hospital approver if a refund or adjustment policy assigns one.

**Confirmed rules:** the MVP creates and manages bills and records payments made at the hospital. It does not process online payments or store card/bank credentials. Store INR amounts as integer paise. Patients may review their own invoices and recorded payments under the authorization baseline.

**Normal path:** authorized billing staff create an invoice with approved line items. They record an in-person payment with approved method/reference fields. The system calculates totals and outstanding balance transactionally; patients can view their own approved invoice and payment summary.

**Invalid path:** reject invalid amounts, unauthorized writes, cross-hospital or cross-patient references, and a payment exceeding the outstanding balance unless an approved credit/refund policy permits it. A failed payment write must not change the invoice balance.

**Role rule:** invoice creation, invoice changes, payment recording, and adjustments require explicit billing grants. Patient access is read-only and limited to their own records. Super Admin receives no patient-level financial data or patient-revealing reports.

**Validation and decisions:** confirm invoice line fields, taxes/discounts if applicable, invoice issue/finalization and correction behavior, accepted in-person payment methods, reference fields, partial payments, overpayment, voids, refunds, credit notes, adjustment authority, and audit details. Until approved, do not implement a refund or adjustment path or accept a payment above the outstanding balance.

**Review scenarios:**

- Authorized staff issue an approved invoice and record a valid in-person payment; line totals and balance reconcile in paise.
- An over-balance payment without an approved exception, invalid amount, or cross-hospital invoice reference fails without changing the balance.
- A patient can read only their own invoices and recorded payments; unauthorized staff and Super Admin cannot access patient-level financial details.

## Dashboards and reports

**Actors:** hospital users whose roles receive an approved report grant; Super Admin for approved platform configuration or operational metadata only.

**Confirmed rules:** the MVP includes dashboards and authorized hospital operational reports. Exact metrics, report definitions, and export needs are TBD. Super Admin cannot access patient-revealing reports.

**Normal path:** an authorized hospital user requests an approved report for the active hospital, with allowlisted filters and pagination. The system returns only the approved fields and aggregates for that tenant.

**Invalid path:** reject an unknown report, unsupported filter, out-of-scope hospital, or role without an approved report grant. Do not return patient-level clinical detail or aggregates that identify a patient under the approved disclosure rule.

**Role rule:** approve each report, its fields, filters, minimum cohort protections, and roles separately. Super Admin reports are limited to approved platform configuration or operational metadata and cannot reveal patients or clinical data.

**Candidate report inventory for owner decision:**

| Candidate domain | Definition and fields requiring approval | Decision status |
|---|---|---|
| Appointments | Counts and time range; grouping, statuses, doctor detail, and patient-identifying fields | TBD; patient-level fields excluded for Super Admin |
| OPD and IPD | Encounter/admission counts; grouping, dates, statuses, and any clinical fields | TBD; clinical detail excluded for Super Admin |
| Laboratory | Order/result counts; grouping, dates, statuses, and test/result fields | TBD; clinical detail excluded for Super Admin |
| Pharmacy and inventory | Prescription/dispensing and stock movement totals; item, medicine, quantity, and grouping fields | TBD; role grants and patient linkage require approval |
| Billing | Invoice/payment totals and outstanding balances; grouping, dates, methods, and patient fields | TBD; patient-level fields excluded for Super Admin |
| Platform operations | Hospital configuration or operational metadata needed by Super Admin | TBD; must not identify patients or reveal clinical data |

These are candidate domains derived from the PRD modules, not approved report requirements. The product owner must select the MVP reports and approve each definition, field, filter, role, and cohort disclosure rule before implementation.

**Review scenarios:**

- An approved hospital role requests an approved report and receives only the defined fields for its own hospital.
- An unknown report, unapproved filter, or cross-tenant scope fails safely.
- A Super Admin request for clinical detail or patient-revealing output is denied.

## Cross-module decisions required before implementation

Resolve these items with the product owner and relevant hospital stakeholders, or record an explicit decision to defer an item to a later release. Until then, each unresolved item blocks implementation of its affected workflow:

- Patient profile, duplicate matching, self-edit, and consent fields and rules.
- Appointment slot duration, booking horizon and limits, cancellation cutoff, rescheduling, and no-show policy.
- OPD/IPD clinical fields, authoring and correction lifecycle, admission/transfer/discharge states, and patient visibility.
- Laboratory order/result fields, statuses, approval and release policy, and patient visibility.
- Prescription, dispensing, substitution, partial-fill, controlled-medicine, and linked-stock rules.
- Inventory units, batch/expiry needs, adjustment authority, negative-stock policy, and alerts.
- Invoice fields, payment methods, overpayment, void, refund, credit, and adjustment policy.
- MVP report selection, definitions, fields, filters, roles, and disclosure protections.
- Any role grants that the authorization matrix marks pending.

## Scenario checklist for future tests

Use these examples to derive endpoint and integration tests after the workflows are approved:

- A valid actor completes each approved workflow and receives the expected outcome only after commit.
- Missing or invalid fields, disallowed transitions, and conflicting operations fail without partial writes.
- A patient can access only their own approved information at the active hospital.
- A hospital actor cannot read or write another hospital's records, even when a client supplies another hospital identifier.
- An unapproved role receives a safe denial; Super Admin cannot access clinical or patient-revealing data.
- Concurrent appointment bookings and stock/payment changes preserve their approved invariants.
- Sensitive successful actions create the required audit event without copying clinical content or credentials.
