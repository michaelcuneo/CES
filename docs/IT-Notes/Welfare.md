# Welfare

Project Author: Ron Sharma

## Purpose

The Welfare section supports client follow-up after missed appointments and allows the use of safety-related or welfare-check actions when a client may need additional engagement.

## Current Demo

The current prototype includes:

- no-show case display;
- welfare check actions;
- safety concerns and notes;
- client-level interaction tracking;
- outcome and follow-up controls;
- communication and feedback request support for welfare cases.

The current section shows how the workflow could be structured but is not a production case-management or risk-management system.

## Future Production

A production implementation would require careful governance to support a sensitive area of client wellbeing and safety. Future requirements may include:

- role-based access to welfare records;
- strict privacy controls and access review;
- defined escalation procedures;
- staff-only note creation and approval patterns;
- integration with secure communication pathways;
- audit logging for sensitive welfare actions.

## IT Requirements

Anglicare IT should review:

- who is authorised to view welfare information;
- when safety flags should be visible and to whom;
- whether comments and notes are subject to review or moderation;
- how welfare follow-up interacts with case management and communication workflows;
- how retention and access logs are managed.

## Decisions Required

The organisation should clearly define:

- what constitutes a welfare check versus a crisis or emergency response;
- which staff roles can see or edit welfare data;
- what follow-up actions are permitted without managerial review;
- how sensitive information is stored and restricted;
- whether welfare decisions should be recorded in a separate backend system.

## Limitations

This area is intentionally handled as a demonstration and does not include fully enforced safety controls or automatic risk assessments.

The prototype should not be used to suggest that welfare or safety decisions are automatically generated or approved.

## Testing

Future testing should include:

- correct no-show and welfare-check actions;
- access restrictions by role and site;
- safety note integrity and audit trail;
- communication restrictions and privacy checks;
- case escalation and closure processes.

## Dependencies

Welfare depends on:

- booking records and no-show statuses;
- client records and safety flags;
- communication workflows for follow-up;
- future approval of data handling and access rules by Anglicare IT.
