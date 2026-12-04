import { isIsolatedDemo, readTestClients } from "../services/demo/demoEnvironment";
import type { Booking, Client, CommunicationRecord, SmsTemplate } from "../types";

export const clients: Client[] = isIsolatedDemo() ? readTestClients() : [
  { id: "C-1001", name: "Ava Martin", mobile: "04xx xxx 101", email: "ava@example.test", suburb: "Goulburn" },
  { id: "C-1002", name: "Liam Chen", mobile: "04xx xxx 202", email: "liam@example.test", suburb: "Yass" },
  { id: "C-1003", name: "Mia Williams", mobile: "04xx xxx 303", suburb: "Goulburn", safetyFlag: true },
  { id: "C-1004", name: "Noah Singh", mobile: "04xx xxx 404", email: "noah@example.test", suburb: "Albury" },
  { id: "C-1005", name: "Isla Morgan", mobile: "04xx xxx 505", email: "isla@example.test", suburb: "Goulburn" },
  { id: "C-1006", name: "Ethan Brooks", mobile: "04xx xxx 606", email: "ethan@example.test", suburb: "Yass", additionalTitle: "Dodo Waiver" },
  { id: "C-1007", name: "Zara Patel", mobile: "04xx xxx 707", email: "zara@example.test", suburb: "Goulburn", safetyFlag: true },
  { id: "C-1008", name: "Oliver Jones", mobile: "04xx xxx 808", email: "oliver@example.test", suburb: "Albury" },
  { id: "C-1009", name: "Harper Ellis", mobile: "04xx xxx 909", email: "harper@example.test", suburb: "Goulburn" }
];

export const bookings: Booking[] = isIsolatedDemo() ? [] : [
  { id: "B-2001", clientId: "C-1001", clientName: "Ava Martin", date: "01 Oct 2026", time: "10:00", staff: "Ron Sharma", site: "Goulburn", status: "Confirmed", createdAt: "2026-09-22T09:10:00", sessionNumber: 1, reminderSent: true, reminderSentAt: "2026-09-30T10:00:00" },
  { id: "B-2002", clientId: "C-1002", clientName: "Liam Chen", date: "11 Oct 2026", time: "10:30", staff: "Ron Sharma", site: "Goulburn", status: "Pending", createdAt: "2026-10-01T10:15:00", sessionNumber: 1, confirmationSent: true, confirmationSentAt: "2026-10-01T10:15:00" },
  { id: "B-2003", clientId: "C-1003", clientName: "Mia Williams", date: "02 Oct 2026", time: "09:30", staff: "Bettina King", site: "Albury", status: "No Show", createdAt: "2026-09-22T11:30:00", sessionNumber: 2 },
  { id: "B-2004", clientId: "C-1004", clientName: "Noah Singh", date: "02 Oct 2026", time: "14:00", staff: "Marisol Kroiter", site: "Wagga", status: "Confirmed", createdAt: "2026-09-23T13:00:00", sessionNumber: 2 },
  { id: "B-2005", clientId: "C-1005", clientName: "Isla Morgan", date: "11 Oct 2026", time: "13:00", staff: "Ron Sharma", site: "Goulburn", status: "Pending", createdAt: "2026-10-02T14:20:00", sessionNumber: 1, reminderSent: true, reminderSentAt: "2026-10-05T09:00:00" },
  { id: "B-2006", clientId: "C-1006", clientName: "Ethan Brooks", date: "12 Oct 2026", time: "09:30", staff: "Ron Sharma", site: "Goulburn", status: "Pending", createdAt: "2026-10-03T11:45:00", sessionNumber: 2, confirmationSent: true, confirmationSentAt: "2026-10-03T11:45:00", reminderSent: true, reminderSentAt: "2026-10-05T10:30:00" },
  { id: "B-2007", clientId: "C-1008", clientName: "Oliver Jones", date: "11 Oct 2026", time: "14:30", staff: "Ron Sharma", site: "Goulburn", status: "Cancelled", cancellationSource: "client", createdAt: "2026-10-04T15:30:00", sessionNumber: 1, confirmationSent: true, confirmationSentAt: "2026-10-04T15:30:00" },
  { id: "B-2008", clientId: "C-1007", clientName: "Zara Patel", date: "12 Oct 2026", time: "11:00", staff: "Ron Sharma", site: "Goulburn", status: "Pending", createdAt: "2026-10-05T08:45:00", sessionNumber: 1 },
  { id: "B-DEMO-SELFBOOK", clientId: "C-1009", clientName: "Harper Ellis", clientMobile: "04xx xxx 909", date: "15 Oct 2026", time: "11:00", durationMinutes: 90, staff: "Ron Sharma", site: "Goulburn", status: "Confirmed", bookingSource: "Client Self-Booking", createdAt: "2026-10-13T10:00:00", sessionNumber: 1 }
];

