# Client Engagement System

Financial Counselling Sector-Led Software Pilot

**Project author:** Ron Sharma

This private repository contains the working prototype for a Client Engagement System focused on appointments, client communication, no-shows, welfare follow-up, feedback and engagement reporting.

## Current prototype

The first build includes:

- React + TypeScript + Vite
- reusable application shell and navigation
- Dashboard
- SMS / Email
- Bookings
- Pending Bookings
- Confirmed Bookings
- Welfare
- Settings
- Reporting for appointments, engagement, Welfare, Safety, communication, feedback and client journeys
- configurable SMS-template concept
- dummy client and appointment data

## Microsoft 365 direction

The prototype is intentionally structured for later production integration with the organisation's Microsoft environment.

Planned integration boundaries include:

- Microsoft Entra ID for authentication and permissions
- Microsoft Graph for Outlook calendar integration
- approved shared Outlook mailbox workflow
- Microsoft Forms for client feedback links
- Microsoft Azure for production hosting, APIs and storage
- approved SMS provider for two-way messaging

See `docs/architecture.md` for the current architecture notes.

## Important

This is a prototype.

- Do not add real client information.
- Do not commit passwords, tokens, API keys or production credentials.
- Current Outlook, SMS and Microsoft Forms integrations are mocked.
- The design will continue to change as the workflow is reviewed.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```
