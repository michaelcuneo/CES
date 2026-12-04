# Self-Booking Portal — controlled client appointment availability

**Project author: Ron Sharma**

## Flexible booking window (November 2026)

- The staff portal and Self-Booking Settings both allow a precise **1–14 calendar-day booking window**. Typing 3 or 4 means the FC releases sessions up to 3 or 4 days ahead. Quick **1 week** and **2 weeks** buttons remain available.
- Minimum advance notice is a **separate 1–14 day setting**. The booking window is the latest allowed day; minimum notice is the earliest allowed day. E.g. notice 2 days + window 4 days means eligible weekdays are days 2–4 ahead.
- If minimum notice exceeds the booking window, show an explicit warning and no client bookable dates. This is preferable to silently changing either preference.
- Bookings cancelled within the window may reappear *only if the specific slot was already released*, the day is otherwise eligible, per-FC capacity remains and Outlook/internal time is free. Cancelled appointments outside the configured window must not be re-released to clients automatically.
- Both UI screens use the same local prototype settings storage. Future production must store these options per logged-in FC and ensure Outlook Graph synchronisation is live and healthy before publishing availability.

## Confirmed operational rules — 4 November 2026

These rules supersede any earlier note below that treats the daily limit as **self-bookings only**.

1. **One FC, one capacity:** Each logged-in financial counsellor has their own daily session limit (default **2**, optionally **3 or 4**) configured in their own login/user settings. Capacity must never be pooled across different financial counsellors. The existing single-staff, browser-local demo does **not** yet implement authenticated per-user settings or isolation.
2. **Every active booking reserves capacity:** Staff-entered **Pending**, staff-entered **Confirmed**, client self-booked **Confirmed**, and **Attended** sessions all count against that FC's daily limit. A Pending client may still attend, so do not free capacity until a valid **Cancelled** or **No Show** outcome. Cancelled and No Show records do not reserve future capacity.
3. **Cancellation and booking window:** Cancelling or marking No Show may free capacity, but the slot should only become bookable by a client if (a) self-booking is enabled, (b) the date falls within the FC's configured **1–14 calendar-day booking window** (with quick 1-week/2-week options), (c) minimum notice and selected weekdays allow it, (d) the FC has explicitly released that 90-minute session, (e) no other appointment or Outlook item conflicts, and (f) capacity remains. **Never auto-publish an arbitrary empty slot** merely because a booking was cancelled. Outside the window, preserve future release intentions as appropriate but do not display them publicly.
4. **Outlook is the availability source:** In production, check the FC's actual Microsoft Outlook/Graph calendar before presenting, releasing or confirming a session. Every overlapping busy Outlook appointment (including non-client work) blocks that time. Empty Outlook time is **eligible to be selected**, but is **not automatically public availability**; the FC must deliberately release a session.
5. **Outlook locking:** When an FC releases an eligible slot, the calendar must represent it as **FC Client Session Available** (with a clear distinguishable availability/hold status). Once a client confirms, turn that held session into an actual **Booked** 90-minute appointment, retain the lock in Outlook and mirror it in the Client Engagement System's Confirmed Bookings. A Pending booking remains reserved until cancelled/no-show. Avoid duplicate Outlook events and release stale holds appropriately when slots are withdrawn.
6. **Two-way synchronisation:** Changes in Outlook (busy events, moved or deleted events, cancellations) must reconcile with internal availability; changes in the Client Engagement System must update Outlook. Protect already confirmed bookings from accidental deletion or silent overwrites; flag conflicting external updates for staff review.
7. **Transaction safety:** A single server-side reservation operation must recheck Outlook availability, internal active bookings and per-FC daily capacity immediately before confirmation; handle races, Microsoft Graph write failures, retries, idempotency and time-zone correctness. Do not imply the browser-local prototype already provides this.
8. **Display:** Staff calendar shows booked appointments at their actual start times, clickable for their details, and does not allow a conflicting release. Overlapping unused choices remain hidden for clarity. The public portal shows only eligible FC-released unbooked sessions.
9. **Acceptance examples:** Two Pending/Confirmed staff bookings lock the FC's day; one Pending plus one client self-booking does the same; a booking on a different FC's calendar must **not** use this FC's capacity; busy Outlook time blocks release; an empty Outlook slot stays private until explicitly released; cancellation inside/outside the window behaves differently; cancellation outside minimum notice must not reopen client booking; confirmation converts the Outlook availability hold to Booked without double-creation.

