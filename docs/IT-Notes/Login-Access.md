# Login & Access

Project Author: Ron Sharma

## Purpose

Provide a staff-facing sign-in area for the Client Engagement System and demonstrate how the application is expected to authenticate users in a future Anglicare environment.

The existing sign-in form has been visually tightened into a single centred, responsive staff login card. Direct login, Microsoft sign-in and all original prototype options remain in place. This is a presentation upgrade, not a security implementation.

The current prototype is intentionally simple and does not enforce real security boundaries.

## Current Demo

The implementation currently includes the following demonstration features:

- a direct login form with Username / Work Email and Password fields;
- a show/hide password control for the direct login form;
- a Remember Me checkbox that only behaves as a non-sensitive demonstration preference;
- a Forgot Password button that opens a modal explaining that password recovery will be managed by the approved system in production;
- a Sign In button with mock validation using a demonstration user account;
- a Microsoft sign-in option labelled "Sign in with Microsoft";
- a demo account creation page with username, password and confirm password fields;
- a mock successful login flow that sets a simple in-memory session and navigates to the Dashboard;
- a logout action that clears the demo session and returns the user to the login page;
- a header display that shows the active demonstration user after sign-in.

The prototype uses a fictional demonstration account in the login form:

- Username / Work Email: demo.staff@anglicare.local
- Password: DemoPassword123

This is only a demonstration credential to allow validation of the UI and session flow. It is not a real organisational credential.

## Future Production

Future production access should be designed around Anglicare's organisational identity model and approved Microsoft 365 environment.

Anglicare IT should review the following before any live implementation is approved:

- Microsoft Entra ID application registration;
- supported single sign-on architecture;
- user identity provisioning and deprovisioning;
- approval of allowed user groups and staff types;
- conditional access and security policies;
- multifactor authentication enforcement;
- session expiry and logout handling;
- secure token management;
- Azure hosting security and configuration.

The user experience should be aligned with familiar enterprise sign-in patterns, but the prototype does not introduce live external authentication or token exchange.

## Future Microsoft Entra ID

Anglicare IT should assess:

- application registration in the organisation's Microsoft Entra ID tenant;
- supported authentication flows for staff access;
- whether Microsoft 365 sign-in should be the primary login model;
- whether direct username/password sign-in remains necessary for exceptional access cases;
- how staff identity maps to approved employee accounts;
- how session expiry, sign-out and MFA are managed.

Production authentication should use Microsoft-supported approaches and approved organisational identity policies.

## Direct Login

The prototype includes a traditional direct login form for demonstration and review. This is not a production security mechanism.

Key considerations for IT review:

- whether direct username/password login is needed at all;
- whether separate credentials are permitted;
- how password resets are managed;
- how account lockout and monitoring are handled;
- how MFA will be enforced;
- how audit logs and failed-login events are recorded.

Do not assume a separate direct-login database is acceptable unless explicitly approved by Anglicare IT.

## Staff Permissions

The application currently anticipates staff roles such as:

- Reception
- Financial Counsellor
- Manager
- Administrator

These roles are represented in the settings prototype and help demonstrate access patterns, but they are not enforced as a production authorisation model.

In the future, permissions must be enforced in the backend and APIs, not only by hiding interface controls.

## Azure

Possible future Azure requirements include:

- approved hosting environment;
- secure configuration storage;
- backend services;
- authentication and session handling;
- monitoring and logging;
- deployment and recovery controls;
- access review and audit retention.

These components remain subject to Anglicare IT architecture approval.

## Limitations

The current implementation does not include:

- real Microsoft Entra ID integration;
- real token exchange;
- real user directory validation;
- real credential persistence;
- production access control enforcement;
- password reset workflows;
- role-based backend authorisation.

## Testing

Future validation should include:

- correct login and navigation to Dashboard;
- incorrect direct login message handling;
- expired or invalid demo session handling;
- successful Microsoft 365 demo sign-in flow;
- logout and return to login page;
- remember-me preference behaviour;
- Forgot Password dialog behaviour;
- no real credential storage or transmission.

## Dependencies

Login & Access depends on:

- the app header for user identity display;
- Dashboard navigation after successful sign-in;
- app-wide route structure;
- IT Notes for login-related system guidance.

## Decision status

All production authentication and Microsoft integration functions are currently:

Future implementation — not active in demo.
