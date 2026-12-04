# Prototype architecture

## Purpose

This repository is a visual and workflow prototype for the Client Engagement System used in financial counselling.

The prototype uses dummy data only and is intentionally separated from real production integrations.

## Microsoft 365 compatibility

The application is structured so production integration can be added behind service adapters rather than rewriting the user interface.

### Microsoft Entra ID

Planned production use:
- staff authentication
- role-based access
- site/team access controls
- authorised override permissions

### Microsoft Graph / Outlook

Planned production use:
- read worker availability where approved
- reserve appointment slots
- update appointment status
- open or work with the approved/shared financial counselling mailbox where appropriate

The prototype does not store Outlook credentials or tokens.

### Microsoft Forms

Planned production use:
- feedback forms remain Microsoft Forms
- a feedback link can be selected/configured in the Client Engagement System
- the link is inserted into an SMS template
- the SMS is sent after the relevant client session
- response reporting can later be designed around approved integration options

### Azure

Planned production use:
- approved hosting
- backend/API services
- database/storage
- environment configuration
- monitoring and security controls

## SMS integration

SMS is treated as its own service boundary.

The prototype currently mocks:
- sending SMS
- templates
- communication categories
- feedback links
- welfare messages
- confirmations/reminders

Production will require an Anglicare-approved SMS provider and security review.

## Scope boundary

Client Engagement System is an engagement layer. It does not replace CDS/case management.

It is designed around:
- bookings
- pending/confirmed appointment workflow
- SMS/email engagement
- no-shows
- welfare follow-up
- safety controls
- feedback
- engagement reporting

## Data

Only dummy or de-identified demonstration data should be used in this repository.
