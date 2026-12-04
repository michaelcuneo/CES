# Delivery Roadmap, Dependencies and Decisions

**Project author: Ron Sharma**  
**Status:** Planning proposal; timing, budget and scope are not approved here.

## Current baseline
A private React + TypeScript + Vite prototype has been built with Login & Access, Dashboard, SMS/Email, Bookings, Pending, Confirmed, Welfare, Settings and Reporting pages. It relies on dummy data and some local browser persistence. Microsoft authentication, Outlook, SMS and Microsoft Forms actions are mocked or link-based. Its detailed page descriptions live in `docs/IT-Notes/`.

The FCIF Innovation Seed Grant supporting the project was approximately **AUD $77,000** in the user's project planning. This is background context, **not** a claim that all Azure services, ongoing licences or integration purchases are funded or approved. The original planning explored roughly AUD $40,000 for software and AUD $15,000 for non-software items; financial figures should be validated against the actual approved grant agreement and procurement documents.

## Stage 1 — Define and refine prototype
- Review one page at a time with staff.
- Preserve existing code/design where suitable; upgrade rather than rebuild.
- Keep working code and its IT Notes synchronised and committed to private GitHub.
- Validate interactions, calculations, statuses and staff needs using synthetic data.
- Record open questions and avoid assumptions about organisational systems.

**Exit criterion:** agreed demonstration workflows and list of unresolved features.

## Stage 2 — Service, security and architecture review
- Consult Financial Counselling leads, Anglicare IT, privacy/security, records and procurement.
- Confirm system boundary against CDS.
- Agree client identifiers, data ownership, role/site access, contact consent and safety restrictions.
- Compare Azure-hosted React/API approach against Power Platform options for fit, licensing, operational support and vendor constraints.
- Confirm SMS supplier approach, Outlook/Graph permissions, approved Forms ownership, hosting and data residency.

**Exit criterion:** approved scope/architecture, integration responsibility matrix and supplier/licensing estimates.

## Stage 3 — Build integrations in a non-production environment
Suggested priority:
1. Authenticated staff identity and enforced access controls.
2. Central data and preference storage with validation/audit.
3. Outlook/calendar integration with safe synchronisation.
4. Approved SMS provider with delivery and reply handling.
5. Feedback Forms workflow and reporting boundaries.
6. Operational monitoring, backup and security controls.

Automated reminders or welfare communications must not go live before triggers, opt-out, safety restrictions and error recovery are approved.

**Exit criterion:** integration tests and security acceptance.

## Stage 4 — Controlled pilot and training
Pilot within approved site/team scope with training and staff support. Establish measures of appointment attendance, avoidable no-shows, messaging reliability, timely follow-up, accessibility, staff workload and data quality. Collect feedback and adjust workflows before expansion.

**Exit criterion:** service leader and IT decision on deployment readiness.

## Open decisions / approval register
| Decision | Owner to confirm | Current position |
|---|---|---|
| Production SSO and direct login policy | Anglicare IT / identity team | Entra ID preferred, direct login only demo |
| Host platform: Azure React/API or Power Platform | Anglicare IT / architecture | Open |
| Database, retention and data residency | IT / privacy / records | Open |
| Roles, sites, overrides and audit | IT / service managers | Proposed in demo, not enforced |
| Source of truth for client/booking records and CDS links | Service owner / IT | Open |
| Calendar and mailbox permissions | Microsoft 365 admins | Graph approach proposed |
| SMS vendor, numbers, costs and consent | Procurement / IT / service | Open |
| Form ownership, anonymity, reportability | Service owner / privacy | Microsoft Forms approach proposed |
| KPI definitions and reporting/export access | Service leaders / funding/reporting | Open |
| Support ownership and recurring costs | Management / IT | Open |
| Formal pilot schedule and rollout | Project sponsor / management | Open |

## Minimum release safeguards
No real client data in the prototype; no secrets in GitHub; access enforcement; approved messaging/contact policies; reliable handling of failures; documented data retention; testing and user acceptance; technical support arrangements; change control and rollback.
