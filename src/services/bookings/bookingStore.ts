import { recordTestClient, isIsolatedDemo, readTestClients, demoClientLimit, demoBookingLimit, withinPracticeDates, demoEnvironment } from "../demo/demoEnvironment";
import { clients } from "../../data/dummyData";
import { bookings as initialBookings } from "../../data/dummyData";
import type { Booking } from "../../types";
import { readWelfareAutomationRules } from "./welfareAutomationStore";
import { bookingDateKey } from "../../utils/bookingFormat";

const storageKey = "client-engagement-bookings";
const listeners = new Set<() => void>();
let currentBookings: Booking[] | undefined;

function getStorage() {
  if (typeof window === "undefined") return undefined;
  return window.localStorage;
}

function persistBookings(updatedBookings: Booking[]) {
  currentBookings = updatedBookings;
  const storage = getStorage();
  if (storage) {
    storage.setItem(storageKey, JSON.stringify(updatedBookings));
  }
  listeners.forEach((listener) => listener());
}

function isBooking(value: unknown): value is Booking {
  if (typeof value !== "object" || value === null) return false;
  const booking = value as Record<string, unknown>;
  return typeof booking.id === "string" &&
    typeof booking.clientId === "string" &&
    typeof booking.clientName === "string" &&
    typeof booking.date === "string" &&
    typeof booking.time === "string" &&
    typeof booking.staff === "string" &&
    typeof booking.site === "string" &&
    (booking.status === "Pending" || booking.status === "Confirmed" || booking.status === "Attended" || booking.status === "No Show" || booking.status === "Cancelled") &&
    (booking.cancellationSource === undefined || booking.cancellationSource === "client" || booking.cancellationSource === "staff") &&
    (booking.durationMinutes === undefined || booking.durationMinutes === 60 || booking.durationMinutes === 90) &&
    (booking.safetyConcern === undefined || typeof booking.safetyConcern === "boolean") &&
    (booking.safetyComment === undefined || typeof booking.safetyComment === "string") &&
    (booking.createdAt === undefined || typeof booking.createdAt === "string") &&
    (booking.reminderSentAt === undefined || typeof booking.reminderSentAt === "string") &&
    (booking.confirmationSentAt === undefined || typeof booking.confirmationSentAt === "string") &&
    (booking.consentSentAt === undefined || typeof booking.consentSentAt === "string") &&
    (booking.sessionNumber === undefined || typeof booking.sessionNumber === "number") &&
    (booking.noShowReason === undefined || typeof booking.noShowReason === "string") &&
    (booking.noShowComments === undefined || typeof booking.noShowComments === "string") &&
    (booking.rebookReason === undefined || typeof booking.rebookReason === "string") &&
    (booking.rebookComments === undefined || typeof booking.rebookComments === "string") &&
    (booking.welfareHistory === undefined || (Array.isArray(booking.welfareHistory) && booking.welfareHistory.every(item => item && typeof item.at === "string" && typeof item.action === "string")));
}

export function getBookings() {
  if (currentBookings) return currentBookings;

  const storage = getStorage();
  if (!storage) {
    currentBookings = initialBookings;
    return currentBookings;
  }

  const storedBookings = storage.getItem(storageKey);
  if (!storedBookings) {
    currentBookings = initialBookings;
    return currentBookings;
  }

  const parsed: unknown = JSON.parse(storedBookings);
  if (!Array.isArray(parsed) || !parsed.every(isBooking)) {
    throw new Error("Saved bookings are invalid. Clear the local booking data to continue.");
  }
  // Add newly supplied fictional demo scenarios to older browser datasets without deleting saved changes.
  const demoSelfBooked = initialBookings.find(booking => booking.id === "B-DEMO-SELFBOOK");
  currentBookings = demoEnvironment() === "samples" && demoSelfBooked && !parsed.some(booking => booking.id === demoSelfBooked.id)
    ? [...parsed, demoSelfBooked]
    : parsed;
  return currentBookings;
}

