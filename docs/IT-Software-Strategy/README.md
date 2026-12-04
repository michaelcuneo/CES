# IT Software Strategy — Client Engagement System

**Project author:** Ron Sharma  
**Status:** Prototype strategy for discussion and Anglicare IT assessment; not an approved implementation plan.

## Executive purpose
The Client Engagement System (CES) is a financial counselling **engagement layer**, not a replacement for CDS or the organisation's case-management system. It aims to make bookings, appointment reminders, client contact, no-show follow-up, welfare engagement, feedback and meaningful service reporting easier for staff across regional sites.

The working demo is a **private GitHub React + TypeScript + Vite prototype**, using fictional/de-identified data and local browser state. It is intentionally independent of live Microsoft accounts, Outlook, client databases and messaging providers. The demo is a way to agree on service design before engaging organisational IT on a supported architecture.

## Decisions and working direction
| Topic | Chosen working direction | Current state | Production decision |
|---|---|---|---|
| Development | Preserve and incrementally upgrade the existing prototype, one section at a time | In use | Approve code ownership, testing and release process |
| Staff login | Demonstrate direct sign-in and Microsoft 365 sign-in; avoid storing real credentials | Both demo flows only | Microsoft Entra ID SSO is preferred; assess whether separate direct login is necessary |
| App architecture | Keep user interface separate from service adapters | Initial adapters exist | IT to select approved hosting, API and storage |
| Outlook | Microsoft Graph as a potential calendar / approved shared-mailbox integration | Mock adapters only | Permissions, availability rules, mailbox ownership, data flow |
| SMS | Approved provider for two-way SMS, reminders, confirmations and follow-up | Mock send; demo history | Vendor, pricing, consent, delivery status, inbound replies |
| Feedback | Microsoft Forms link sent to clients by SMS after relevant engagement | Configurable link/mock sending | Form ownership, anonymity, response mapping and reporting approval |
| Reporting | Engagement, attendance, no-shows, welfare, safety and feedback; keep case management in CDS | Mainly demo data and local records | Data definitions, governance, export and access policy |
| Preferences | Staff-customisable Dashboard and display settings | Stored locally in demo | Central per-user preference storage if required |
| Privacy | Fictional data only until approved production safeguards | Prototype rule | Privacy, security, records and retention review |

## Operating principles
1. **Preserve, update and upgrade:** do not rebuild good screens merely to introduce integrations.
2. **Service-led requirements:** workflows should reflect financial counselling, not generic calendar software.
3. **Separation of concerns:** UI → approved backend/API → identity, calendar, communications and data services.
4. **No live client information in the demo:** never commit credentials, tokens or production data to GitHub.
5. **Staff choice within organisational controls:** personalisation never overrides permissions or communication safety restrictions.
6. **Progressive implementation:** demonstrate, agree, test, integrate and pilot before full rollout.

## Strategy documents
- [Architecture and Microsoft integration](Architecture-and-Microsoft-365.md)
- [Operational workflows and adoption](Workflows-and-Adoption.md)
- [Delivery roadmap and approval checklist](Roadmap-and-Decisions.md)
- Detailed per-screen implementation notes: [IT Notes](../IT-Notes/README.md)

## Governance
Anglicare IT and service leadership must review and approve identity/access, hosting, security, privacy, technology suppliers, procurement, operating costs, data ownership, retention, integration permissions and production support. Proposed services are **not confirmed procurements or approved deployments**.