**Current implementation boundary:** The demo uses a browser-local bookings store, simulated identities, and no connected Outlook/Graph service. Real Outlook synchronisation and independently persisted per-user capacity settings require IT implementation, integration and testing.

## Purpose
Offer a simple, controlled self-booking workflow: Financial Counsellors release selected 90-minute appointments on a calendar; clients choose from those released times through a reusable link; submitted appointments appear automatically under **Confirmed Bookings**. This is an engagement layer, not a replacement for case management.

## Daily self-booking capacity and uncluttered calendar — November 2026

- **Default daily cap: 2 confirmed client self-bookings.** Staff can change it to **3 or 4** under Self-Booking Settings or Portal settings. Two is a conservative workload default, not a clinically established burnout threshold. Higher limits show a workload advisory.
- **Count all active bookings of the assigned FC, including staff-created Pending, Confirmed, Attended and client self-booked Confirmed.** Do not count withdrawn releases, Cancelled or No Show bookings. On reaching the cap, no additional client confirmation or staff release is allowed for that date; remaining unbooked released slots stop appearing in the public and Available lists. The confirmed sessions remain locked and visible for management.
- **Hidden is not deleted.** Preserve additional released slots in storage so availability can resume after a relevant cancellation or increase of the limit, if still eligible.
- **Hide overlap instead of faded Blocked buttons.** When a 90-minute appointment is released, overlapping unselected 30-minute start buttons disappear in Day/Week slot selection; they return if the appointment is withdrawn. Existing selected/booked times remain visibly identifiable. Times conflicting with existing appointments are omitted from the release choices.
- **Calendar notice:** When the daily cap is met, show a brief explanation and direct staff to Confirmed Bookings. Do not present an interactive option to withdraw confirmed appointments.
- **Production handover:** Apply the daily cap and overlap constraints atomically in the server-side booking transaction. Browser-only checks are insufficient for multiple clients booking concurrently. The daily cap is a service-workload setting and must be assessed against actual staffing, other appointment sources and organisational policy.
- **Acceptance tests:** Publish one 90-minute slot and verify overlapping start buttons disappear. Withdraw it and verify they reappear. Confirm two different self-bookings on one date and verify all remaining public slots vanish, the calendar locks for further releases, and the two bookings remain in Confirmed Bookings. Cancel one booking and verify eligible availability resumes. Repeat for daily caps of 3 and 4, including previously saved settings and cross-tab views.

## One calendar across staff bookings and client self-booking — November 2026

- **Shared appointment records:** Both Bookings and Self-Booking Portal use the same appointment data. Existing Pending, Confirmed and Attended appointments, regardless of whether staff or clients created them, block overlapping booking starts in both screens.
- **Shared workload limit:** The default is **two active appointments per day total**, configurable to three or four. Count Pending, Confirmed and Attended from either booking source; exclude Cancelled and No Show. A completed booking does not become withdrawable merely because it was originally released in the Self-Booking Portal.
- **Visible booked times:** The staff portal calendar shows actual booked start times as **Booked**. Clicking Booked opens a details view of client name, date, time, duration, source, status and staff member. Other overlapping candidate times stay hidden.
- **Booking protection:** The shared booking store validates overlap and the daily cap before saving or rescheduling a booking. The normal Bookings calendar also blocks additional selection when the daily cap is reached. These measures are browser-demo safeguards only; production needs a shared backend with atomic booking validation.
- **Clean display:** The unbooked overlapping start buttons disappear after a release and reappear when an unbooked release is withdrawn, provided no other booking occupies the time. Booked appointments stay visible even when the daily cap is reached.
- **Terminology:** The availability summary heading is **FC Session Slots Available**, describing deliberately released FC session slots still open to client self-booking.
- **IT testing:** Save two staff bookings for one day and confirm they show as Booked in the portal, are clickable for details, and prevent a third staff or self-booking. Verify the same with one staff booking plus one client self-booking. After cancelling an appointment, confirm availability reopens only when there is no conflicting booking. Confirm that the full-day cap cannot be bypassed by changing from the portal to normal Bookings.
- **Future capacity model:** For multiple FCs or sites, IT must define capacity per staff member/calendared resource. The prototype currently assumes one FC calendar; production must store per-FC capacity under each authenticated user profile and must never enforce an organisation-wide daily cap.