export const smsTemplates: SmsTemplate[] = [
  {
    id: "T-1",
    name: "Booking confirmation",
    category: "Confirmation",
    body: "Hi {{firstName}}, your Financial Counselling appointment is booked for {{date}} at {{time}}. Please reply YES to confirm.",
    active: true
  },
  {
    id: "T-2",
    name: "Appointment reminder",
    category: "Reminder",
    body: "Reminder: your Financial Counselling appointment is tomorrow at {{time}}. Reply if you need to rebook.",
    active: true
  },
  {
    id: "T-3",
    name: "Welfare follow-up",
    category: "Welfare",
    body: "Hi {{firstName}}, we noticed you could not attend your appointment. Please reply when you are able so we can check in and help with next steps.",
    active: true
  },
  {
    id: "T-4",
    name: "Feedback request",
    category: "Feedback",
    body: "Hi {{firstName}}, thank you for meeting with us today. We’d appreciate your feedback: {{feedbackLink}}",
    active: true
  },
  {
    id: "T-5",
    name: "Consent request",
    category: "Consent",
    body: "Hi {{firstName}}, please review the consent information before your appointment.",
    active: true
  },
  {
    id: "T-6",
    name: "General message",
    category: "General",
    body: "Hi {{firstName}}, ",
    active: true
  }
];

export const communicationRecords: CommunicationRecord[] = isIsolatedDemo() ? [] : [
  {
    id: "COM-1001", clientId: "C-1001", recipientName: "Ava Martin", recipientNumber: "04xx xxx 101",
    channel: "SMS", direction: "Received", title: "Client confirmed", timestamp: "2026-10-04T09:12:00",
    status: "Unread", staff: "Reception", relatedAppointment: "01 Oct 2026, 10:00", message: "Yes, I can attend."
  },
  {
    id: "COM-1002", clientId: "C-1001", recipientName: "Ava Martin", recipientNumber: "04xx xxx 101",
    channel: "Email", direction: "Sent", title: "Documents requested", timestamp: "2026-10-03T14:25:00",
    status: "Logged", staff: "Ron Sharma", message: "A list of documents was sent for the upcoming session."
  },
  {
    id: "COM-1003", clientId: "C-1002", recipientName: "Liam Chen", recipientNumber: "04xx xxx 202",
    channel: "SMS", direction: "Sent", title: "Reminder", timestamp: "2026-10-02T11:00:00",
    status: "Delivered", staff: "System", relatedAppointment: "01 Oct 2026, 13:00", templateUsed: "Appointment reminder"
  },
  {
    id: "COM-1004", clientId: "C-1001", recipientName: "Ava Martin", recipientNumber: "04xx xxx 101",
    channel: "SMS", direction: "Sent", title: "Confirmation", timestamp: "2026-10-01T08:30:00",
    status: "Delivered", staff: "Reception", relatedAppointment: "01 Oct 2026, 10:00", templateUsed: "Booking confirmation"
  },
  {
    id: "COM-1005", clientId: "C-1003", recipientName: "Mia Williams", recipientNumber: "04xx xxx 303",
    channel: "SMS", direction: "Sent", title: "Welfare", timestamp: "2026-09-30T15:40:00",
    status: "Delivered", staff: "Bettina King", relatedAppointment: "02 Oct 2026, 09:30", templateUsed: "Welfare follow-up"
  },
  {
    id: "COM-1006", clientId: "C-1004", recipientName: "Noah Singh", recipientNumber: "04xx xxx 404",
    channel: "SMS", direction: "Received", title: "Reschedule request", timestamp: "2026-09-28T10:05:00",
    status: "Read", staff: "Reception", message: "Could we please find another time?"
  },
  {
    id: "COM-1007", clientId: "C-1002", recipientName: "Liam Chen", recipientNumber: "04xx xxx 202",
    channel: "Email", direction: "Sent", title: "Session information", timestamp: "2026-09-26T16:15:00",
    status: "Logged", staff: "Ron Sharma"
  },
  {
    id: "COM-1008", clientId: "C-1001", recipientName: "Ava Martin", recipientNumber: "04xx xxx 101",
    channel: "SMS", direction: "Sent", title: "Feedback", timestamp: "2026-09-22T12:20:00",
    status: "Delivered", staff: "Ron Sharma", templateUsed: "Feedback request"
  }
];
