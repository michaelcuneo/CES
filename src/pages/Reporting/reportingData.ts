import { isIsolatedDemo } from "../../services/demo/demoEnvironment";
import { clients } from "../../data/dummyData";
import type { CommunicationRecord } from "../../types";
import { getCommunicationRecords } from "../../services/sms/communicationStore";

export const reportingSites = ["Goulburn", "Yass", "Wagga", "Albury"] as const;
export const reportingStaff = [
  "Ron Sharma",
  "Bettina King",
  "Marisol Kroiter",
  "Robyn Shepherd",
  "Margie Tickner",
  "Chris Heckenberg"
] as const;

export type AppointmentOutcome = "Attended" | "No Show" | "Service Cancelled" | "Client Cancelled" | "Confirmed" | "Pending";

export interface ReportAppointment {
  id: string;
  clientId: string;
  date: string;
  time: string;
  staff: string;
  site: string;
  session: number;
  outcome: AppointmentOutcome;
  bookingSource?: string;
  reason?: string;
  comments?: string;
}

export interface WelfareActivity {
  id: string;
  clientId: string;
  date: string;
  staff: string;
  site: string;
  source: "No Show follow-up" | "Financial Counsellor concern" | "Client requested follow-up" | "Other";
  outcome: "Waiting for response" | "Client responded" | "Rebooked" | "No response" | "Referred" | "Closed" | "No further action";
  smsSent: boolean;
}

export interface SafetyActivity {
  id: string;
  clientId: string;
  date: string;
  staff: string;
  site: string;
  flag: "Aggression / abuse" | "Threats" | "Incident report linked" | "Inappropriate contact" | "Special conditions" | "Other";
  status: "Active" | "Cleared" | "Restricted" | "Approval Required";
  restriction: string;
  approvalRequired: boolean;
}

export interface FeedbackActivity {
  id: string;
  clientId: string;
  date: string;
  staff: string;
  site: string;
  sent: boolean;
  rating?: 1 | 2 | 3 | 4 | 5;
  comment?: string;
}

export const reportingClients = clients;

export const historicalAppointments: ReportAppointment[] = isIsolatedDemo() ? [] : [
  { id: "H-3001", clientId: "C-1001", date: "2026-06-11", time: "10:00", staff: "Ron Sharma", site: "Goulburn", session: 1, outcome: "No Show", reason: "Client unwell" },
  { id: "H-3002", clientId: "C-1001", date: "2026-06-22", time: "10:00", staff: "Ron Sharma", site: "Goulburn", session: 1, outcome: "Attended" },
  { id: "H-3003", clientId: "C-1001", date: "2026-07-03", time: "10:00", staff: "Ron Sharma", site: "Goulburn", session: 2, outcome: "Attended" },
  { id: "H-3004", clientId: "C-1002", date: "2026-02-16", time: "11:00", staff: "Bettina King", site: "Yass", session: 1, outcome: "Attended" },
  { id: "H-3005", clientId: "C-1002", date: "2026-03-09", time: "11:00", staff: "Bettina King", site: "Yass", session: 2, outcome: "Attended" },
  { id: "H-3006", clientId: "C-1003", date: "2026-04-14", time: "09:30", staff: "Marisol Kroiter", site: "Albury", session: 1, outcome: "No Show", reason: "Transport issue" },
  { id: "H-3007", clientId: "C-1003", date: "2026-05-02", time: "09:30", staff: "Marisol Kroiter", site: "Albury", session: 1, outcome: "Attended" },
  { id: "H-3008", clientId: "C-1004", date: "2026-07-08", time: "14:00", staff: "Robyn Shepherd", site: "Wagga", session: 1, outcome: "Attended" },
  { id: "H-3009", clientId: "C-1004", date: "2026-08-12", time: "14:00", staff: "Robyn Shepherd", site: "Wagga", session: 2, outcome: "No Show", reason: "No response / did not attend" },
  { id: "H-3010", clientId: "C-1005", date: "2026-09-05", time: "13:00", staff: "Margie Tickner", site: "Goulburn", session: 1, outcome: "Attended" },
  { id: "H-3011", clientId: "C-1005", date: "2026-09-22", time: "13:00", staff: "Margie Tickner", site: "Goulburn", session: 2, outcome: "Service Cancelled" },
  { id: "H-3012", clientId: "C-1006", date: "2026-05-20", time: "09:30", staff: "Chris Heckenberg", site: "Yass", session: 1, outcome: "Attended" },
  { id: "H-3013", clientId: "C-1006", date: "2026-06-18", time: "09:30", staff: "Chris Heckenberg", site: "Yass", session: 2, outcome: "Attended" },
  { id: "H-3014", clientId: "C-1007", date: "2026-08-04", time: "11:00", staff: "Ron Sharma", site: "Goulburn", session: 1, outcome: "No Show", reason: "Client unavailable" },
  { id: "H-3015", clientId: "C-1007", date: "2026-08-19", time: "11:00", staff: "Ron Sharma", site: "Goulburn", session: 1, outcome: "No Show", reason: "Client cancelled" },
  { id: "H-3016", clientId: "C-1008", date: "2026-01-27", time: "14:30", staff: "Marisol Kroiter", site: "Albury", session: 1, outcome: "Attended" },
  { id: "H-3017", clientId: "C-1008", date: "2026-02-18", time: "14:30", staff: "Marisol Kroiter", site: "Albury", session: 2, outcome: "Attended" },
  { id: "H-3018", clientId: "C-1008", date: "2026-03-18", time: "14:30", staff: "Marisol Kroiter", site: "Albury", session: 3, outcome: "Client Cancelled" },
  { id: "H-3019", clientId: "C-1002", date: "2026-10-05", time: "10:30", staff: "Bettina King", site: "Yass", session: 3, outcome: "Attended" }
];