## Staff usability and booking-protection rules — November 2026

1. **Plain-language labels:** The Available summary heading is **FC Session Slots Available**. It lists only future 90-minute appointments released by staff that are still bookable. Do not confuse these with all calendar times or confirmed bookings.
2. **Natural dropdown dismissal:** The Self-Booking Portal title dropdown sits immediately beside the title, has a tactile pressed appearance, opens Self-Booking Settings, and closes when staff click or tap anywhere outside the menu or press Escape.
3. **Confirmed booking lock:** Once a client self-confirms a released appointment, it must no longer appear in the withdrawable Available list. The underlying 90-minute period remains blocked, and clicking its calendar start time cannot withdraw it. Do not offer Withdraw for a confirmed booking. Staff manage any cancellation through **Confirmed self-booked → Manage confirmed bookings** or directly via **Confirmed Bookings**.
4. **Protect the slot in data updates:** Changes to portal settings must not accidentally remove previously released slots that now correspond to Confirmed or Attended bookings. The prototype enforces this in the calendar, withdrawal handler and saved settings. A real deployment must enforce it transactionally on the server and handle concurrent client booking.
5. **Working days only:** The interface offers Monday–Friday choices. Do not present weekend controls or unnecessary weekend warnings; weekday availability is configurable within Self-Booking Settings.
6. **Ergonomic consistency:** Keep dropdowns close to their headings, make controls visibly press in, remove redundant instructional text and make all open overlays dismiss naturally.
7. **Testing:** Publish a slot; confirm it from the client demo; verify it moves out of Available and into Confirmed self-booked/Confirmed Bookings; attempt withdrawal from calendar and any available summaries; verify it stays locked; adjust settings and ensure it remains locked; cancel it from Confirmed Bookings and verify subsequent treatment follows booking rules. Check click-outside/Escape dismissal and weekday-only presentation.

## Quick withdrawal from Available appointments

Within the Calendar Availability summary, selecting **Available** shows each published unbooked 90-minute appointment and a **Withdraw** button. Staff can withdraw that time directly from the summary without finding it again in the day/week grid. The count updates immediately and overlapping starts become selectable again. An appointment with an actual conflicting booking cannot be withdrawn here; confirmed appointments must be cancelled under Confirmed Bookings.

## FC selection locks a 90-minute availability block

**Final staff interaction:** Day and Week views offer 30-minute **start-time buttons** (9:00 AM, 9:30 AM, 10:00 AM … 3:00 PM), not 13 pre-published 90-minute sessions. The FC clicks a start time to **publish one 90-minute appointment**. For example, choosing **10:00 AM** publishes **10:00–11:30 AM** and immediately prevents selecting overlapping starts such as 9:00, 9:30, 10:30 and 11:00. A new start at **11:30 AM** remains possible. Clicking a selected, unbooked slot again withdraws it and re-enables start times it had blocked.

The **Available** card lists only the published 90-minute blocks (e.g., **10:00–11:30 AM**), not unselected start choices. Those same published blocks appear on the client portal. When a client confirms one, its interval remains blocked; staff manage cancellation from Confirmed Bookings. Existing locally saved overlapping selections are normalised in saved order, retaining the first selection and suppressing overlapping releases. The prototype still has no shared Outlook/Graph calendar service or production booking guarantees.

