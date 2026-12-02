# HIMS operations, privacy, and launch targets

**Status:** Draft review completed on 2026-11-30. Vaibhav is assigned as Product Owner and Operations Owner. This document distinguishes confirmed requirements from proposed selection criteria and launch-blocking TBDs. The qualified legal review remains unrecorded; this document does not claim legal compliance or production readiness.

This specification records operating targets and the decisions that must be resolved before launch. The PRD prefers cloud hosting and requires HTTPS, regular backups, and qualified review of applicable Indian privacy and health-data requirements. Scale, availability, recovery, retention, and provider decisions remain open.

## Decision labels and owners

- **Confirmed:** stated in the PRD or technical specification.
- **Proposed:** a selection criterion or evidence format for owner review; it is not a provider or policy decision.
- **TBD, launch blocker:** the product or operations owner must supply or approve the value before production launch.
- **Owner TBD:** the accountable person or role has not been assigned. Keep the decision as a launch blocker until an owner is recorded.

Vaibhav is the Product Owner and Operations Owner. The Product Owner coordinates product decisions; the Operations Owner coordinates hosting and recovery decisions. These assignments do not establish approval of the open targets or qualify Vaibhav as privacy/legal counsel.

## Operating targets

No numeric target is established in the PRD. Approve the values and measurement definitions below before production; until then, each is a launch blocker.

| Measure | Target or definition | Status and owner |
|---|---|---|
| Pilot size | Number of hospitals in the pilot | TBD, launch blocker; Product Owner: Vaibhav |
| Expected scale | Peak concurrent users and expected hospital count for the initial launch | TBD, launch blocker; Product Owner and Operations Owner: Vaibhav |
| Availability | Uptime target, measurement window, included user-facing services, and maintenance treatment | TBD, launch blocker; Operations Owner: Vaibhav |
| Response time | Target and measurement method for representative API operations, including the percentile and observation window | TBD, launch blocker; Operations Owner: Vaibhav |
| Backup frequency | Maximum interval between recoverable database backups | TBD, launch blocker; Operations Owner: Vaibhav |
| Backup retention | Retention periods for backup copies and archived recovery logs, if used | TBD, launch blocker; Operations Owner: Vaibhav |
| Recovery point objective (RPO) | Maximum acceptable data loss measured in time | TBD, launch blocker; Product Owner and Operations Owner: Vaibhav |
| Recovery time objective (RTO) | Maximum acceptable time to restore the service after a declared recovery event | TBD, launch blocker; Product Owner and Operations Owner: Vaibhav |

Do not infer these values from the PostgreSQL implementation choice or an example retention schedule. Select a backup design that can meet the approved RPO, RTO, and retention targets at the expected scale, then verify it with a restore exercise.

## Hosting and deployment decision

**Confirmed:** cloud hosting is preferred. HTTPS is required, and the technical specification requires encryption for database connections and backups and provider-supported encryption at rest.

**Database provider decision:** Neon PostgreSQL is selected by [ADR-004](../decisions/adr-004-neon-postgresql.md). This selects the database service only; it does not select an application host or approve a Neon project region. The application hosting provider and region, and the Neon project region, remain launch-blocking decisions pending qualified review.

**Decision required:** select an application hosting provider and approve the Neon project region, or document the criteria and owner for selecting them. No region is approved by this specification.

**Proposed selection criteria:**

- The application host and Neon service support the approved database, backup, restore, and health-check requirements.
- The selected region and any data transfers satisfy the outcome of qualified legal and hospital review.
- The deployment supports HTTPS, encrypted database connections, encrypted backups, secret management, and documented access controls.
- The provider's operational commitments and recovery capabilities can meet approved service and recovery targets.

**Owner:** Vaibhav, Product Owner and Operations Owner. **Status:** provider and region remain TBD, launch blockers. A preference for cloud does not decide data residency or prohibit processing in any particular region; obtain legal review before approving a region.

## Backup, recovery, and restore acceptance

**Confirmed:** the system must back up data regularly. The PRD leaves frequency, retention, and recovery targets open. The technical specification requires encrypted backups. Neon is the selected database provider, but no backup schedule, retention, recovery target, or restore procedure is approved by that choice. Demonstrate recovery rather than treating backup completion as proof of recoverability.

**Decision required:** approve backup frequency, retention, RPO, RTO, backup location/region, encryption and key ownership, monitoring owner, and the recovery procedure. Vaibhav, as Operations Owner, must document how the selected approach restores a consistent database and any required recovery logs.

**Restore acceptance scenario:**

1. Use a recent backup from the approved backup process and record its recovery point.
2. Restore it into an isolated environment without overwriting production data.
3. Verify PostgreSQL reports a successful restore, the application can connect, and an agreed set of integrity and application smoke checks passes.
4. Measure elapsed recovery time and data loss against the approved RTO and RPO.
5. Record the date, backup/recovery point, checks, measurements, issues, and the Operations Owner's result (Vaibhav).

**Pass criteria:** all agreed integrity and application checks pass, and measured recovery time and data loss meet the approved RTO and RPO. Those targets and the specific integrity checks are TBD; this scenario is a required acceptance record, not evidence that a restore has already occurred. Demonstrate a passing restore before production launch.

