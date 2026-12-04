import { demoEnvironment, practiceStart, practiceEnd } from "../demo/demoEnvironment";
import { getBookings, saveBooking } from "./bookingStore";
import type { Booking } from "../../types";
import {findCoi} from "../coi/coiStore";
import { bookingDateKey } from "../../utils/bookingFormat";

export type ReleasedSlot = { id: string; date: string; time: string };
export type PortalSettings = { enabled: boolean; showInSidebar: boolean; availableWeekdays: number[]; minimumNoticeDays: number; bookingWindowDays: number; maxDailySelfBookings: 2 | 3 | 4; reminderEnabled: boolean; reminderTiming: string; released: ReleasedSlot[] };
const storageKey = "client-engagement-self-booking-demo";
const historyKey = "ces-self-booking-published-history";
const accessKey = "ces-self-booking-access";
export type SelfBookingRestriction = {
  id: string; name: string; mobile: string; dob: string; reason: string; blockedAt: string;
};
export type SelfBookingAccess = { phone: string; email: string; restrictions: SelfBookingRestriction[] };
const accessDefaults:SelfBookingAccess = {phone:"",email:"",restrictions:[]};
const normalName=(name:string)=>name.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
const normalMobile=(mobile:string)=>{
  const digits=mobile.replace(/\D/g,"");
  return digits.startsWith("61")&&digits.length===11?"0"+digits.slice(2):digits;
};
export function sameSelfBookingPerson(a:{name:string;mobile:string;dob?:string},b:{name:string;mobile:string;dob?:string}){
  // Two concordant identifiers are required. A different or omitted DOB does not
  // defeat a matching name + mobile; DOB can also support a changed phone/name.
  const sameName=!!normalName(a.name)&&normalName(a.name)===normalName(b.name);
  const samePhone=!!normalMobile(a.mobile)&&normalMobile(a.mobile)===normalMobile(b.mobile);
  const sameDob=!!a.dob&&!!b.dob&&a.dob===b.dob;
  return (sameName&&samePhone)||(sameName&&sameDob)||(samePhone&&sameDob);
}
export function readSelfBookingAccess():SelfBookingAccess {
  try {
    const data=JSON.parse(window.localStorage.getItem(accessKey)??"{}") as Partial<SelfBookingAccess>;
    const restrictions=Array.isArray(data.restrictions)?data.restrictions.filter((value):value is SelfBookingRestriction=>
      !!value&&typeof value.id==="string"&&typeof value.name==="string"&&typeof value.mobile==="string"&&typeof value.dob==="string"&&typeof value.reason==="string"&&typeof value.blockedAt==="string"):[];
    return {phone:typeof data.phone==="string"?data.phone:"",email:typeof data.email==="string"?data.email:"",restrictions};
  }catch{return {...accessDefaults,restrictions:[]};}
}
export function saveSelfBookingAccess(access:SelfBookingAccess){
  window.localStorage.setItem(accessKey,JSON.stringify(access));
  window.dispatchEvent(new Event("self-booking-access-changed"));
}
export function accessDecision(details:{name:string;mobile:string;dob?:string}):"restricted"|"active"|"safety"|null {
  if(getBookings().some(item=>item.safetyConcern === true && item.safetyRestrictSelfBooking === true && sameSelfBookingPerson(details,{name:item.clientName,mobile:item.clientMobile??"",dob:item.clientDob})))return "safety";
  if(readSelfBookingAccess().restrictions.some(item=>sameSelfBookingPerson(details,item)))return "restricted";
  if(getBookings().some(item=>item.bookingSource==="Client Self-Booking"&&
     (item.status==="Pending"||item.status==="Confirmed")&&
     sameSelfBookingPerson(details,{name:item.clientName,mobile:item.clientMobile??"",dob:item.clientDob})))return "active";
  return null;
}

