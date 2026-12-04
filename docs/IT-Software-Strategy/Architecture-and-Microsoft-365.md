# Architecture and Microsoft 365 Integration Strategy

**Project author: Ron Sharma**  
**Status:** Proposed integration direction — subject to Anglicare IT review.

## 1. Target architecture
The existing React/TypeScript interface remains the client-facing application. Business workflow logic should be extracted into maintainable services where appropriate. Production would use an approved backend/API to enforce authentication, role authorisation, validation, auditability and interactions with approved external systems. The backend would use an approved database and managed operational controls. Do **not** assume Azure or Power Apps is already selected as the final implementation: Microsoft Azure / Power Platform options must be evaluated for cost, licensing, compatibility, governance and ongoing maintenance.

Data flow concept:
```text
Financial Counsellor / Reception / Manager
        ↓
Client Engagement System user interface
        ↓ authenticated requests
Approved application backend / API + policy enforcement
        ├─ Approved engagement records database / configuration
        ├─ Microsoft Entra ID (staff identity)
        ├─ Microsoft Graph (approved Outlook calendar/mailbox operations)
        ├─ SMS provider (send, delivery receipts, inbound responses)
        └─ Microsoft Forms feedback link / approved responses integration
```
CDS/case management remains the source for formal case notes and counselling records, unless a later approved integration defines specific, minimal exchange points.

## 2. Identity — Microsoft Entra ID
**Current demo:** simulated direct login and simulated Microsoft 365 login; no authentication, MFA enforcement or production session. Existing People & Access settings demonstrate role concepts rather than securing an API.

**Preferred production direction:** staff sign in using organisational Microsoft 365 identities through Entra ID and approved sign-in protocols. Conditional Access and MFA should follow organisational policy. Establish account provisioning/deprovisioning, role/site/team assignments and audit requirements. Server-side policy must enforce access to data and actions; hiding a UI element is not authorisation.

**Open decision:** direct username/password login is retained in the *demo* to illustrate options similar to EmployeeConnect, but it should not be assumed to remain in production. Separate passwords create operational and security burdens; Anglicare IT must decide whether there is a justified exception and approved implementation.

## 3. Microsoft Graph — Outlook calendars and mailbox
**Current demo:** calendar interface and service adapter mock; no read/write access to Outlook, no real calendar reservations, and no access to any organisational mailbox.

**Proposed workflow:** staff select a suitable appointment slot → CES validates staff/site/client workflow → approved backend checks calendar availability → creates or updates an approved calendar event → CES stores the external event identifier and internal booking identifier → cancellations/reschedules update both systems reliably. Define idempotency to avoid duplicate entries, time zones, conflict detection, error recovery and who can see calendar contents.

**Approved/shared mailbox:** determine whether CES needs to open Outlook with a pre-filled message, log metadata, or synchronise email activity from a specified shared mailbox. Minimise email-body copying and avoid broad Graph permissions. IT approves tenancy permissions, consent model and mailbox ownership.

## 4. SMS provider
**Current demo:** adapter returns a simulated success; locally stored records are not proof of message delivery.

**Proposed workflow:** template-driven confirmations, reminders, consent, welfare contact and feedback invitation; individual or automated triggers only where approved. The external provider must support outbound messages, delivery receipts, incoming replies and appropriate identity/number handling if two-way communication is required.

**Controls:** lawful consent / contact preference, SMS costs and rate limits, deduplication, opt-out handling where applicable, approved sender identity, message error states, confidential/safety restrictions, auditability, retention and incident handling. Avoid revealing sensitive details in SMS content.

## 5. Microsoft Forms — feedback
**Current demo:** an administrator-configured Forms URL can be inserted into an SMS. The current forms adapter does not create a new Microsoft Form or retrieve live responses.

**Working direction:** Anglicare retains ownership of the approved feedback form; CES supplies a link after a relevant session and can record that an invitation was issued. Any response integration or client/booking matching needs explicit privacy and survey-anonymity decisions. Consider whether forms should be anonymous, whether a unique token is appropriate, what consent is required, and how aggregated reporting will work. Never assume answers can be automatically attributed to named clients.

## 6. Azure / Power Platform and hosting
IT should assess potential Azure-hosted application/backend/data options and compatibility with approved Microsoft 365 services. The earlier Power Apps/Power Platform concept is a legitimate alternative or supporting component, but the existing React prototype is *not* a deployed Power App. Compare reusing this frontend versus rebuilding workflows in Power Apps only if a documented evaluation justifies it.

Decide on environments (development/testing/production), secrets management, identity, data residency, backups, disaster recovery, monitoring, support ownership, security review, logging, CI/CD and change controls. Do not store credentials in the repository or browser local storage.

## 7. Client data, permissions and safety
Store only the minimum engagement information needed. Distinguish internal booking and communication records from formal counselling case records. Define which system owns client identity, contact details, appointment status and feedback outcomes. Clarify duplicate resolution, access by site/team, restricted contact, sensitive welfare/safety flags, auditability, retention and deletion. Use synthetic data during demonstrations.

## 8. Integration contracts and acceptance criteria
For each integration document: purpose; data fields in/out; source of truth; events/triggers; authentication; error/retry; logging; permissions; privacy; cost; rate limits; test cases; support and vendor responsibilities. Nothing should go live merely because the demo UI appears operational.