## Privacy, health-data, and compliance review

The PRD requires qualified review of applicable Indian health-data and privacy requirements before production. This specification does not determine which laws apply to HIMS, its hospital customers, or its hosting and email providers.

**Review materials:**

- [Digital Personal Data Protection Act, 2023](https://egazette.gov.in/WriteReadData/2023/248045.pdf)
- [Digital Personal Data Protection Rules, 2025 and related Ministry publications](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa?pageTitle=Digital-Personal-Data-Protection-Rules-2025)
- [Official commencement notification for the Act](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf)

These links are starting materials, not a complete legal analysis. The reviewer must check current official materials, corrections, amendments, commencement dates, and any other applicable health, privacy, security, or record-retention requirements when performing the review.

**Required assignment:** Vaibhav is the accountable review owner as Product Owner. A qualified India privacy/legal reviewer remains unassigned and is a launch blocker. Do not assume the Product Owner or a hospital stakeholder is qualified legal counsel.

**Required evidence:** retain a dated written applicability assessment that identifies the reviewed official sources, relevant obligations and effective dates, HIMS and hospital responsibilities, required controls, unresolved questions, and the reviewer. The product and operations owners must record how each applicable obligation maps to a control or an approved launch-blocking action. The assessment is evidence of review; it is not a claim of compliance.

**Status:** TBD, launch blocker. The qualified reviewer and written review record are not yet available in the repository.

## Data retention, deletion, and incident response

The PRD and technical specification leave retention, deletion, and incident-response owners and rules open. They require protection of patient data, minimization of unnecessary personal health information in logs, and controlled handling of audit history.

| Decision | Required decision or record | Status and owner |
|---|---|---|
| Retention schedule | Record categories, approved retention periods, and the source of each period | TBD, launch blocker; Product Owner: Vaibhav; hospital and qualified legal owners TBD |
| Deletion and holds | Request handling, deletion or de-identification rules, legal holds, and treatment of backups and audit history | TBD, launch blocker; Product Owner: Vaibhav; qualified legal owner TBD |
| Incident response | Named accountable incident lead, escalation contacts, decision authority, and evidence/log handling procedure | TBD, launch blocker; Operations Owner: Vaibhav; incident lead and security owner TBD |
| Access review | Owner, review interval, evidence, and removal process for access that is no longer needed | TBD, launch blocker; Operations Owner: Vaibhav; security owner TBD |

Do not delete clinical, payment, or audit history based on an assumed period. Resolve retention and deletion rules with hospital stakeholders and qualified counsel before implementation of those behaviors.

## Email delivery decision

**Confirmed:** password recovery requires email reset links. The technical specification excludes patient diagnoses and other clinical details from reset messages. The provider, sender-domain setup, delivery monitoring, and retention remain TBD.

**Decision required:** select an email provider or approve selection criteria, identify the sender-domain owner, and confirm responsibility for delivery monitoring and credential management. Vaibhav, as Product Owner and Operations Owner, owns the provider decision and delivery monitoring; the sender-domain owner remains TBD and is a launch blocker for password recovery and production readiness.

**Proposed selection criteria:** support the required transactional email flow, operational delivery monitoring, appropriate account security, and the approved privacy and data-transfer review. Do not include clinical details in messages. No provider is selected by this document.

## Launch gates

Keep production launch blocked until owners record decisions and evidence for these gates:

- Approve pilot size, expected scale, availability and response targets, backup schedule and retention, RPO, and RTO.
- Select hosting provider and region, or document approved selection criteria and the accountable decision owner.
- Complete the qualified India privacy/legal applicability review and retain its written evidence.
- Approve data retention/deletion and incident-response responsibilities and procedures.
- Select the email provider or criteria and name accountable delivery and sender-domain owners.
- Demonstrate a restore that passes the approved RPO, RTO, integrity, and application checks.
- Confirm HTTPS, database-connection encryption, backup encryption, secret handling, and access controls in the production design.

An unresolved item remains a launch blocker unless the accountable product and operations owners explicitly approve a later-release deferral and record its scope and owner. A deferral must not be described as production approval when it affects a requirement the PRD makes mandatory before production.

## Decision record

| Decision area | Current result |
|---|---|
| Draft review | Review completion reported on 2026-11-30; Vaibhav assigned as Product Owner and Operations Owner; operational targets not yet approved |
| Cloud hosting | Preferred by PRD; provider and region not selected; Vaibhav owns the decision |
| Email | Required for password recovery; provider decision and delivery monitoring owner: Vaibhav; sender-domain owner TBD |
| Scale, availability, and response | Numeric targets TBD, launch blockers |
| Backup frequency, retention, RPO, and RTO | TBD, launch blockers |
| India privacy and health-data review | Completion is not established; Vaibhav is accountable review owner; qualified reviewer and written evidence TBD; launch blocker |
| Retention, deletion, and incident response | Rules and named owners TBD, launch blockers |
| Restore evidence | Acceptance scenario defined; restore not yet performed |