export type PublishedSlotHistory = ReleasedSlot & {publishedAt:string;withdrawnAt?:string};
export function readPublishedSlotHistory():PublishedSlotHistory[] {
  try {
    const raw=window.localStorage.getItem(historyKey);
    if(raw) {
      const parsed:unknown=JSON.parse(raw);
      if(Array.isArray(parsed))return parsed.filter((item):item is PublishedSlotHistory=>
        !!item&&typeof item.id==="string"&&typeof item.date==="string"&&typeof item.time==="string"&&typeof item.publishedAt==="string");
    }
  }catch{/* Use retained slots when history cannot be read. */}
  // Existing installations had no release audit log; seed from the retained snapshot.
  try {
    const saved=JSON.parse(window.localStorage.getItem(storageKey)??"{}") as {released?:ReleasedSlot[]};
    return (saved.released??[]).map(slot=>({...slot,publishedAt:"Legacy: date unknown"}));
  }catch{return [];}
}

const defaults: PortalSettings = { enabled: false, showInSidebar: true, availableWeekdays: [1,2,3,4,5], minimumNoticeDays: 3, bookingWindowDays: 14, maxDailySelfBookings: 2, reminderEnabled: true, reminderTiming: "1 day before", released: [] };

// Each FC-selected start time releases one 90-minute block.
export function overlapsReleasedSlot(date:string,time:string,released:ReleasedSlot[],exceptId?:string) {
  const start=appointmentStart(date,time);
  return released.some(slot=>slot.date===date && slot.id!==exceptId &&
    start<appointmentStart(slot.date,slot.time)+90*60000 &&
    appointmentStart(slot.date,slot.time)<start+90*60000);
}
function distinctReleasedSlots(released:ReleasedSlot[]) {
  const result:ReleasedSlot[]=[];
  for(const slot of released) {
    if(!overlapsReleasedSlot(slot.date,slot.time,result)) result.push(slot);
  }
  return result;
}
// Keep released, unbooked slots within the FC's total daily capacity.
// Existing booked slots stay protected; they consume capacity as bookings, not twice.
function capReleasedSlots(released: ReleasedSlot[], limit: number): ReleasedSlot[] {
  const active = getBookings().filter(booking => ["Pending","Confirmed","Attended"].includes(booking.status));
  const counts = new Map<string, number>();
  for (const booking of active) {
    const date = bookingDateKey(booking.date);
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  const protectedSlots: ReleasedSlot[] = [];
  const openSlots: ReleasedSlot[] = [];
  for (const slot of distinctReleasedSlots(released)) {
    const start = appointmentStart(slot.date, slot.time);
    const overlapsBooked = active.some(booking => {
      if (bookingDateKey(booking.date) !== slot.date) return false;
      const bookedStart = appointmentStart(slot.date, booking.time);
      return start < bookedStart + (booking.durationMinutes ?? 60) * 60000 && bookedStart < start + 90 * 60000;
    });
    if (overlapsBooked) protectedSlots.push(slot);
    else if ((counts.get(slot.date) ?? 0) < limit) {
      openSlots.push(slot);
      counts.set(slot.date, (counts.get(slot.date) ?? 0) + 1);
    }
  }
  return [...protectedSlots, ...openSlots];
}
export function dailyReservedSessionCount(date: string, settings: PortalSettings): number {
  const bookings = dailyActiveBookingCount(date);
  const released = capReleasedSlots(settings.released, settings.maxDailySelfBookings);
  return bookings + released.filter(slot => slot.date === date && !hasBookingConflict(slot.date, slot.time)).length;
}
export function readPortalSettings(): PortalSettings {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return { ...defaults, released: [] };
    const value: unknown = JSON.parse(stored);
    if (!value || typeof value !== "object") return { ...defaults, released: [] };
    const data = value as Record<string, unknown>;
    return {
      enabled: data.enabled === true,
      showInSidebar: data.showInSidebar !== false,
      availableWeekdays: Array.isArray(data.availableWeekdays) ? [1,2,3,4,5].filter(day => data.availableWeekdays instanceof Array && data.availableWeekdays.includes(day)) : [1,2,3,4,5],
      minimumNoticeDays: Number.isInteger(Number(data.minimumNoticeDays)) && Number(data.minimumNoticeDays) >= 1 && Number(data.minimumNoticeDays) <= 14 ? Number(data.minimumNoticeDays) : 3,
      bookingWindowDays: Number.isInteger(Number(data.bookingWindowDays)) && Number(data.bookingWindowDays) >= 1 && Number(data.bookingWindowDays) <= 14 ? Number(data.bookingWindowDays) : 14,
      maxDailySelfBookings: data.maxDailySelfBookings === 3 || data.maxDailySelfBookings === 4 ? data.maxDailySelfBookings : 2,
      reminderEnabled: data.reminderEnabled !== false,
      reminderTiming: ["1 day before","2 days before","1 week before"].includes(String(data.reminderTiming)) ? String(data.reminderTiming) : "1 day before",
      released: Array.isArray(data.released) ? capReleasedSlots(data.released.filter((slot): slot is ReleasedSlot =>
        !!slot && typeof slot === "object" && typeof slot.id === "string" && /^\d{4}-\d{2}-\d{2}$/.test(slot.date) && /^\d{2}:\d{2}$/.test(slot.time)
      ), data.maxDailySelfBookings === 3 || data.maxDailySelfBookings === 4 ? data.maxDailySelfBookings : 2) : []
    };
  } catch { return { ...defaults, released: [] }; }
}

