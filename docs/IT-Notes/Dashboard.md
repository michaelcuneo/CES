## Summary-card period-aware navigation (November 2026)

Dashboard Pending, Confirmed, No Shows and Welfare summary cards now pass the **exact selected Dashboard period** in the destination URL. The relevant page filters its client records to that date range and opens the correct section (Pending, Confirmed, No Show, Welfare Checks), including an all-dates range when Dashboard **View All** is selected. A summary card represents multiple records, so it first opens the filtered list; choosing a particular client opens that record's appointment details. Clicking an individual client directly on the Dashboard navigates using its booking ID and date. A Back to Dashboard option returns to the previous Dashboard date filter and scroll position.

The period and status filters remain prototypes using browser-local booking records; no production Outlook or server synchronisation is implied. Confirm the updates in Codespaces using git pull, npm run build and a hard browser refresh. If the displayed Dashboard still has only three date buttons, its running preview is older than the repository.

## Dashboard navigation and all-date review (November 2026)

- The Dashboard period toolbar includes **View All**, showing booking records from all dates (including the October–December 2026 practice quarter). The existing site and staff filters still apply to counts and appointment results. Today, This Week and Month continue to show their selected periods.
- The selected date range, period offset, appointment status filter and presentation mode are retained when navigating from the Dashboard to individual appointment pages and returning. In-session scroll restoration is attempted for those journeys.
- Clicking a Confirmed or Attended client's name/card opens the **specific appointment ID** on Confirmed Bookings, with its date and time selected. Pending clients similarly open their specific Pending Bookings record. Both screens offer **Back to Dashboard** for these links.
- The old **No actions** checkbox is now labelled **Hide quick actions**. It hides the Dashboard's per-appointment shortcut buttons only; it does not block client navigation or disable functions in other pages.
- This is client-side demo navigation. Production access controls and any cross-user deep links must be validated by IT.

# Dashboard

Project Author: Ron Sharma

## A. Purpose

The Dashboard gives Financial Counsellors and other authorised employees a personalised overview of appointments, engagement activity, no-shows and welfare follow-up. The current page is a demonstration interface and does not enforce staff authorisation.

## B. Current Demonstration Features

- Summary cards show Pending, Confirmed, No Shows and Welfare. Their colours and existing StatCard presentation are retained.
- The appointments panel offers Today, Tomorrow, This Week and This Month views, sorted by time. It lists non-cancelled bookings and applies the configured site and staff view using the prototype's Goulburn / Ron Sharma defaults; other site and staff choices are filters only, not access controls. Date ranges use the browser's local date.
- The appointment table supports the configured 3, 5 or 10 row limit and the selected client contact display.
- Upcoming Reminders, No Shows and Welfare Activities are optional panels. Today's Appointments is enabled by default; all optional panels are disabled by default. Visible panels follow their saved order and a single visible panel uses the available grid width.
- Existing dashboard image branding and image controls remain separate and unchanged.
- Appearance and accessibility settings remain in Dashboard Preferences. Redundant Quick Actions and Menu Preferences tabs have been removed; Dashboard navigation remains available through its summary cards and existing menu. Summary-card visibility and ordering are managed directly on the Dashboard.
- Dashboard Preferences now contains four tabs: Dashboard Tables, Default View, Personalisation and Branding & Profile. Tabs can be dragged into a preferred order, which is stored with local browser preferences. Old saved tabs are filtered out when loading preferences.
- Summary-card controls include drag-and-drop on desktop, a three-dot options button, a right-click menu, Move Earlier / Move Later actions, hide, and restore-hidden.
- Clicking a summary card opens its matching workflow: Pending, Confirmed, No Show, or Welfare Checks.

The duplicate Dashboard Preview card section has been removed from Personalisation. The existing theme selection and Live Preview remain available. Stored legacy quick-action/menu fields are retained internally for backwards compatibility, but their settings controls are no longer displayed.

Working prototype behaviour: card and panel visibility/order changes apply immediately and persist in browser storage. Settings and Dashboard read the same store. Dashboard Tables contains the dashboard refresh choice, a draggable card preview with per-card hide controls, and Reset Summary Cards for only card visibility/order. Default View contains the overall Reset to Default action, which restores all Dashboard preferences; date-range choices are available beside the appointment list.

Mock behaviour: reminders are inferred from booking reminder flags. This panel does not schedule, send, or verify messages. All displayed people and records are demonstration data.

## C. Dashboard Customisation

Cards have stable internal IDs (`pending`, `confirmed`, `no-shows`, `welfare`) and can be independently hidden or restored. Dragging anywhere on a card exchanges its position with another visible card; a grab cursor indicates the drag surface without a visible handle. The context menu is available by right-click or the three-dot button; keyboard and touch users can use Move Earlier and Move Later from that menu. A compact Dashboard control restores all hidden cards. Dashboard Tables in Settings provides a separate Reset Summary Cards action for restoring default order and visibility.

Activity panels have stable IDs (`appointments`, `reminders`, `no-shows`, `welfare-activities`). Their switches control actual Dashboard panels; Move Up / Move Down changes their displayed order. Reset to Default restores all cards, default panel visibility/order, and the other stored Dashboard preferences. This prototype persists to `client-engagement-dashboard-preferences` in `localStorage`; it is personalisation only, not an access-control mechanism.

## D. Client Contact Information