**Sidebar:** The Hidden tabs expander is not displayed when no tabs are hidden. It appears when a tab is hidden, so the user can restore it. General Settings → Sidebar Preferences can also show or hide tabs.

## October 2026 refinements — checkbox alignment, time ranges and sidebar controls

- In Portal Settings and the dedicated Self-Booking Settings screen, weekday and enabled switches use compact rows. Their tick boxes appear immediately **after** weekday names or option labels rather than at a wide column gap.
- Calendar summary wording is now **Available**, replacing **Bookable now**. Appointment lists and slot buttons display the full 90-minute interval (for example **9:00 AM – 10:30 AM**), not only the start time. The selected day/week rules and overlap checks remain unchanged.
- The Reporting overview uses the same **Available** label for currently bookable appointments, while keeping Published appointment slots as a separate reporting metric.
- Staff can hide or restore sidebar tabs using **Settings → Sidebar Preferences**, which lists all tabs and their visible/hidden states. Right-click a sidebar tab to hide it; open **Hidden tabs** beneath navigation to restore it, including by right-clicking a hidden item. Sidebar dragging and persistent order remain in place. **Settings cannot be hidden** so staff always have a recovery path.
- The legacy Self-Booking-specific sidebar visibility preference still controls the portal tab, independently from general tab visibility. When the portal visibility setting is off, Hidden tabs sends staff to Portal Settings to re-enable it.
- All these settings are browser-local prototype preferences; they do not change another staff member's data or remotely manage live permissions.

## Staff preferences and navigation (October 2026)
- Staff can choose **Monday, Tuesday, Wednesday, Thursday and/or Friday** in Settings → Self-Booking Portal. Saturday and Sunday are never offered, including in Day View. An FC can also tick the same weekdays under the portal's collapsible **Portal settings** section.
- The staff calendar defaults to a **single eligible day**, with Previous available day / Next available day navigation. Week View uses only selected weekdays. Both views enforce starts from 9 AM through 3 PM for fixed 90-minute sessions.
- Only one published 90-minute block may occupy a time interval. FC selection immediately blocks other overlapping start times; client confirmation turns that published block into a confirmed appointment.
- **Calendar availability**, **Portal settings** and **Shareable link** headings each include Minimise / Show controls. They remember their collapsed state in browser storage. A three-dot menu near Self-Booking Portal opens the dedicated Settings section.
- The dedicated Settings section manages enabled/paused status, weekday availability, notice/window, reminder preferences and a separate **Show Self-Booking Portal in sidebar** switch. Hiding the sidebar item preserves the portal and its settings; access remains under Settings.
- Staff can drag sidebar tabs to reorder them. Order is browser-local, persistent and can be reset from Self-Booking Settings. The initial menu preference places Self-Booking Portal above Dashboard; Dashboard still remains the sign-in landing page.
- The minimum notice setting is explained on both surfaces: e.g., a three-day notice period prevents new appointments within the next three calendar days.
- The Outlook-style display is **not** live-connected to Outlook. Production needs Microsoft Graph/approved calendar access, validation and atomic booking before external self-booking is safe.

## Calendar summary upgrade
The staff Calendar Availability panel now displays a **Day / Week** selector. Two clickable figures — **Bookable now** and **Confirmed self-booked** — appear immediately below the heading. Figures and expandable appointment lists are limited to the selected day or Monday–Friday week. The calendar shows appointment starts at 9:00 AM through 3:00 PM in 30-minute increments for 90-minute appointments; a 3:00 PM start ends at 4:30 PM. Weekends are not bookable. The Released/Published total has moved to the Reporting overview, where self-booking metrics follow the selected reporting period.