export const welfareActivities: WelfareActivity[] = isIsolatedDemo() ? [] : [
  { id: "W-4001", clientId: "C-1001", date: "2026-06-14", staff: "Ron Sharma", site: "Goulburn", source: "No Show follow-up", outcome: "Rebooked", smsSent: true },
  { id: "W-4002", clientId: "C-1003", date: "2026-04-15", staff: "Marisol Kroiter", site: "Albury", source: "No Show follow-up", outcome: "Client responded", smsSent: true },
  { id: "W-4003", clientId: "C-1004", date: "2026-08-13", staff: "Robyn Shepherd", site: "Wagga", source: "Financial Counsellor concern", outcome: "No response", smsSent: true },
  { id: "W-4004", clientId: "C-1005", date: "2026-09-07", staff: "Margie Tickner", site: "Goulburn", source: "Client requested follow-up", outcome: "Referred", smsSent: false },
  { id: "W-4005", clientId: "C-1007", date: "2026-08-20", staff: "Ron Sharma", site: "Goulburn", source: "No Show follow-up", outcome: "Waiting for response", smsSent: true },
  { id: "W-4006", clientId: "C-1002", date: "2026-09-18", staff: "Bettina King", site: "Yass", source: "Other", outcome: "Closed", smsSent: true },
  { id: "W-4007", clientId: "C-1006", date: "2026-06-19", staff: "Chris Heckenberg", site: "Yass", source: "Client requested follow-up", outcome: "No further action", smsSent: false },
  { id: "W-4008", clientId: "C-1008", date: "2026-10-02", staff: "Marisol Kroiter", site: "Albury", source: "Financial Counsellor concern", outcome: "Client responded", smsSent: true }
];

export const safetyActivities: SafetyActivity[] = isIsolatedDemo() ? [] : [
  { id: "S-5001", clientId: "C-1003", date: "2026-04-15", staff: "Marisol Kroiter", site: "Albury", flag: "Special conditions", status: "Active", restriction: "Phone only", approvalRequired: false },
  { id: "S-5002", clientId: "C-1007", date: "2026-08-21", staff: "Ron Sharma", site: "Goulburn", flag: "Threats", status: "Approval Required", restriction: "Manager approval", approvalRequired: true },
  { id: "S-5003", clientId: "C-1002", date: "2026-02-18", staff: "Bettina King", site: "Yass", flag: "Inappropriate contact", status: "Cleared", restriction: "None", approvalRequired: false },
  { id: "S-5004", clientId: "C-1005", date: "2026-09-08", staff: "Margie Tickner", site: "Goulburn", flag: "Incident report linked", status: "Restricted", restriction: "Two staff required", approvalRequired: true },
  { id: "S-5005", clientId: "C-1004", date: "2026-08-14", staff: "Robyn Shepherd", site: "Wagga", flag: "Other", status: "Active", restriction: "Site restriction", approvalRequired: false },
  { id: "S-5006", clientId: "C-1001", date: "2026-06-15", staff: "Ron Sharma", site: "Goulburn", flag: "Special conditions", status: "Cleared", restriction: "No face-to-face", approvalRequired: false }
];

export const feedbackActivities: FeedbackActivity[] = isIsolatedDemo() ? [] : [
  { id: "F-6001", clientId: "C-1001", date: "2026-06-23", staff: "Ron Sharma", site: "Goulburn", sent: true, rating: 5, comment: "Very helpful and welcoming." },
  { id: "F-6002", clientId: "C-1002", date: "2026-03-10", staff: "Bettina King", site: "Yass", sent: true, rating: 4, comment: "Clear next steps." },
  { id: "F-6003", clientId: "C-1003", date: "2026-05-03", staff: "Marisol Kroiter", site: "Albury", sent: true, rating: 5, comment: "Felt listened to." },
  { id: "F-6004", clientId: "C-1004", date: "2026-07-09", staff: "Robyn Shepherd", site: "Wagga", sent: true },
  { id: "F-6005", clientId: "C-1005", date: "2026-09-06", staff: "Margie Tickner", site: "Goulburn", sent: true, rating: 3, comment: "Good support." },
  { id: "F-6006", clientId: "C-1006", date: "2026-06-19", staff: "Chris Heckenberg", site: "Yass", sent: true, rating: 5, comment: "Easy to understand." },
  { id: "F-6007", clientId: "C-1007", date: "2026-08-05", staff: "Ron Sharma", site: "Goulburn", sent: true, rating: 4, comment: "Kind and patient." },
  { id: "F-6008", clientId: "C-1008", date: "2026-02-19", staff: "Marisol Kroiter", site: "Albury", sent: true, rating: 2, comment: "I needed more time." },
  { id: "F-6009", clientId: "C-1002", date: "2026-10-06", staff: "Bettina King", site: "Yass", sent: true, rating: 5, comment: "A positive experience." },
  { id: "F-6010", clientId: "C-1004", date: "2026-08-13", staff: "Robyn Shepherd", site: "Wagga", sent: true, rating: 4, comment: "Helpful follow-up." }
];

const failedSmsRecord: CommunicationRecord = {
  id: "COM-1009",
  clientId: "C-1006",
  recipientName: "Ethan Brooks",
  recipientNumber: "04xx xxx 606",
  channel: "SMS",
  direction: "Sent",
  title: "Reminder",
  timestamp: "2026-09-25T09:15:00",
  status: "Failed",
  staff: "Chris Heckenberg",
  relatedAppointment: "12 Oct 2026, 09:30"
};

export function getReportCommunications() {
  const current = getCommunicationRecords();
  const hasFailedSms = current.some((record) => record.id === failedSmsRecord.id);
  return isIsolatedDemo() || hasFailedSms ? current : [...current, failedSmsRecord];
}
