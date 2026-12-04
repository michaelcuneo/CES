# Reporting

Project Author: Ron Sharma

## Purpose

The Reporting section provides an overview of engagement and service-delivery metrics that can be reviewed in a prototype environment.

## Current Demo

The current prototype includes reporting-oriented functionality such as:

- period or date-based filtering;
- staff, team and site-related options;
- summary and output views;
- export-oriented activity such as print and CSV-related user actions;
- engagement and communication reporting using the prototype data model.

The reporting section reflects a demonstration approach to summarised performance and activity measurement rather than a production reporting platform.

## Future Production

A production reporting model should rely on reliable data sources and well-defined KPI logic. It should also support role-based visibility and privacy controls for sensitive operational information.

Likely requirements include:

- authoritative data warehouse or reporting database;
- validated KPI calculations;
- consistent client and appointment identifiers;
- secure exports and restricted access to sensitive fields;
- auditability and operational traceability.

## IT Requirements

Anglicare IT should assess:

- the authoritative source for reporting data;
- whether reporting is run from the application database or a separate reporting store;
- which staff groups may access certain reports;
- whether exports should be restricted or reviewed;
- how date filtering and cross-site reporting should be validated;
- how de-identification or privacy controls should be applied where required.

## Decisions Required

The organisation should decide:

- which metrics are operationally essential versus optional;
- how frequently reports should refresh;
- whether reporting data should be aggregated or record-level;
- which user roles may export or print data;
- whether reports should be used for internal management only or for external oversight.

## Limitations

The reporting section is a prototype and does not yet represent a fully approved operational reporting platform. Some figures may be drawn from dummy or demonstration data and should not be treated as production metrics.

## Testing

Future testing should include:

- correct KPI calculations;
- date and filter accuracy;
- consistent output for staff, site and team views;
- export constraints and correctness;
- access restrictions by user role;
- privacy and retention validation for sensitive data.

## Dependencies

Reporting depends on:

- booking, communication and welfare records;
- approved data sources and backend architecture;
- user role and access policies;
- future reporting and analytics governance decisions from Anglicare IT.
