export type ITNotesPageKey =
  | "login-access"
  | "dashboard"
  | "sms-email"
  | "bookings"
  | "self-booking"
  | "pending-bookings"
  | "confirmed-bookings"
  | "welfare"
  | "settings"
  | "reporting";

export type ITNotesEntry = {
  title: string;
  summary: string;
  demo: string;
  future: string;
  status: string;
};

export const itNotesByPage: Record<ITNotesPageKey, ITNotesEntry> = {
  "login-access": {
    title: "Login & Access",
    summary: "Microsoft 365-style sign in demonstration.",
    demo: "Simulated Microsoft 365 login.",
    future: "Microsoft Entra ID authentication, MFA and role-based access management.",
    status: "Demo only — integration pending IT review."
  },
  dashboard: {
    title: "Dashboard",
    summary: "The main staff workspace for appointments, client engagement, missed sessions and welfare follow-up.",
    demo: "The Dashboard provides Financial Counsellors with a quick overview of their client appointments and outstanding engagement activity. Pending shows appointments awaiting confirmation or action; Confirmed shows confirmed appointments; No Shows identifies missed sessions; and Welfare summarises follow-up activity. Today's Appointments displays scheduled clients, contact details, appointment times and statuses. Staff can personalise their Dashboard by hiding, restoring and rearranging summary cards, choosing which activity panels appear, and adjusting client contact display in Dashboard Preferences.",
    future: "This is an engagement overview rather than a replacement for client case management. It helps staff prioritise bookings, follow-ups and day-to-day work.",
    status: "This version uses demonstration records. Detailed implementation and future integration information is maintained in docs/IT-Notes/Dashboard.md."
  },
  "sms-email": {
    title: "SMS",
    summary: "The SMS workspace for sending messages, reviewing replies and tracking client contact.",
    demo: "SMS helps Financial Counsellors manage client messaging in one place. Staff search for a client, send a message using a saved or custom template, and check the client's sent and received SMS in conversation or detailed-record view. The summary cards show sent, received and unread/action-required messages. Cards can be reordered or hidden, and Communication Record and SMS Reports can be shown or hidden. The SMS Reports section summarises messages by category. This version uses sample messages rather than a live SMS service.",
    future: "• Connect an Anglicare-approved two-way SMS provider through a secure API.\n• Receive inbound SMS replies and delivery/failure status updates.\n• Apply approved contact preferences, consent, safety and access controls.\n• Store communication records in an approved shared system with reporting and audit capabilities.",
    status: ""
  },
  bookings: {
    title: "Bookings",
    summary: "Create client appointments, check for duplicate clients, choose times and manage next steps.",
    demo: "Bookings is the appointment setup area for Financial Counselling staff. You can select an existing client or enter a new person's name and contact details. The system identifies possible duplicate client records, lets you select an available appointment time and duration in its example Outlook-style calendar, and saves a booking as Pending, Confirmed or Attended according to the chosen Quick Actions. These Quick Actions include confirmation, reminder and consent selections. Auto Fill selects the standard Quick Actions; Remember appears immediately after selection changes so you can save your preferred selections for future bookings. The three-dot menus link directly to Booking settings. Existing bookings can also be rebooked.",
    future: "The production version will need an approved client data source, calendar availability and booking synchronisation, and an authorised communication system for messages. Saved defaults must be attached to staff accounts rather than the demonstration browser. Selecting a Quick Action does not itself send messages or make a real Outlook reservation. Production reminder status must show \"Reminder successfully sent\" only after provider-confirmed delivery, \"Reminder sent – not received\" when delivery is unconfirmed or failed, and \"Reminder not sent\" if sending fails; preserve provider status and timestamps in the Communication Record.",
    status: ""
  },
  "self-booking": {
    title: "Self-Booking Portal",
    summary: "Release selected 90-minute appointments for clients to choose using a reusable booking link.",
    demo: "Financial Counsellors choose which 90-minute calendar slots to release. The portal only lists slots available within the chosen 7- or 14-day window and outside the minimum-notice period (three days by default). Unbooked slots can be withdrawn at any time. Once a client completes the sample booking form, the appointment is recorded as Confirmed and the slot is locked. Staff can cancel it in Confirmed Bookings. The shareable link remains unchanged; the FC can pause the portal or stop publishing slots. A small summary shows released, currently bookable and confirmed self-booked appointments.",
    future: "A real public booking link will require a hosted client portal, shared calendar availability, server-side double-booking protection, verified client details, consent/safety checks and a connected SMS provider for genuine automated confirmations and reminders. The current demo uses browser storage only and cannot share live appointments between devices.",
    status: "Prototype only — external links, Outlook reservations and automatic SMS are not active."
  },
  "pending-bookings": {
    title: "Pending Bookings",
    summary: "Review bookings awaiting action, client cancellations, no-shows and welfare follow-up.",
    demo: "Pending Bookings includes confirmation, cancellation, manual rebooking, no-show and welfare options. Selecting Rebook for an existing client automatically fills their saved contact details and immediately opens the same Outlook-style calendar selector used in Bookings. Staff select an available replacement time before saving; it does not make a real Outlook reservation. A three-dot menu beside the heading links to Welfare Settings for No Show and follow-up rules and to Workflow & Display for booking preferences. These controls and records are demonstration functionality.",
    future: "Proposed configurable automation (Settings only): when a client cancels, optionally offer their existing Self-Booking Portal link if the FC has published available slots, but never reserve a replacement without the client's choice. Staff must be able to disable automated offers and review consent, approved contact channels and safety restrictions. Review appointments still unresolved one day after the appointment before staff classify a No Show; do not equate every unconfirmed appointment with a missed appointment. Once a No Show is recorded, optionally generate a welfare task one day later, avoiding repeat contact and pausing tasks when attendance is corrected or a client rebooks. Any automated SMS or email, scheduling, cancellation checks and audit logs require approved production integration. Settings currently previews proposed rules only; it does not perform these automations. Reminder reviews must distinguish confirmed delivery from sending: successful delivery keeps existing workflow, unconfirmed or failed delivery is flagged \"Reminder sent – not received\", and sending failure is \"Reminder not sent\". Record status and timestamps; demo messages are not proof of delivery.",
    status: "Prototype — future cancellation/rebooking and welfare automation requires IT review and approved secure integrations."
  },
  "confirmed-bookings": {
    title: "Confirmed Bookings",
    summary: "Manage attendance, feedback, no-shows, follow-up appointments, welfare and safety from a single consistent workspace.",
    demo: "The Confirmed Bookings title uses the same expandable Settings menu as SMS, Bookings and Pending. Day/Week/date filters select a timeframe; All shows all demonstration bookings. A fictional Harper Ellis appointment illustrates the Self-Booked label. The client panel offers checkbox Quick Actions (Mark Attended, Send Feedback Request, No Show, Rebook, Welfare Check, Book Next FC Session, Cancel Appointment and Safety), Auto Fill (safe attendance and feedback combination), immediate Remember and Apply Selected Actions. Under More Options, Rebook (No Show) asks for reason/comments and opens a Pending-or-Confirmed replacement calendar. Only when that new booking is saved does the original become No Show; it retains its original details, comments and separate No Show / Rebook completed history. No attended session is counted. Book Next remains a separate action for clients who attended and creates their next FC session, incrementing the session number. CDS links saved from Pending or Confirmed are shared through browser storage and the client names can open those records in the Dashboard and booking tables. These are prototype-only records and links.",
    future: "Configure Confirmed Quick Action defaults and attendance-to-feedback draft rule under Settings > Workflow & Display > Confirmed Bookings. Recommended: request staff confirmation of attendance before preparing a feedback request, respect consent and safety contact restrictions, avoid duplicate feedback, allow a configurable Pending or Confirmed next-session status (Confirmed recommended when the staff member has agreed the time), keep original sessions for history, and mark subsequent sessions visibly Session 2, Session 3 etc. Disallow conflicting terminal actions (No Show, Cancel, Rebook, Next Session) in a single batch. Before production: shared secure CDS link storage with role-based access, audit logs, live Outlook/Graph availability and server-side double-booking protection, transaction-safe updates, SMS/email integrations, and tested permissions. No background automation is active.",
    status: "Prototype UI, local-storage preferences and simulated integrations; security and operational review required."
  },
  welfare: {
    title: "Welfare",
    summary: "Searchable client engagement follow-up, No Show and Safety with a unified activity history.",
    demo: "Welfare has a familiar title dropdown linking directly to Welfare Settings, searchable client names/IDs/phones, and a filter covering No Show, Welfare Checks and Safety. Staff can see reason and comment records, no-show counts, rebooking activity and a chronological engagement trail. Welfare Checks lists clients with active follow-up; its detail panel shows matching SMS, email and feedback communication records available in the prototype.",
    future: "The optional ageing rules in Welfare Settings can mark unresolved Pending appointments as No Show after 24 or 48 hours after the scheduled start, and queue Welfare follow-up for unresolved No Shows after 3 or 7 days. They are OFF by default and the demo only evaluates them on app startup; a production background scheduler with auditing, consent, safe communication, correction/override mechanisms and approval is required. Rebook rules can retain a No Show classification where appropriate; do not treat every rebook as a missed appointment. Sensitive reasons/comments require controlled staff permissions.",
    status: "Demo only — welfare data governance and integration pending review."
  },
  settings: {
    title: "Settings",
    summary: "Configuration and prototype preferences.",
    demo: "Displays mock preference controls for workflow configuration and demonstration review.",
    future: "Future settings may require secure administration, role-based access and approved configuration governance.",
    status: "Demo only — configuration management and approval pending review."
  },
  reporting: {
    title: "Reporting",
    summary: "Appointment outcomes, no-show reasons/comments, rebooking and client engagement reporting.",
    demo: "The No Show Report now uses reasons and optional comments stored against demonstration appointments, and includes these details in the report and CSV output. Welfare engagement activity is visible in the Welfare tab; the broader reporting dataset still mixes fictional historical data with live demo records.",
    future: "IT should extend welfare and rebooking outcome reporting from the shared audit trail, including outcome categories, whether a rebook followed a verified No Show, duration to re-engagement, repeat No Show rates and staff-selectable explanation fields. Use a secure database and defined reporting rules, not browser storage.",
    status: "Demo only — reporting requirements pending IT review."
  }
};