## User experience
- **Staff entry point:** sidebar → Self-Booking Portal, or Settings → Self-Booking Portal.
- **Calendar:** the Financial Counsellor selects a day, then toggles 90-minute start times on/off. Only deliberately released start times are shown to the client. Slots conflicting with current Pending, Confirmed or Attended bookings cannot be released or booked.
- **Booking notice and booking window:** configurable minimum notice (default three **calendar** days), and a book-ahead window of any 1–14 days (e.g. 3 or 4), with quick 7-day/14-day choices. Date selection respects both conditions. There is no automatic link expiration.
- **Persistent link:** the same demo URL is shown in a copy field. FCs control availability and can pause or resume their client portal. **This prototype URL is not a working externally shared booking link.** A separate browser cannot read the FC's local storage.
- **Availability summary:** two clickable counts under Calendar Availability: currently bookable slots and confirmed self-bookings, scoped to the selected day or week. Published-slot totals are reported on the Reporting page.
- **Client page:** public-style, mobile-friendly preview without the staff sidebar. A client chooses an available date/time and enters basic name, phone, optional email, date of birth and address (fictional values only).
- **Confirmation:** records a 90-minute booking in the existing booking store with status **Confirmed** and source **Client Self-Booking**; the record appears in Confirmed Bookings, including the source label.
- **Locked slots:** FC cannot withdraw a released slot that matches a confirmed appointment. They must cancel the appointment from Confirmed Bookings, which records a staff cancellation; a published slot becomes bookable again if still eligible.
- **Reminder preference:** the portal has a reminder-enabled toggle and timing choice. The new appointment records **reminderRequested**, *not* a sent reminder. No automatic reminder or SMS has been sent and no calendar is actually reserved.

## Application architecture
- `src/pages/SelfBookingPortal/SelfBookingPortal.tsx`: FC calendar controls and isolated demo client preview.
- `src/pages/SelfBookingPortal/SelfBookingPortal.css`: scoped styles using the system's existing CSS variables.
- `src/services/bookings/selfBookingStore.ts`: browser-local portal configuration, date window rules, slot availability, conflict checks and demonstration booking creation.
- `src/services/bookings/bookingStore.ts`: existing booking persistence and updates; the new entry uses the existing booking shape with optional source and reminder-request metadata.
- `src/pages/ConfirmedBookings/ConfirmedBookings.tsx`: identifies client self-bookings and provides an explicit Cancel Appointment action.
- `src/pages/Settings/Settings.tsx`: Self-Booking Portal settings shortcut.
- `src/App.tsx`: staff route `/self-booking`, separate demo client route `/self-booking/book`.

## Important production constraints
**Do not share the demo link with actual clients or collect client information.** Browser localStorage is not shared among users or devices and has no real access controls. The demo cannot guarantee atomic reservations across browsers. In production, the public page will require secure web hosting, a real backend API, server-side authorisation for FC availability edits, a database with atomic booking transactions, calendar conflict and free/busy synchronisation via approved Microsoft Graph/Outlook access, messaging via an approved two-way SMS provider, privacy notices and consent/safety controls. Only then can it function like a real Calendly-style public link.

## Pending decisions
- Exact identity of staff calendar owners, sites, availability/business-hours rules and public portal URL.
- Whether the default minimum notice is three calendar days or 72 hours.
- Whether the book-ahead period is 7 or 14 days by default (the demo currently starts at 14).
- SMS confirmation templates and scheduler/notification ownership.
- Whether self-booking is for new clients, returning clients, or both; fields required for each, safeguards against unsafe contact and duplicate records.
- Cancellation/reschedule notification policies and reminders for released slots.
- Whether Microsoft Bookings can be used as a scheduling backend versus direct Microsoft Graph integration.

## Testing checklist
- Publish and withdraw unbooked 90-minute slots for a date inside the allowed range.
- Disallow release of a slot that overlaps another recorded booking.
- Prevent client bookings inside minimum notice and outside 7/14-day window.
- Ensure only FC-released and still-available appointments appear on client page.
- Verify the demonstration client booking appears immediately under Confirmed Bookings.
- Confirm a booked slot cannot be unticked, and cancellation under Confirmed Bookings frees that slot when published.
- Validate mobile layout, disabled portal, empty availability state, invalid/missing details, and retained portal settings on refresh.
- Confirm **no** production communication, email, Outlook calendar action or publicly shared storage occurs.
