export type BookingStatus = "Pending" | "Confirmed" | "Attended" | "No Show" | "Cancelled";

export interface Client {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  dob?: string;
  address?: string;
  suburb?: string;
  safetyFlag?: boolean;
  additionalTitle?: string;
}

export interface Booking {
  id: string;
  clientId: string;
  clientName: string;
  date: string;
  time: string;
  staff: string;
  site: string;
  status: BookingStatus;
  cancellationSource?: "client" | "staff";
  durationMinutes?: 60 | 90;
  safetyConcern?: boolean;
  /** Explicit safety decision: active flag AND restrict online self-booking. */
  safetyRestrictSelfBooking?: boolean;
  safetyComment?: string;
  createdAt?: string;
  sessionNumber?: number;
  reminderSent?: boolean;
  reminderSentAt?: string;
  clientMobile?: string;
  clientEmail?: string;
  clientDob?: string;
  clientAddress?: string;
  confirmationSent?: boolean;
  confirmationSentAt?: string;
  consentSent?: boolean;
  consentSentAt?: string;
  reminderTiming?: string;
  welfareFollowUp?: boolean;
  noShowReason?: string;
  noShowComments?: string;
  rebookReason?: string;
  rebookComments?: string;
  welfareHistory?: { at: string; action: string; details?: string }[];
  bookingSource?: "Client Self-Booking" | "Staff";
  reminderRequested?: boolean;
}

export type SmsTemplateCategory =
  | "Confirmation"
  | "Reminder"
  | "Welfare"
  | "Consent"
  | "Feedback"
  | "General";

export interface SmsTemplate {
  id: string;
  name: string;
  category: SmsTemplateCategory;
  body: string;
  active: boolean;
}

export type CommunicationChannel = "SMS" | "Email";
export type CommunicationDirection = "Sent" | "Received";
export type CommunicationStatus = "Delivered" | "Sent" | "Received" | "Unread" | "Read" | "Logged" | "Failed";

export interface CommunicationRecord {
  id: string;
  clientId?: string;
  recipientName: string;
  recipientNumber: string;
  channel: CommunicationChannel;
  direction: CommunicationDirection;
  title: string;
  timestamp: string;
  status: CommunicationStatus;
  deliveryStatus?: CommunicationStatus;
  staff: string;
  staffId?: string;
  relatedAppointment?: string;
  appointmentId?: string;
  sessionNumber?: number;
  welfareCheckId?: string;
  category?: SmsTemplateCategory;
  source?: "Create SMS" | "Bookings" | "Confirmed Booking" | "Welfare Check";
  feedbackLink?: string;
  feedbackQuestionSetId?: string;
  feedbackResponseReceived?: boolean;
  feedbackResponseDate?: string;
  starRatingQuestion1?: 1 | 2 | 3 | 4 | 5;
  starRatingQuestion2?: 1 | 2 | 3 | 4 | 5;
  starRatingQuestion3?: 1 | 2 | 3 | 4 | 5;
  averageStarRating?: number;
  starRating?: 1 | 2 | 3 | 4 | 5;
  feedbackComment?: string;
  formsResponseId?: string;
  templateUsed?: string;
  templateId?: string;
  message?: string;
}
