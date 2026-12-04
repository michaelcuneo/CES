## Confirmed client panel — distinct Rebook action (18 November 2026)

**Author: Ron Sharma | FCIF Client Engagement System**

The client panel retains **Book Next** as a primary action for an attended counselling appointment. **More Options → Rebook (No Show)** is separate and is used when a confirmed appointment was missed and the client later requests a replacement booking.

- Staff select **Rebook (No Show)** and apply it, then record the reason and optional comments. They choose Pending or Confirmed and select an available replacement calendar time.
- The original appointment is marked **No Show only once the replacement is successfully saved**. Its original date/time, reason, comments and action history remain intact. If the replacement workflow is cancelled, the original booking is not changed.
- The replacement is a separate linked client appointment, with the original session number rather than an additional attended session. **No attendance is recorded** by this action.
- History must include separate **No Show recorded** and **Rebook completed** events for No Show, Welfare, Reporting and client journey summaries. An original No Show must not disappear when the client re-engages.
- **Book Next** remains the attended-session workflow, and old remembered Quick Action preferences are migrated so existing Book Next selections do not silently turn into No Show rebooking.
- Prototype actions use local appointment state; production requires validated calendar availability, transactional booking/status updates, role permissions and durable audit records.

# Confirmed Bookings

Project Author: Ron Sharma

## Purpose

The Confirmed Bookings section provides a view of appointments already accepted and in progress, with associated client information and follow-up options.

## Current Demo

The current prototype includes:

- a confirmed booking list based on the booking data store;
- client selection and detail display;
- attendance and feedback request access;
- booking status handling across the prototype workflow;
- links to rebooking or follow-up actions where relevant.

This section is used to illustrate the confirmed appointment status flow, but it does not connect to a live appointment system or production scheduling backend.

## Future Production

Production requirements likely include:

- attendance and no-show status synchronisation;
- repeated appointment tracking;
- rebooking and cancellation workflows;
- access to relevant welfare and communication actions;
- consistent case or client history updates;
- audit trail of status and outcome changes.

## IT Requirements

Anglicare IT should review:

- which system controls the final confirmed booking state;
- how attendance, no-show and rescheduling are logged;
- whether cancellations and rebooking trigger message or reminder actions;
- how client and staff site restrictions are enforced;
- whether confirmed records are linked to a wider case-management or reporting flow.

## Decisions Required

The application should not assume that confirmed status is final without review. Future decisions are needed on:

- what constitutes a confirmed appointment in production;
- how no-show events are classified and escalated;
- how follow-on appointments are created;
- how confirmed bookings connect to welfare and SMS workflows;
- what actions are available to different employee roles.

## Limitations

The current confirmed bookings section is a demonstration screen and not a production booking ledger. It does not presently enforce permissions or connect to external operational systems.

## Testing

Future testing should include:

- state transitions from pending to confirmed;
- no-show and attendance handling;
- consistency with messages and welfare workflows;
- rebooking and cancellation flows;
- permission-based access if role restrictions are introduced.

## Dependencies

Confirmed Bookings depends on:

- the booking record model;
- the pending bookings workflow;
- communication and welfare follow-up flows;
- future reporting and data-source architecture.


## Confirmed actions and rebooking distinction — November 2026

- **Visible actions:** Attended, Book Next Session, No Show and Feedback, in that sequence. The current feedback request workflow is retained.
- **More Options:** Welfare, Safety Concern and Cancel are available through a nearby dropdown instead of taking up space in the main action row.
- **Book Next Session:** Treats the current confirmed financial counselling appointment as **Attended**, preserves that session, and opens the existing booking calendar immediately, **without a reason/comments dialog**, for a **new, subsequent FC session**. It does not replace the original booking.
- **Different from Pending Rebook:** An unconfirmed Pending booking is not an attended FC session. Pending rebooking is recorded as No Show with the reason **Client rebooked appointment** and optional explanatory comments. Cancellation has its own separate action.
- **Validation:** Confirm the attended-session count, new session number, feedback behaviour, and no-show/welfare reporting across the end-to-end workflow before signing off.
