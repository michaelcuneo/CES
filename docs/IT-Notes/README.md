# IT Notes

Project Author: Ron Sharma

These documents explain how the Client Engagement System prototype currently functions, what remains simulated, and what Anglicare IT will need to assess before the platform is moved into a production Microsoft 365 and Azure environment.

## Purpose

The IT notes are intended to help future reviewers understand:

- the role of each application page;
- what is implemented in the current demo;
- what is still a visual mock-up or placeholder;
- what future Microsoft Azure and Microsoft 365 integration requirements may be needed;
- where security, privacy, access control and governance decisions require IT approval;
- which decisions are demonstration-only and should not be treated as approved production architecture.

## Document structure

Each section uses the same structure so the prototype can be reviewed consistently:

- Current Demo
- Future Production
- IT Requirements
- Decisions Required
- Limitations
- Testing
- Dependencies

This structure helps separate what is already available in the prototype from what must be designed and approved later by Anglicare IT.

## Scope

This documentation covers the following areas:

- Login & Access
- Dashboard
- SMS / Email
- Bookings
- Pending Bookings
- Confirmed Bookings
- Welfare
- Settings
- Reporting

## Important limitations

These notes describe the current demonstration application, not a production system. They should not be interpreted as approval of live integrations, identity configuration or Azure deployment decisions.

The prototype intentionally avoids:

- real authentication;
- external Microsoft or Azure connections;
- live client record storage;
- production session management;
- real credential handling.

## Review expectation

The documents should be used as an implementation guide for future review and design workshops. They help explain how the interface is structured today and identify what would need to be developed, approved and validated before production rollout.
