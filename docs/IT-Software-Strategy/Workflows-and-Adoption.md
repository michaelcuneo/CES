# Financial Counselling Workflows and Adoption Strategy

**Project author: Ron Sharma**  
**Status:** Proposed service workflow, progressively tested in the demonstration.

## 1. Service objective
The system supports staff in making contact, keeping appointments and re-engaging clients who may have difficulty attending. It is not a case-notes platform. The intended benefit is fewer avoidable missed appointments, clearer client communications, more consistent follow-up and stronger evidence of work beyond budgeting sessions.

## 2. Booking and attendance journey
1. A staff member searches for an existing client or enters demonstration contact details; duplicate matches should be reviewed before creating a new client record.
2. Select a staff member, site, available date/time and session length (the prototype offers 60 or 90 minutes). A future integration may check Outlook availability; the current calendar is simulated.
3. Save as **Pending** or **Confirmed**; a new appointment belongs in one of these statuses rather than a separate redundant New Bookings dashboard total.
4. Send an approved confirmation/consent message when required; automatic sending is a *future* approved workflow.
5. Pending appointments can be confirmed, rescheduled or cancelled; attendance outcomes must be recorded consistently. The prototype's page actions are at different stages of completeness.
6. Mark **Attended** or **No Show** and link subsequent engagement to the appointment, while retaining historical records.

## 3. Communication and reminders
Provide two-way SMS and authorised email workflow options. Staff may use approved templates with limited personalisation. Reminders are configurable and should not be described as actually scheduled until backend jobs/provider receipts exist. Each communication should be linked to the correct client and, where relevant, booking/session; show sent versus delivered versus failed accurately. Welfare and safety-related contact restrictions take priority over ordinary reminder settings.

## 4. No-show and welfare follow-up
A missed appointment can prompt a welfare or re-engagement review, not an automatic assumption that a client is at risk. Staff decide whether to contact, rebook, refer or close a follow-up under an approved policy. Show unresolved activity and repeat no-shows without using automated risk scoring or replacing professional judgment. Access to sensitive notes and safety flags must be tightly controlled in production.

## 5. Client feedback
After an appropriate attended session, staff may invite a client to complete an approved Microsoft Form via SMS. Feedback can support service quality learning and aggregate reporting. Do not conflate invitations, response counts and verified individual responses. The organisation must decide anonymity and handling of potentially identifying feedback.

## 6. Dashboard and personalisation
Staff can select which appointment/engagement summary cards and optional panels appear, rearrange them and adjust presentation of client contact information. Default cards are Pending, Confirmed, No Shows and Welfare. Today's Appointments is the practical main activity list; Upcoming Reminders is optional. Preferences are local-browser demo choices and will need per-user storage if centralisation is approved. A hidden widget must not hide an underlying workload or override mandatory safety notices.

## 7. Reporting and outcomes
Reporting should distinguish appointment *volume* from actual engagement outcomes: attended sessions, missed sessions, repeat contacts, welfare follow-up, re-engagement, communications, feedback and client journeys. Definitions, denominators, date windows, staff/site attribution and duplication rules need service leadership approval. Avoid claiming that dummy-derived measures are production KPIs. Exports containing client information will require appropriate controls.

## 8. Staff groups and adoption
Illustrative roles: Reception manages authorised scheduling/contact tasks; Financial Counsellors manage appointments, communications and engagement follow-up; Managers review relevant aggregate reports and restricted actions; Administrators configure approved settings. Exact permissions must be set by Anglicare.

Adoption approach: walkthroughs with reception and Financial Counsellors → targeted usability feedback → document workflow decisions → prototype refinement → IT/privacy review → controlled pilot → training and operating procedures → measured rollout. Provide accessible controls and minimise duplicate data entry.

## 9. Boundaries
CES does not replace CDS, Outlook, organisational contact policy, clinical/emergency welfare response or authorised records systems. It should complement them through narrow, approved integration paths.
