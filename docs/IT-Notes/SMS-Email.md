# SMS — Client Messaging Workspace

**Project author: Ron Sharma**

## Purpose and intended staff experience
The SMS section helps Financial Counsellors find clients, send appointment-related text messages, read incoming replies and identify communications requiring action. It is designed as a client-centred engagement workspace rather than a generic email program. The existing application route remains `/sms-email` for compatibility, although navigation is labelled **SMS**.

## Current prototype
- **Create SMS:** retain the existing client lookup, manual-number option, message composer, personalisation variables, approved-category template selection and feedback request flow.
- **Client search and view selector:** select a saved client and choose Communication Record, SMS Sent, SMS Received or Unread / Action Required beside the lookup. The chosen client remains selected while filtering their communication history.
- **Printable SMS record:** Print / Save PDF invokes the browser print dialog with an A4-ready, separate communication record containing the selected client/filter, message text, direction, date/time, and status. Staff may save as PDF using the browser print destination. This is a printable copy of demonstration data, not a regulatory-certified record.\n- **SMS settings link:** the three-dot menu on each SMS summary card opens Settings → Communication (SMS Settings).\n- **SMS summary cards:** SMS Sent, SMS Received and Unread / Action Required are clickable shortcuts to filtered communication history. Cards can be dragged to swap order, rearranged with Move earlier / Move later, hidden using a three-dot menu and restored. Their order and hidden state are saved in browser storage.
- **Conversation history:** the default record display shows text messages in chronological, sent/received conversation bubbles. A Detailed records toggle preserves the existing table view with category, time and message status.
- **Hideable areas:** Communication Record and SMS Reports can be shown or hidden independently; the browser remembers those choices. SMS Reports shows outbound SMS totals by category, not production delivery performance.
- **Custom templates:** staff can create their own saved local SMS template with name, category and body, edit it and remove it. The existing default template and feedback settings services remain in place.
- **SMS only:** email summaries, filters and the mock Outlook email action have been removed from this page. Underlying historical Email communication data is not deleted, and organisational email integration remains a separate future option rather than part of this phase.
- **About:** describes what staff can do in the software without implying a live SMS connection.

## Technical notes
Main component: `src/pages/SmsEmail/SmsEmail.tsx`; scoped styling: `src/pages/SmsEmail/SmsEmail.css`. Source data is from `useCommunicationRecords` and `communicationStore`; template persistence uses `smsTemplateStore`. Existing SMS sending uses the mock `smsService`, so **Sent** means recorded demo activity, not verified carrier delivery. The selected client name/number comes from demo client data. SMS card order, visibility and section visibility use browser localStorage, not central staff settings. The conversation list shows only SMS; existing email records remain untouched in the communications store.

## Planned production integration — Anglicare IT decisions
- Select an approved **two-way SMS API** provider and sender identity; establish costs and licensing.
- Support authenticated outbound SMS, delivery receipts, failure/retry logic and safe handling of inbound replies.
- Enforce contact permissions, safety restrictions, consent and opt-out rules before messaging.
- Agree client identity matching, approved central message storage, access control, retention and logging.
- Agree automated reminder triggers and responsibility for monitoring failed deliveries and unread messages.
- Test provider/webhook integrations, security, message ordering, invalid numbers, duplicate messages and recovery.

## Acceptance checks
- Search, select and change client without losing relevant history; reset to show all communications.
- Summary cards filter correctly; drag, reorder, hide and restore work and persist on refresh.
- Communication Record and SMS Reports independently hide/restore; controls remain discoverable.
- Conversation and detailed-table modes show matching records, with unread replies markable as read.
- New custom templates persist across refresh, can be edited and deleted; default templates remain usable.
- Existing feedback-request entry points, demo SMS sending, template personalisation and client records still work.
- No live SMS, real client information or real organisational credentials are introduced.
