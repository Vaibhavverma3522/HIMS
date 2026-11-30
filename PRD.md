# Product Requirements Document (PRD)

## 1. Overview

HIMS is a web-based Hospital Information Management System for multiple hospitals. It will centralize patient information and support clinical and administrative workflows across each hospital. The product should help hospitals manage care and operations while giving patients a way to manage appointments, view their records, and understand payments recorded by the hospital.

The initial target market is hospitals in India. The product is intended to support multiple hospitals on one platform, with hospital data separated from other hospitals' data.

## 2. Problem and Goals

Hospitals need a central system for patient information, appointments, clinical records, billing, and related operations. The goal is to digitize these workflows and make relevant information available to authorized users in each hospital.

Success for the MVP means that all included workflows operate across multiple hospitals. Quantitative targets such as patient adoption, appointment completion, uptime, or transaction volume have not yet been defined.

## 3. Users and Roles

- **Super Admin:** manages the platform and can administer hospitals across the platform.
- **Hospital Admin:** administers users and operations for their hospital.
- **Doctor:** uses patient and clinical workflows, including OPD and IPD records.
- **Staff:** performs assigned hospital workflows, such as reception, laboratory, pharmacy, inventory, or billing tasks.
- **Patient:** creates an account, books and manages appointments, views available records, and reviews recorded payments.

Role permissions must restrict users to the functions and hospital data needed for their work. Detailed permission matrices remain to be defined.

## 4. MVP Scope and Functional Requirements

The MVP includes a responsive web interface with the modules shown in the project overview image:

1. **Dashboard:** show useful operational summaries to authorized users. Exact metrics and dashboard layouts are TBD.
2. **Patient management:** support patient self-signup and staff access to patient profiles. Patient accounts become usable immediately after signup.
3. **Appointments:** let patients select an available doctor and time, book appointments, and cancel or reschedule them. Hospital users manage doctor availability and appointment operations.
4. **OPD management:** support outpatient visits and associated patient records.
5. **IPD and admissions:** support inpatient admissions and related records. Admission, transfer, and discharge details are TBD.
6. **Billing and payments:** create and manage hospital bills and record payments made at the hospital. The MVP does not process online payments.
7. **Laboratory management:** support test requests and results as part of hospital workflows. Detailed status and approval steps are TBD.
8. **Pharmacy management:** support medicine and prescription workflows. Detailed dispensing rules are TBD.
9. **Inventory management:** support hospital stock workflows, including relevant pharmacy inventory. Stock controls and alerts are TBD.
10. **Reports and analytics:** provide authorized users with hospital operational reports. Report definitions and export needs are TBD.

Patients can view records once the hospital adds them. The MVP does not require a separate native mobile app or third-party system integrations; these are proposed deferrals pending future prioritization.

## 5. Core Business Rules

- A hospital user may access only the data belonging to their hospital.
- The Super Admin can manage the platform across hospitals.
- Patient accounts are available immediately after self-signup.
- Patients may view records after hospital staff add them; no separate approval step is required.
- Patients may book available appointment slots and cancel or reschedule appointments.
- Payments in the MVP are recorded as paid at the hospital; online payment processing is excluded.
- The system must enforce role-based access and hospital data separation in every module, including dashboards and reports.

## 6. Non-Functional Requirements

- Provide secure sign-in and role-based access control.
- Encrypt connections using HTTPS and protect patient data from cross-hospital access.
- Back up data regularly. Backup frequency, retention, and recovery targets are TBD.
- Support a multi-hospital deployment. Expected hospital count, concurrent users, uptime target, and response-time targets are TBD.
- Use the preferred stack: React frontend, Node.js with Express backend, and PostgreSQL relational database. Cloud hosting is preferred; provider and deployment details are TBD.
- Validate applicable Indian health-data and privacy requirements with qualified stakeholders before production use.

## 7. Out of Scope for MVP

- Processing payments online or storing payment credentials.
- Native iOS or Android applications.
- Integrations with external hospital, laboratory, pharmacy, insurance, or government systems.

These are proposed exclusions based on current direction and should be revisited if priorities change.

## 8. Success Measures

The stated MVP success criterion is that all listed workflows work for multiple hospitals while maintaining hospital-level data separation. The team should define measurable targets before launch, including pilot hospital count, successful patient signup and appointment completion, workflow completion rates, availability, and data recovery objectives.

## 9. Constraints, Assumptions, and Open Questions

**Constraints and preferences:** target country is India; preferred technology stack is React, Node.js/Express, and PostgreSQL; cloud hosting is preferred; MVP payments are recorded in person.

**Assumptions to validate:** hospital staff manage doctor availability and enter clinical, laboratory, pharmacy, inventory, and billing information. The web application will serve both staff and patients. Staff duties and permissions will vary by hospital role.

**Open questions:** define detailed workflows and permission rules for each module; patient identity matching and duplicate-account handling; appointment rules (such as slot duration, no-shows, and booking limits); billing and refund/adjustment rules; report contents; data retention and patient consent; expected scale and availability; backup retention and recovery targets; and the specific Indian regulatory and operational requirements that apply.

Operational and launch decisions are tracked in [operations-and-security.md](docs/specifications/operations-and-security.md). Vaibhav is assigned as Product Owner and Operations Owner; open targets and unassigned specialist roles remain launch blockers until approved. The document does not claim legal compliance or production readiness.

The [module workflow specification](docs/specifications/workflows.md) is approved as the workflow baseline. Its proposed decisions and unresolved fields, statuses, transitions, role grants, and report definitions still require explicit approval or deferral before implementation.

## 10. Acceptance Criteria

- Multiple hospitals can be configured on the platform.
- Hospital users cannot access another hospital's patient or operational data; the Super Admin can administer hospitals platform-wide.
- Patients can sign up, book an available appointment, cancel or reschedule it, and view records added by their hospital.
- Hospital users can complete the MVP workflows for OPD, IPD/admissions, billing and in-person payment recording, laboratory, pharmacy, inventory, dashboards, and reports.
- Role-based permissions, HTTPS, and regular backups are implemented and documented before production launch.
