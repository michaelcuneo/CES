## IT handover summary for review — 18 November 2026

**Reviewed by / document author:** Ron Sharma — FCIF Client Engagement System.

**Purpose and screen:** Pending Bookings is the staff worklist for appointments awaiting confirmation or further action. Staff can use date/calendar views, see client and appointment details, open SMS, confirm, rebook, cancel, record No Show, and access Welfare and Safety. Essential Date & time, Client and Actions must remain visible; optional communication display may be hidden.

**Distinct outcomes:** A pending **Rebook** creates a replacement appointment without recording an attended session. Preserve the original booking and its relevant No Show/rebook outcome and comments according to the existing Pending rules. Client-cancelled and staff-cancelled appointments have distinct labels and remain visible for review; cancellation must not automatically count as a No Show. No Show records require reason/comments, with welfare follow-up available as a separate next action.

**Reminder safeguard:** Review reminder opens an editable SMS draft. Sending is recorded through the communication workflow, but a requested/queued reminder is not proof of delivery. In production show **"Reminder successfully sent"** only after confirmed SMS delivery, **"Reminder sent – not received"** when sent but delivery is unconfirmed or failed, and **"Reminder not sent"** when sending fails. Persist provider status and audit data; do not report a demo send as genuine delivery.

**Production and scope:** Outlook/Graph, a shared appointment store, an approved two-way SMS provider, safeguarding rules, access permissions and an audit history are required. Welfare and Reporting retain ownership of their detailed processes. The current prototype remains a fictional browser-local demonstration.

## Pending screen completion review — November 2026

- **Actions must never disappear because of old saved browser preferences.** The mandatory column order is Date & time, Client, Actions, Communication; Communication alone may be hidden. Actions includes Rebook, staff Cancel, No Show, Welfare and Safety plus applicable confirmation actions. The same essential options are present in View Details.
- **Cancellation versus No Show:** Client cancelled and Staff cancelled are distinct status labels, and cancelled appointments remain visible in the pending/cancellation worklist. Only bookings whose status is No Show count in the No Show tally. The No Show workflow prompts for reason/comments; cancellation should not be silently reclassified as a missed appointment.
- **Demo activity trail:** Recording No Show or cancellation appends an in-browser event noting when the status changed, the scheduled appointment date/time and whether a reminder was recorded (including its timestamp when available). Pending Client Details and Welfare Engagement History can display the trail. This is **not** an automatic CDS case note or evidence of actual SMS delivery. Production write-back must be authorised, privacy-reviewed, audited and consent/permissions checked; IT must decide the final schema and templates.
- **Reports in context:** Bookings, Pending, Confirmed and Welfare headings now provide **in-page report previews**, based on their current displayed appointment records and status. A button opens the corresponding area of the existing Reporting module for the detailed report, rather than duplicating the full report engine. The previews are fictional and local to the browser.
- **Heading/menu interaction:** Pending's raised heading can be pressed anywhere to toggle the dropdown and shows depressed feedback. Other relevant booking headings dismiss their dropdown when the user clicks elsewhere or presses Escape.
- **Reminder:** Pending's reminder opens a prefilled editable SMS dialog. Staff may send unchanged, add an extra message or close without a send. The mock SMS adapter records a demo communication entry. Scheduling, verification and provider integration remain an IT decision.

**Important release check:** Run the TypeScript/Vite build in Codespaces and test the action column after a reload with old local preferences, including the specific October 2026 records, before treating this interface as signed off.

## Latest Pending screen refinements — November 2026

**Layout:** Keep Date & time, Client, Communication and **Actions**. The former Follow-up column is folded into Actions: No Show, Welfare, Safety, Rebook, staff Cancel and available confirmation shortcuts are together. The original client details drawer still provides Cancel Appointment (Staff). The action requires explicit confirmation, records `cancellationSource: "staff"`, and shows a red **Staff cancelled** status; an incoming client cancellation stays distinctly labelled **Client cancelled**. Both remain visible in the pending/cancellation worklist for staff review. A cancelled appointment cannot have a new reminder initiated from this row.

**Reminders:** Selecting Review reminder opens a prefilled SMS preview using the appointment date, time and recipient number. Staff may edit or add wording, send the draft unchanged or close without sending. The demo uses a mock SMS adapter only; successful demo sends record the full message in Communication Record and mark the booking reminder as recorded. Production IT must supply an approved provider, verified delivery status, client contact preferences/consent, audit trail, access controls, configurable template, and reliable scheduled sending. Whether reminders are automatically queued by schedule or only staff-triggered is a production policy decision; there must be no undocumented automatic external sends in the prototype.

**Navigation:** Date arrow buttons now have a visible pressed/depressed interaction, consistent with the other booking calendar controls, and keyboard focus indication.

**Testing:** Confirm existing browser-local pending column layout preferences migrate to the four-column layout without hiding mandatory Date & time and Client columns. Confirm previously booked and cancelled records are not lost. Check staff/client cancellation badges, overlap with follow-up actions, editable SMS preview, no send on modal dismissal, and mock send history. Validate the Codespaces build before treating the changes as proven.

# Pending Bookings

Project Author: Ron Sharma

## Purpose

The Pending Bookings section displays appointments requiring confirmation or further action before they are fully progressed.

## Current Demo

The current prototype includes a pending bookings screen with:

- client and appointment detail display;
- status-based filtering and tracking;
- confirmation or action flows from the UI;
- linkages to client rebooking and reminder workflows;
- date and time presentation consistent with the booking records.

This section is built on the same local booking dataset used elsewhere in the prototype and is not yet bound to a live scheduling or approval system.

## Future Production

Production requirements may include:

- real-time appointment updates;
- staff and site permission checks;
- reminder scheduling and tracking;
- client confirmation and response handling;
- cancellation and no-show processing;
- reliable status transitions and audit logging.

## IT Requirements

Anglicare IT should review:

- source of truth for pending status;
- who can confirm or reject bookings;
- whether reminder and confirmation messages are sent through approved communication services;
- how pending bookings interact with calendars and scheduling systems;
- how status changes are logged and retained.

## Decisions Required

The prototype should not imply that pending bookings are automatically handled in production. The organisation will need to confirm:

- who is authorised to confirm or cancel an appointment;
- how reminders are triggered;
- whether pending appointments may be automatically reassigned;
- what happens when a pending booking is converted to confirmed, cancelled, attended or no-show.

## Limitations

The current pending bookings workflow is a demonstration layer and does not represent a live operational queue or business approval process.

## Testing

Future testing should include:

- correct pending item visibility;
- valid transitions to Confirmed or Cancelled states;
- reminder and communication triggers;
- staff-role restrictions;
- no-show and rebooking flows;
- consistent audit history.

## Dependencies

Pending Bookings depends on:

- the booking store and status values;
- communication workflows for reminders and follow-up;
- calendar or schedule integration in future production states;
- staff and authorisation rules defined by Anglicare IT.


## Pending Rebook versus Cancel — November 2026 clarification

- **Pending Rebook:** Saves the original pending appointment with status **No Show**, reason **Client rebooked appointment** and optional comments. The new appointment is booked separately. It must **not** count as an attended FC session.
- **Pending Cancel:** Remains a distinct cancellation action and status, not a No Show. Staff should use Cancel when cancelling the appointment rather than rebooking it.
- **Confirmed Rebook is different:** It preserves the current session as Attended and schedules the next FC session.
- **Testing:** Verify that the original No Show remains recorded after a new appointment is made and that cancelled appointments are not counted as No Shows.