// Confirmed appointments retain their originally released time until managed through Confirmed Bookings.
export function isConfirmedReleasedSlot(date: string, time: string) {
  return getBookings().some(booking =>
    ["Confirmed","Attended"].includes(booking.status) &&
    bookingDateKey(booking.date) === date && booking.time === time
  );
}
export function savePortalSettings(settings: PortalSettings) {
  const previouslyReleased = readPortalSettings().released;
  const protectedSlots = previouslyReleased.filter(slot => isConfirmedReleasedSlot(slot.date,slot.time));
  const released = capReleasedSlots([...protectedSlots,...settings.released], settings.maxDailySelfBookings);
  // Release history is append-only: withdrawing and later re-publishing the same time
  // creates a new release event, rather than changing an old withdrawn record.
  const keyOf = (slot: ReleasedSlot) => slot.date+"|"+slot.time;
  const afterKeys=new Set(released.map(keyOf));
  const history=readPublishedSlotHistory();
  const timestamp=new Date().toISOString();
  // Seed legacy retained slots once. Their original publish date is not known.
  for(const slot of previouslyReleased){
    if(!history.some(item=>keyOf(item)===keyOf(slot)&&!item.withdrawnAt)){
      history.push({...slot,id:"legacy-"+slot.id,publishedAt:"Legacy: date unknown"});
    }
  }
  for(const slot of released){
    if(!history.some(item=>keyOf(item)===keyOf(slot)&&!item.withdrawnAt)){
      history.push({...slot,id:"release-"+timestamp+"-"+slot.id,publishedAt:timestamp});
    }
  }
  for(const record of history){
    if(!record.withdrawnAt&&!afterKeys.has(keyOf(record)))record.withdrawnAt=timestamp;
  }
  window.localStorage.setItem(historyKey,JSON.stringify(history));
  window.localStorage.setItem(storageKey, JSON.stringify({...settings,released}));
  window.dispatchEvent(new Event("self-booking-demo-changed"));
}
export function subscribePortal(listener: () => void) {
  window.addEventListener("self-booking-demo-changed",listener);
  window.addEventListener("storage",listener);
  return () => { window.removeEventListener("self-booking-demo-changed",listener); window.removeEventListener("storage",listener); };
}
export function localDay(date: Date) { return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-"); }
export function appointmentStart(date: string,time: string) { return new Date(`${date}T${time}:00`).getTime(); }
export function permittedSlot(date:string,time:string) {
  const day = new Date(date+"T12:00:00").getDay();
  const minutes = Number(time.slice(0,2))*60+Number(time.slice(3,5));
  return day>=1 && day<=5 && minutes>=9*60 && minutes<=15*60 && minutes%30===0;
}
export function permittedDate(date: string,settings: PortalSettings,now = new Date()) {
  if (demoEnvironment() === "practice") {
    const weekday = new Date(date+"T12:00:00").getDay();
    return date >= practiceStart && date <= practiceEnd && weekday >= 1 && weekday <= 5 && settings.availableWeekdays.includes(weekday);
  }
  const start = new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const earliest = new Date(start); earliest.setDate(start.getDate()+settings.minimumNoticeDays);
  const latest = new Date(start); latest.setDate(start.getDate()+settings.bookingWindowDays);
  const day = new Date(`${date}T12:00:00`);
  return day >= earliest && day <= latest && day.getDay()>=1 && day.getDay()<=5 && settings.availableWeekdays.includes(day.getDay());
}
export function hasBookingConflict(date: string,time: string,duration = 90) {
  const start = appointmentStart(date,time);
  return getBookings().some(booking => {
    if (!["Pending","Confirmed","Attended"].includes(booking.status)) return false;
    const otherStart = appointmentStart(bookingDateKey(booking.date),booking.time);
    if (!Number.isFinite(otherStart)) return false;
    return start < otherStart + (booking.durationMinutes ?? 60)*60000 && otherStart < start + duration*60000;
  });
}
// Shared staff workload cap: active staff-created and self-booked appointments both count.
// Do not count cancelled or No Show records. Older demo date formats are normalised.
export function dailyActiveBookingCount(date:string, excludeBookingId?:string) {
  return getBookings().filter(booking=>booking.id!==excludeBookingId
    && bookingDateKey(booking.date)===date
    && ["Pending","Confirmed","Attended"].includes(booking.status)).length;
}
export function dailySelfBookingCount(date:string) {
  return dailyActiveBookingCount(date);
}
export function dailySelfBookingLimitReached(date:string, settings:PortalSettings, excludeBookingId?:string) {
  return dailyActiveBookingCount(date,excludeBookingId)>=settings.maxDailySelfBookings;
}
// Only FC-selected 90-minute blocks appear to clients. Actual bookings block conflicts.
export function openPortalSlots(settings: PortalSettings,now = new Date()) {
  if (!settings.enabled) return [];
  return settings.released
    .filter(slot => permittedDate(slot.date,settings,now) &&
      permittedSlot(slot.date,slot.time) &&
      !dailySelfBookingLimitReached(slot.date,settings) &&
      !hasBookingConflict(slot.date,slot.time))
    .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
}
// Browser-only demo: production must implement server-side validation and atomic reservation.
export function confirmDemoSelfBooking(slotId: string, details: { name:string; mobile:string; email:string; dob:string; address:string }) {
  const settings = readPortalSettings();
  const slot = settings.released.find(item => item.id === slotId);
  if (!settings.enabled || !slot || !permittedDate(slot.date,settings) || !permittedSlot(slot.date,slot.time) || dailySelfBookingLimitReached(slot.date,settings) || hasBookingConflict(slot.date,slot.time)) throw new Error("This time is no longer available. Please choose another appointment.");
  const name = details.name.trim(), mobile = details.mobile.trim();
  if (!name || !mobile) throw new Error("Please enter your name and mobile number.");
  if(findCoi({name,mobile,dob:details.dob,address:details.address}).length) throw new Error("This booking requires staff review. Please contact the financial counselling service.");
  if(accessDecision({name,mobile,dob:details.dob})) throw new Error("Online booking is unavailable for these details. Please contact the Financial Counselling Team by phone or email for assistance.");
  const createdAt = new Date().toISOString();
  const booking: Booking = {
    id: `B-SELF-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
    clientId: `C-SELF-${Date.now()}`, clientName:name,clientMobile:mobile,
    clientEmail:details.email.trim() || undefined,clientDob:details.dob || undefined,clientAddress:details.address.trim() || undefined,
    date:slot.date,time:slot.time,durationMinutes:90, staff:"Ron Sharma",site:"Goulburn", status:"Confirmed",
    createdAt,bookingSource:"Client Self-Booking",
    // Messaging is an intent in this prototype, not an actual scheduled/sent SMS.
    reminderRequested:settings.reminderEnabled,reminderTiming:settings.reminderEnabled ? settings.reminderTiming:undefined
  };
  saveBooking(booking);
  return booking;
}
