# Settings

Project Author: Ron Sharma

## Purpose

The Settings section is a configuration area where demonstration preferences, communication controls, welfare settings, reporting controls and user-access concepts are presented in a prototype format.

## Current Demo

The current prototype includes a range of setting categories, including:

- People & Access
- Workflow & Display
- Welfare Settings
- Communication
- Dashboard Preferences
- Reporting Controls

The settings area includes prototype controls for:

- staff roles and permissions;
- site and team assignment;
- dashboard preferences and display options;
- communication settings and templates;
- branding and dashboard art configuration;
- welfare safety controls;
- reporting controls and filters.

Not all settings are persisted in a production-ready way. Some are local UI preferences and others are demonstration-only toggles.

## Future Production

A production implementation would need a more controlled configuration model that distinguishes between:

- user preferences;
- organisation-wide settings;
- administrator-only controls;
- role-based access rules;
- deployment environment settings.

Production settings should be protected by a secure administration layer and backed by audit logging.

## IT Requirements

Anglicare IT should review:

- whether settings are centrally managed or per-user;
- which settings are organisational defaults versus individual preferences;
- who can edit them;
- how changes are logged and deprecated;
- which settings are security-sensitive;
- how configuration governance is handled during development and deployment.

## Decisions Required

The organisation should decide:

- which settings belong in the application itself;
- which settings are maintained in Azure or Microsoft 365 services;
- whether staff can change their own preferences without administrator approval;
- which configuration changes should be restricted by role;
- how versioning and recovery will be handled for configuration changes.

## Limitations

The settings prototype does not represent a production administrative control plane. It is currently a user interface layer showing what could be configured in a future system.

Notes and changes can be interface-only and may not be enforced in backend logic.

## Testing

Future testing should include:

- permission enforcement for admin-only settings;
- role-based visibility and editing restrictions;
- correct saving or resetting of user preferences;
- validation of communication and welfare configuration changes;
- change logging and audit review;
- safe configuration rollback or restore behaviour.

## Dependencies

Settings depends on:

- staff access structures and role definitions;
- reporting configuration decisions;
- communication and welfare workflows;
- approved Microsoft or Azure hosting models.