export function subscribeToBookings(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Shared prototype booking check for staff and self-booking workflows.
function ensureBookingSlotAvailable(candidate: Booking, existing: Booking[], excludeId?: string) {
  if (!["Pending","Confirmed","Attended"].includes(candidate.status)) return;
  const candidateDate = bookingDateKey(candidate.date);
  const start = new Date(candidateDate+"T"+candidate.time+":00").getTime();
  const end = start + (candidate.durationMinutes ?? 60)*60000;
  const active = existing.filter(item=>item.id!==excludeId
    && bookingDateKey(item.date)===candidateDate
    && ["Pending","Confirmed","Attended"].includes(item.status));
  if (active.some(item=>{
    const otherStart = new Date(candidateDate+"T"+item.time+":00").getTime();
    return start < otherStart+(item.durationMinutes??60)*60000 && otherStart < end;
  })) throw new Error("This time already has an appointment. Choose another time.");
  let limit = 2;
  try {
    const saved = window.localStorage.getItem("client-engagement-self-booking-demo");
    if (saved) {
      const configured = Number((JSON.parse(saved) as {maxDailySelfBookings?:number}).maxDailySelfBookings);
      if (configured===3 || configured===4) limit=configured;
    }
  } catch { /* Use safe default. */ }
  if (active.length>=limit) throw new Error("Daily appointment limit reached. Change the limit in Self-Booking Settings if required.");
}

export function saveBooking(booking: Booking) {
  const current = getBookings();
  if (!withinPracticeDates(bookingDateKey(booking.date))) throw new Error("Practice bookings must be dated October–December 2026.");
  if (demoEnvironment() === "practice" && current.length >= demoBookingLimit) throw new Error("50 practice bookings reached. Reset Demo Data to restart.");
  ensureBookingSlotAvailable(booking,current);
  if (isIsolatedDemo() && !readTestClients().some(client=>client.id===booking.clientId) && readTestClients().length >= demoClientLimit) {
    throw new Error(`Maximum ${demoClientLimit} test client records reached. Reset Demo Data to restart.`);
  }
  recordTestClient({ id:booking.clientId, name:booking.clientName, mobile:booking.clientMobile ?? "", email:booking.clientEmail, dob:booking.clientDob, address:booking.clientAddress });
  if(isIsolatedDemo() && !clients.some(client=>client.id===booking.clientId)) clients.push({ id:booking.clientId,name:booking.clientName,mobile:booking.clientMobile ?? "",email:booking.clientEmail,dob:booking.clientDob,address:booking.clientAddress });
  const updatedBookings = [...current, booking];
  persistBookings(updatedBookings);
}

export function updateBooking(bookingId: string, changes: Partial<Booking>) {
  const current = getBookings();
  if (!current.some((booking) => booking.id === bookingId)) {
    throw new Error(`Booking ${bookingId} was not found.`);
  }
  const updatedBookings = current.map((booking) => {
    if (booking.id !== bookingId) return booking;
    const updated = {...booking,...changes};
    // Keep a fictional appointment-event note even when a status change comes
    // from the public portal or a different screen. Never overwrite notes
    // explicitly supplied by a caller.
    const changedStatus = changes.status && changes.status !== booking.status;
    if (changedStatus && !changes.welfareHistory && ["No Show","Cancelled"].includes(changes.status ?? "")) {
      const at = new Date().toISOString();
      const source = changes.cancellationSource ?? booking.cancellationSource;
      const action = changes.status === "No Show" ? "No Show recorded" : source === "client" ? "Client cancelled appointment" : "Staff cancelled appointment";
      const details = "Scheduled "+bookingDateKey(booking.date)+" at "+booking.time+
        (booking.reminderSent ? "; reminder recorded "+(booking.reminderSentAt ?? "time unknown") : "; no reminder recorded");
      updated.welfareHistory = [...(booking.welfareHistory??[]),{at,action,details}];
    }
    return updated;
  });
  persistBookings(updatedBookings);
}

export function rescheduleBooking(bookingId: string, replacement: Booking) {
  const current = getBookings();
  if (!withinPracticeDates(bookingDateKey(replacement.date))) throw new Error("Practice bookings must be dated October–December 2026.");
  if (demoEnvironment() === "practice" && current.length >= demoBookingLimit) throw new Error("50 practice bookings reached. Reset Demo Data to restart.");
  const original = current.find((booking) => booking.id === bookingId);
  if (!original || !["Pending","Confirmed","No Show","Cancelled"].includes(original.status)) {
    throw new Error("Only Pending, Confirmed, Cancelled or No Show appointments can be rebooked. Attended sessions should use Book Next FC Session.");
  }
  if (current.some((booking) => booking.id === replacement.id)) {
    throw new Error("The new booking could not be saved because its ID already exists.");
  }
  ensureBookingSlotAvailable(replacement,current,bookingId);

  if(isIsolatedDemo() && !readTestClients().some(client=>client.id===replacement.clientId) && readTestClients().length >= demoClientLimit) throw new Error(`Maximum ${demoClientLimit} test clients reached.`);
  recordTestClient({id:replacement.clientId,name:replacement.clientName,mobile:replacement.clientMobile ?? "",email:replacement.clientEmail,dob:replacement.clientDob,address:replacement.clientAddress});
  if(isIsolatedDemo() && !clients.some(client=>client.id===replacement.clientId)) clients.push({id:replacement.clientId,name:replacement.clientName,mobile:replacement.clientMobile ?? ""});
  const rules=readWelfareAutomationRules();
  const originalDate=bookingDateKey(original.date);
  const originalStart=new Date(`${originalDate}T${original.time}:00`);
  const missed=Number.isFinite(originalStart.getTime()) && originalStart.getTime()<Date.now();
  const preserveNoShow=original.status==="No Show" || (rules.rebookingCountsAsNoShow && missed);
  const updatedBookings = [
    ...current.map((booking) => booking.id === bookingId ? {
      ...booking,
      status: preserveNoShow ? "No Show" as const : "Cancelled" as const,
      ...(preserveNoShow ? {noShowReason:booking.noShowReason??"Rebooked following a missed appointment"} : {}),
      welfareHistory:[...(booking.welfareHistory??[]),{at:new Date().toISOString(),action:"Rebook completed",details:booking.rebookReason??"New appointment scheduled"}]
    } : booking),
    replacement
  ];
  persistBookings(updatedBookings);
}