The appointment row uses the booking's saved `clientMobile` / `clientEmail` value first and falls back to the client record matched by `clientId` in `src/data/dummyData.ts`. Existing numbers and email addresses in this dataset are fictional demo values. Missing or blank contact values are omitted; the Dashboard does not invent a fallback value. The client record may also contain an optional `additionalTitle`; Ethan Brooks' `Dodo Waiver` value is an illustrative mock title.

The contact layout options are Client Name Only, Telephone Below Name (default), and Telephone Beside Name. A saved Client label choice places `Financial Counselling` (default), `FC`, or no label before the client's name. This descriptive label can help identify appointment type in a future Outlook calendar view; no Outlook integration exists in the prototype. Independent switches control telephone (default enabled), email (default disabled), and additional title (default disabled). The controls include a live preview using the same fictional client record and layout rules. In production, contact information must be restricted to authorised staff by server-side identity and access policies. Hiding details in a personal preference is not an access restriction.

## E. Dashboard Data Sources and Calculations

- Pending: all local booking-store records with status `Pending`.
- Confirmed: all local booking-store records with status `Confirmed`.
- No Shows card and optional panel: local booking-store records with status `No Show`; the card counts all records and the panel lists up to the selected row limit.
- Welfare card and optional panel: demonstration welfare activities in `src/pages/Reporting/reportingData.ts` with outcome `Waiting for response` or `No response`. The card counts those records; the panel shows up to the configured row limit.
- Today's Appointments: booking-store records whose date equals the current local date, after cancellation, site and staff filters. Rows are ordered by appointment time.
- Upcoming Reminders: non-cancelled booking records dated today or later with `reminderSent` set. The text explicitly identifies this as recorded mock activity; it is not evidence of a future scheduled send.
- Card and panel visibility/order, row count, contact display, and existing personalisation: shared dashboard preference store, persisted in localStorage.

Booking inputs are the initial dummy records and local browser booking data. Welfare inputs are static reporting demo records. These are not authoritative operational metrics. Pending, Confirmed and No Shows currently count the entire local booking dataset rather than a date-bounded period.

## F. Future Microsoft Azure Integration

Potential production work includes an authenticated staff identity, centrally stored staff-specific preferences, secure backend APIs, server-side access checks, secure data retrieval, audit logging where justified, and synchronization with the authoritative booking and welfare data. Azure storage is not connected in this prototype. Preferences must never grant access beyond the authenticated user's organisational permissions.

## G. Microsoft 365 Integration

An approved Outlook integration may eventually supply appointment or calendar information. Internal engagement records, booking status, welfare follow-up and client history remain Client Engagement System data unless an approved architecture explicitly defines otherwise. Microsoft 365 is not assumed to store every application record, and the current prototype has no live Outlook integration.

## H. Security and Privacy

Production must enforce staff-specific permissions and approved site/team boundaries in backend services, not only in Dashboard filters or UI preferences. Client contact visibility requires an approved role policy. Welfare and safety records may contain sensitive information; summary cards should expose only the minimum approved information, and detailed safety information should not be shown in broad summaries. Hiding a card or panel does not revoke access to the underlying record. Access and data retrieval should be auditable where required by policy.

## I. Limitations

- Preferences are stored in local browser storage and are not associated with an authenticated staff account.
- Client, booking, communication and welfare content is demonstration data or local prototype state.
- Reminder activity is inferred from saved demo flags; no scheduler or live messaging integration exists.
- There is no production identity integration, backend authorisation, secure multi-user synchronization, or organisation-enforced site filtering.
- Today's Appointments uses the browser's local date; timezone and operational date rules are not centrally configured.
- Counts are prototype definitions and are not approved operational KPIs.
- Native drag-and-drop is intended for desktop. Touch and keyboard users can rearrange through the card options menu.

## J. Testing Requirements

Future automated and acceptance tests should cover:

- showing, hiding, restoring, and resetting every card and panel;
- drag-and-drop exchange ordering on the Dashboard, visible target indication, and keyboard/touch Move Earlier / Move Later;
- Reset Summary Cards restores card order and visibility without resetting other preferences;
- summary-card navigation to Pending, Confirmed, No Show, and Welfare Checks;
- right-click and three-dot menu opening, selection, outside dismissal, and Escape dismissal;
- settings-to-Dashboard and Dashboard-to-settings synchronization;
- persistence through navigation, refresh, and a new browser session;
- telephone precedence (booking contact then client record), all display modes, disabled display, and missing numbers;
- optional reminder panel disabled by default and clearly labelled as mock activity when enabled;
- correct local-date appointments, sorting, staff/site filters, and configured row limits;
- card counts and welfare outcome calculations;
- invalid, partial, and outdated stored preference data falling back safely while preserving valid settings;
- single/multiple panel responsive layouts and theme/accessibility preservation;
- reset-to-default behavior for card order/visibility, panel order/visibility, contact settings, and existing personalisation.

## K. Production Decisions Required

Anglicare IT and relevant service managers should decide:

- the authoritative source for appointments, client contact, welfare activity, and reminder state;
- the agreed definitions, date windows, and timezone for every Dashboard count;
- who can view client telephone numbers, welfare indicators, and site/team data;
- how staff identity and staff-specific preferences will be stored and synchronized;
- whether Outlook contributes calendar information and which system owns each record;
- what reminder statuses represent and whether/when an approved scheduling service is required;
- retention, auditing, export, and privacy controls for Dashboard data;
- which panels and KPIs are appropriate for each staff role.

These are open decisions, not approved production requirements.