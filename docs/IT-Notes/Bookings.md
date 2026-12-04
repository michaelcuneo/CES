## IT handover review update — 18 November 2026

**Reviewed by / document author:** Ron Sharma — FCIF Client Engagement System.

**Reminder delivery safeguard (production requirement):** Keep the existing booking/reminder workflow when the SMS provider confirms successful delivery. The user-facing result should be **"Reminder successfully sent"** only when delivery is confirmed. Where a reminder was accepted/sent but delivery failed or has not been confirmed, distinguish **"Reminder sent – not received"** (delivery not confirmed/failed) from **"Reminder not sent"** (sending failed). Store the provider's sending and delivery events, timestamps, recipient, related booking and failure reason when available in the Communication Record; do not treat SMS submission alone as confirmed receipt. An unknown/pending delivery state should remain reviewable rather than silently marked successful. These are IT requirements, not live functionality in the prototype.

**Booking context:** Staff select existing/new clients, choose 60/90-minute slots, review optional details, and save to the appropriate appointment list. Outlook/Graph integration must verify availability again when saving and avoid duplicate sessions. Existing Quick Actions/remembered defaults remain unchanged when reminders succeed.

## Isolated 90-day practice test (October–December 2026)

The **existing** booking calendars are used for the demonstration; no second Outlook replica was built. From Dashboard, select **Practice Mode** to start an isolated test. The staff Booking calendar can browse weeks spanning **1 October to 31 December 2026**; dates outside the quarter cannot be selected. Pending and Confirmed date filters also begin within the test period. The Self-Booking Portal displays the available weekdays throughout the same quarter, temporarily overriding its normal 1–14-day booking-window and minimum-notice limits **only in Practice Mode**. Daily capacity, overlap and other booking safeguards still apply.

Practice Mode starts with empty fictional bookings, counts up to **50 created booking records** (including cancelled/rebooked records), and rejects a 51st booking with a clear reset instruction. It does not automatically erase work at the limit. **Reset Demo Data** clears the practice records when the tester deliberately confirms; **Exit Practice Mode** restores the previous main browser-local demo dataset. The cap of 50 fictional client records remains separate from the booking count. The quarter's date is simulated for navigation, not a real-time system-clock override for messaging or server operations.

No real Outlook, Microsoft Graph, calendar synchronization, SMS, customer identity, or production data storage is connected. The practice data is local to that browser and can be lost if browser storage is cleared. Validate all interactions in Codespaces before treating the prototype as tested.

# Bookings

Project Author: Ron Sharma

## Purpose

The Bookings section supports the scheduling and administration of financial counselling appointments, including new booking creation, client selection and session planning.

## Current Demo

The current prototype includes:

- client search and matching against local client records;
- duplicate client detection checks;
- date and time slot selection;
- duration selection for 60- or 90-minute bookings;
- manual session numbering and confirmation toggles;
- reminder and confirmation options;
- booking status assignment such as Pending, Confirmed or Attended;
- a calendar-style slot selection mechanism;
- rebooking from existing client records;
- saving bookings to the local booking store.

The section demonstrates the application's booking workflow and data shape without a live production scheduling backend.

### Booking Quick Actions — staff-specific defaults (prototype)

The existing Quick Actions panel now includes **Auto Fill Quick Actions**, which ticks confirmation, reminder, and consent plus Confirm booking while leaving Mark attended off by default. This avoids marking future appointments as already attended. Confirm booking and Mark attended remain mutually exclusive. When a user changes any Quick Action checkbox, a five-second inactivity timer displays a **Remember these Quick Actions** control; no preference is saved until the user explicitly selects Remember. The remembered combination is applied when future Bookings forms open, regardless of client, but is stored only in browser localStorage. These are **selected options**, not actual live SMS delivery, Outlook reservations or attendance events. A three-dot menu beside Bookings heading and another beside Quick Actions opens Settings → Workflow & Display → Bookings.

Settings provides the corresponding five checkboxes and explicit Save Quick Action defaults / Reset Quick Action defaults actions. Storage helper: `src/services/bookings/bookingQuickActionPreferences.ts`. Styles: `src/pages/Bookings/BookingsUpgrade.css`. The existing booking page layout was not redesigned.

## Future Production

A production version would require a more authoritative scheduling system and should be reviewed for integration with approved calendar and appointment services.

Potential requirements include:

- central appointment record storage;
- staff and site-level availability control;
- rebooking controls and cancellation history;
- duplicate appointment prevention;
- support for multiple appointment statuses and transitions;
- audit of booking changes.

## Outlook Integration

Anglicare IT should review whether Microsoft Graph or an approved Outlook-based calendar workflow should be used for:

- availability checking;
- event creation;
- rescheduling and cancellations;
- staff calendar visibility;
- time-zone handling.

The system should define which platform is authoritative for the appointment schedule and which platform is the engagement system record of truth.

## Data Requirements

The application currently tracks local booking information including:

- client identifier;
- client name and contact information;
- booking date and time;
- service duration;
- status;
- staff and site;
- session number;
- reminder and confirmation metadata.

Future production data models should support a more durable appointment lifecycle and full change history.

## Limitations

The current prototype does not include:

- live calendar integration;
- real availability checking against staff calendars;
- real-time scheduling conflict detection across systems;
- a production-grade booking API;
- guarantee that the UI data is authoritative in a live environment.

## Testing

- Auto Fill does not send messages or trigger appointments until Save booking.
- Remember prompt appears after five seconds without changes and does not persist unless selected.
- Saved defaults apply to new booking forms, can be edited/reset in Settings, and do not include client data.
- Confirm booking and Mark attended never become true at the same time.
- Both three-dot settings links open Workflow & Display → Bookings.

Future validation should include:

- successful booking creation;
- duplicate client detection checks;
- unavailability and slot conflict scenarios;
- rebooking flow validation;
- correct status transitions;
- reminder and confirmation option handling;
- data persistence and audit checks.

## Dependencies

The Bookings section depends on:

- the local dummy client list and booking store;
- the Dashboard summary metrics;
- communication workflows for reminder and confirmation messaging;
- future approved calendar or case-system integration.
