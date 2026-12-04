import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { readConfirmedRules } from "../../services/bookings/confirmedActionPreferences";
import { allBookingQuickActions, readBookingQuickActionDefaults, saveBookingQuickActionDefaults, type BookingQuickActionDefaults } from "../../services/bookings/bookingQuickActionPreferences";
import "./BookingsUpgrade.css";
import FeedbackRequestModal, { type FeedbackRequestContext } from "../../components/FeedbackRequestModal";
import BookingSectionReport from "../../components/BookingSectionReport";
import { clients } from "../../data/dummyData";
import { demoEnvironment, practiceStart, practiceEnd, withinPracticeDates } from "../../services/demo/demoEnvironment";
import { useBookings } from "../../hooks/useBookings";
import {findCoi,recordCoiDecision} from "../../services/coi/coiStore";
import { rescheduleBooking, saveBooking } from "../../services/bookings/bookingStore";
import { getFeedbackSettings } from "../../services/feedback/feedbackSettingsStore";
import { dailySelfBookingLimitReached, readPortalSettings } from "../../services/bookings/selfBookingStore";
import type { Booking } from "../../types";
import { formatBookingDate, formatBookingTime } from "../../utils/bookingFormat";

type CalendarSlot = { date: string; time: string };
type ClientDetails = { id: string; name: string; mobile: string; email?: string; dob?: string; address?: string };
type AppointmentDuration = 60 | 90;

const appointmentTimes = Array.from({ length: 13 }, (_, index) => {
  const minutes = 9 * 60 + index * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

function dateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function nextWeekdays() {
  const today = new Date();
  const daysUntilNextMonday = 8 - (today.getDay() || 7);
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysUntilNextMonday);
  return Array.from({ length: 5 }, (_, index) => {
    const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
    return { value: dateInputValue(day), date: day };
  });
}

function bookingDateKey(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const legacyDate = value.match(/^(\d{2}) ([A-Za-z]{3}) (\d{4})$/);
  if (legacyDate) {
    const date = new Date(`${legacyDate[2]} ${legacyDate[1]}, ${legacyDate[3]}`);
    return dateInputValue(date);
  }
  return value;
}

function displayDate(value: string) {
  const date = new Date(`${bookingDateKey(value)}T12:00:00`);
  return new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
}

function normalizedPhone(value: string) {
  return value.replace(/\D/g, "");
}

function timeAfterMinutes(value: string, minutesToAdd: number) {
  const [hours, minutes] = value.split(":").map(Number);
  const totalMinutes = hours * 60 + minutes + minutesToAdd;
  return `${String(Math.floor(totalMinutes / 60) % 24).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
}


function parsePastedCrm(text: string) {
  const cleaned = text.replace(/&#x20;|&nbsp;/gi," ").replace(/<br\s*\/?\s*>/gi,"\n").replace(/\r/g,"");
  const labels = ["Alias / Nickname","Client Status","Pseudonym used","Date of Birth Estimated","Date of Birth","Gender","Preferred Pronoun","Pronoun (Other)","Contact Instructions","Phone Other","Mobile","Phone","Age","Assigned to","Primary Address Street","Email Address","Name"];
  const escaped = labels.map(v=>v.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
  const boundary = new RegExp("(?:^|[\\n\\t|])\\s*("+escaped.join("|")+")\\s*:\\s*","gi");
  const found = [...cleaned.matchAll(boundary)];
  const data:Record<string,string> = {};
  for(let i=0;i<found.length;i++){
    const key=found[i][1].toLowerCase();
    const value=cleaned.slice((found[i].index??0)+found[i][0].length,i+1<found.length?found[i+1].index:cleaned.length).trim().replace(/^\|+|\|+$/g,"").trim();
    if(value && !data[key]) data[key]=value.split("\n")[0].trim();
  }
  const name=(data["name"]??"").trim();
  const dobRaw=(data["date of birth"]??"").trim();
  const match=dobRaw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  const dob=match?`${match[3]}-${match[2].padStart(2,"0")}-${match[1].padStart(2,"0")}`:"";
  const mobileCandidate=[data["mobile"],data["phone"],data["phone other"]].find(v=>v && v.replace(/\D/g,"").length>=8) || "";
  const mobile=mobileCandidate.replace(/[^0-9+ ()-]/g,"").trim();
  const rawEmail=data["email address"]??"";
  const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)?rawEmail:"";
  const addressText = cleaned.replace(/<[^>]*>/g," ").replace(/\u00a0/g," ").replace(/&nbsp;/gi," ");
  const addressLines = addressText.split(/\n/).map(line=>line.replace(/[|*]/g,"").trim()).filter(Boolean);
  const stateCode = "(?:NSW|ACT|VIC|QLD|SA|WA|TAS|NT)";
  const locality = new RegExp("^([A-Za-z][A-Za-z .'-]+?)\\s+("+stateCode+")\\s+(\\d{4})\\b","i");
  let address = (data["primary address street"]||"").trim();
  if (!address) {
    for (let i=0;i<addressLines.length;i++) {
      const line=addressLines[i];
      const street = line.match(/(?:^|\s)(\d+[A-Za-z]?(?:\/\d+[A-Za-z]?)?\s+[A-Za-z][A-Za-z0-9 .'-]+?\s+(?:St|Street|Rd|Road|Ave|Avenue|Dr|Drive|Cct|Circuit|Cres|Crescent|Pde|Parade|Pl|Place|Ct|Court|Ln|Lane|Way|Hwy|Highway|Blvd|Boulevard))\b/i);
      const city = addressLines[i+1]?.match(locality) || line.match(new RegExp("("+locality.source+")","i"));
      if (street && city) {address=street[1].trim()+", "+city[1].trim()+" "+city[2].toUpperCase()+" "+city[3];break;}
    }
  }
  const suspiciousWords = /\b(Goldmsith)\b/i;
  const addressSuggestion = suspiciousWords.test(address) ? address.replace(suspiciousWords,"Goldsmith") : "";
  return {name,dob,mobile,email,address,addressSuggestion};
}

export default function Bookings() {
  const location = useLocation();
  const navigate = useNavigate();
  const bookings = useBookings();
  const [calendarWeekStart,setCalendarWeekStart] = useState(() => demoEnvironment() === "practice" ? "2026-10-05" : nextWeekdays()[0].value);
  const week = useMemo(() => {
    const monday = new Date(calendarWeekStart+"T12:00:00");
    return Array.from({length:5},(_,i)=>{ const date = new Date(monday); date.setDate(monday.getDate()+i); return {value:dateInputValue(date),date}; });
  },[calendarWeekStart]);
  function moveBookingWeek(delta:number) {
    const date = new Date(calendarWeekStart+"T12:00:00");
    date.setDate(date.getDate()+delta*7);
    const next = dateInputValue(date);
    if (demoEnvironment() === "practice" && (next < "2026-09-28" || next > "2026-12-28")) return;
    setCalendarWeekStart(next);
  }
  const [aboutOpen, setAboutOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [rebookFromBookingId, setRebookFromBookingId] = useState("");
  const [welfareRebookWithinDays,setWelfareRebookWithinDays]=useState<number|null>(null);
  const [welfareSourceBookingId,setWelfareSourceBookingId]=useState("");
  const [clientName, setClientName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [showEmail, setShowEmail] = useState(()=>window.localStorage.getItem("ces-booking-show-email")==="true");
  const [dob, setDob] = useState("");
  const [showDob, setShowDob] = useState(()=>window.localStorage.getItem("ces-booking-show-dob")==="true");
  const [address, setAddress] = useState("");
  const [addressMatches,setAddressMatches] = useState<string[]>([]);
  const [addressLookupBusy,setAddressLookupBusy] = useState(false);
  const [addressLookupMessage,setAddressLookupMessage] = useState("");
  const [addressLookupOpen,setAddressLookupOpen] = useState(false);
  const addressApiKey = (import.meta.env.VITE_GEOAPIFY_API_KEY as string | undefined)?.trim() ?? "";
  useEffect(()=>{
    if(!addressLookupOpen || !addressApiKey || address.trim().length<5){setAddressMatches([]);setAddressLookupBusy(false);return;}
    const abort = new AbortController();
    const timer=window.setTimeout(async()=>{
      setAddressLookupBusy(true);
      try{
        const url=new URL("https://api.geoapify.com/v1/geocode/autocomplete");
        url.searchParams.set("text",address);url.searchParams.set("filter","countrycode:au");url.searchParams.set("format","json");url.searchParams.set("limit","6");url.searchParams.set("apiKey",addressApiKey);
        const response=await fetch(url.toString(),{signal:abort.signal});
        if(!response.ok)throw new Error("Lookup unavailable");
        const data=await response.json() as {results?:Array<{formatted?:string;address_line1?:string;address_line2?:string;state_code?:string;postcode?:string;country_code?:string}>};
        const list=(data.results??[]).filter(x=>!x.country_code || x.country_code.toLowerCase()==="au").map(x=>x.formatted || [x.address_line1,x.address_line2].filter(Boolean).join(", ")).filter((x):x is string=>Boolean(x));
        setAddressMatches([...new Set(list)]);setAddressLookupMessage(list.length?"":"No matching addresses. You can still enter the address manually.");
      }catch(error){if(!abort.signal.aborted){setAddressMatches([]);setAddressLookupMessage("Address suggestions are unavailable. Enter the address manually.");}}
      finally{if(!abort.signal.aborted)setAddressLookupBusy(false);}
    },350);
    return ()=>{window.clearTimeout(timer);abort.abort();};
  },[address,addressApiKey,addressLookupOpen]);

  const [showAddress, setShowAddress] = useState(()=>window.localStorage.getItem("ces-booking-show-address")==="true");
  const [manualSessionOpen, setManualSessionOpen] = useState(false);
  const [clientOptionsOpen, setClientOptionsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [clientPickerOpen,setClientPickerOpen] = useState(false);
  const [crmOpen,setCrmOpen] = useState(false);
  const [crmText,setCrmText] = useState("");
  const [crmNotice,setCrmNotice] = useState("");
  const [addressSuggestion,setAddressSuggestion] = useState("");
  function importCrm(){const found=parsePastedCrm(crmText);if(!found.name){setCrmNotice("No client name found. Check the copied CRM format.");return;}setClientName(found.name);setSelectedClientId("");setClientPickerOpen(false);setAddressSuggestion(found.addressSuggestion);if(found.dob){setDob(found.dob);setShowDob(true);}if(found.mobile)setMobile(found.mobile);if(found.email){setEmail(found.email);setShowEmail(true);}if(found.address){setAddress(found.address);setShowAddress(true);}setCrmNotice("Details added to the booking form. Please verify before saving.");setCrmText("");}
  function changeClientField(field:"email"|"dob"|"address",visible:boolean){window.localStorage.setItem("ces-booking-show-"+field,String(visible));if(field==="email")setShowEmail(visible);else if(field==="dob")setShowDob(visible);else setShowAddress(visible);}
  const [sessionSettingOpen,setSessionSettingOpen] = useState(()=>window.localStorage.getItem("ces-booking-manual-session-v1")==="true");
  const [sessionNumber, setSessionNumber] = useState(1);
  const [selectedSlot, setSelectedSlot] = useState<CalendarSlot | null>(null);
  const [calendarBookedDetails,setCalendarBookedDetails] = useState<Booking|null>(null);
  const [durationMinutes, setDurationMinutes] = useState<AppointmentDuration>(60);
  const [sendConfirmation, setSendConfirmation] = useState(() => readBookingQuickActionDefaults().sendConfirmation);
  const [sendReminder, setSendReminder] = useState(() => readBookingQuickActionDefaults().sendReminder);
  const [reminderTiming, setReminderTiming] = useState("1 day before");
  const [sendConsent, setSendConsent] = useState(() => readBookingQuickActionDefaults().sendConsent);
  const [confirmBooking, setConfirmBooking] = useState(() => readBookingQuickActionDefaults().confirmBooking);
  const [markAttended, setMarkAttended] = useState(() => readBookingQuickActionDefaults().markAttended);
  const [notice, setNotice] = useState("");
  const [quickActionsDirty, setQuickActionsDirty] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [quickActionView, setQuickActionView] = useState<"classic" | "sass">(() => {
    try { return window.localStorage.getItem("ces-booking-quick-action-view") === "sass" ? "sass" : "classic"; }
    catch { return "classic"; }
  });
  function changeQuickActionView(view: "classic" | "sass") {
    setQuickActionView(view);
    try { window.localStorage.setItem("ces-booking-quick-action-view", view); } catch { /* Keep the selected view for this session. */ }
  }
  const [bookingMenuOpen, setBookingMenuOpen] = useState(false);
  const [showPageReport,setShowPageReport]=useState(false);
  const titleMenuRef=useRef<HTMLDivElement>(null);
  const quickActionsHeadingRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!bookingMenuOpen)return;
    const dismiss=(event:PointerEvent)=>{if(!titleMenuRef.current?.contains(event.target as Node))setBookingMenuOpen(false);};
    const escape=(event:KeyboardEvent)=>{if(event.key==="Escape")setBookingMenuOpen(false);};
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",escape);
    return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",escape);};
  },[bookingMenuOpen]);
  useEffect(()=>{
    if(!quickMenuOpen)return;
    const dismiss=(event:PointerEvent)=>{if(!quickActionsHeadingRef.current?.contains(event.target as Node))setQuickMenuOpen(false);};
    const escape=(event:KeyboardEvent)=>{if(event.key==="Escape")setQuickMenuOpen(false);};
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",escape);
    return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",escape);};
  },[quickMenuOpen]);
  const [feedbackContext, setFeedbackContext] = useState<FeedbackRequestContext | null>(null);
  const [lastSavedBooking, setLastSavedBooking] = useState<Booking | null>(null);
  const [feedbackAvailable] = useState(() => getFeedbackSettings().availability.bookings);

  const currentQuickActions: BookingQuickActionDefaults = { sendConfirmation, sendReminder, sendConsent, confirmBooking, markAttended };


  function selectQuickActions(values: BookingQuickActionDefaults) {
    setSendConfirmation(values.sendConfirmation);
    setSendReminder(values.sendReminder);
    setSendConsent(values.sendConsent);
    setConfirmBooking(values.confirmBooking);
    setMarkAttended(values.markAttended && !values.confirmBooking);
    setQuickActionsDirty(true);
  }

  function rememberQuickActions() {
    saveBookingQuickActionDefaults(currentQuickActions);
    setQuickActionsDirty(false);
    setNotice("Quick Action defaults saved for future bookings.");
  }

  useEffect(() => {
    const state = location.state as { rebookClient?: ClientDetails; rebookFromBookingId?: string; nextFcSession?: boolean; nextSessionNumber?: number; welfareRebookWithinDays?: number } | null;
    const client = state?.rebookClient;
    if (!client) return;
    setRebookFromBookingId(state?.nextFcSession ? "" : state?.rebookFromBookingId ?? "");
    setWelfareRebookWithinDays(state?.welfareRebookWithinDays ?? null);
    setWelfareSourceBookingId(state?.welfareRebookWithinDays ? state?.rebookFromBookingId ?? "" : "");
    if (state?.nextFcSession) {
      const rules = readConfirmedRules();
      setManualSessionOpen(true);
      setSessionNumber(state.nextSessionNumber ?? 2);
      setConfirmBooking(rules.nextSessionStatus === "Confirmed");
      setMarkAttended(false);
    }
    setSelectedClientId(client.id);
    setClientName(client.name);
    setMobile(client.mobile);
    setEmail(client.email ?? "");
    setDob(client.dob ?? "");
    setAddress(client.address ?? "");
    setSelectedSlot(null);
    // Rebook and Next FC Session reuse this calendar with the existing client details.
    setCalendarOpen(true);
    // Clear the navigation payload so returning to Bookings doesn't re-open this dialog.
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  const duplicateCandidates = useMemo(() => {
    const candidates: ClientDetails[] = [
      ...clients.map((client) => ({ ...client })),
      ...bookings.map((booking) => ({
        id: booking.clientId,
        name: booking.clientName,
        mobile: booking.clientMobile ?? "",
        email: booking.clientEmail,
        dob: booking.clientDob,
        address: booking.clientAddress
      }))
    ];
    const matches = candidates.filter((candidate) => {
      if (selectedClientId && candidate.id === selectedClientId) return false;
      const sameName = clientName.trim().length > 1 && candidate.name.toLocaleLowerCase() === clientName.trim().toLocaleLowerCase();
      const sameMobile = normalizedPhone(mobile).length > 5 && normalizedPhone(candidate.mobile) === normalizedPhone(mobile);
      const sameEmail = email.trim() && candidate.email?.toLocaleLowerCase() === email.trim().toLocaleLowerCase();
      const sameDob = dob && candidate.dob === dob;
      return sameName || sameMobile || sameEmail || sameDob;
    });
    return matches.filter((candidate, index) => matches.findIndex((item) => item.id === candidate.id) === index);
  }, [bookings, clientName, dob, email, mobile, selectedClientId]);
  const existingClients = useMemo(() => {
    const clientsFromBookings: ClientDetails[] = bookings.map((booking) => ({
      id: booking.clientId,
      name: booking.clientName,
      mobile: booking.clientMobile ?? "",
      email: booking.clientEmail,
      dob: booking.clientDob,
      address: booking.clientAddress
    }));
    return [...clients.map((client) => ({ ...client })), ...clientsFromBookings]
      .filter((client, index, all) => all.findIndex((item) => item.id === client.id) === index);
  }, [bookings]);

  const selectedSlotIsAvailable = (slot: CalendarSlot, duration = durationMinutes) => {
    const start = slot.time.split(":").map(Number);
    const startMinutes = start[0] * 60 + start[1];
    const slotEnd = startMinutes + duration;
    if (!withinPracticeDates(slot.date) || slotEnd > 16 * 60 || dailySelfBookingLimitReached(slot.date,readPortalSettings(),rebookFromBookingId || undefined)) return false;
    if(welfareRebookWithinDays !== null) {
      const today=new Date();today.setHours(0,0,0,0);
      const chosen=new Date(slot.date+"T12:00:00");
      const days=Math.floor((chosen.getTime()-today.getTime())/86400000);
      if(days < 0 || days >= welfareRebookWithinDays) return false;
    }
    return !bookings.some((booking) => {
      if (bookingDateKey(booking.date) !== slot.date || !["Pending", "Confirmed", "Attended"].includes(booking.status)) return false;
      const [hour, minute] = booking.time.split(":").map(Number);
      const bookingStart = hour * 60 + minute;
      const bookingEnd = bookingStart + (booking.durationMinutes ?? 60);
      return startMinutes < bookingEnd && bookingStart < slotEnd;
    });
  };

  function useClient(client: ClientDetails) {
    setSelectedClientId(client.id);
    setClientName(client.name);
    setMobile(client.mobile);
    setEmail(client.email ?? "");
    setDob(client.dob ?? "");
    setAddress(client.address ?? "");
  }

  function selectClient(clientId: string) {
    setSelectedClientId(clientId);
    if (!clientId) {
      setClientName("");
      setMobile("");
      setEmail("");
      setDob("");
      setAddress("");
      return;
    }
    const client = existingClients.find((item) => item.id === clientId);
    if (client) useClient(client);
  }

  function chooseSlot(slot: CalendarSlot) {
    setSelectedSlot(slot);
    setCalendarOpen(false);
    setNotice("");
  }

  function changeDuration(duration: AppointmentDuration) {
    setDurationMinutes(duration);
    if (selectedSlot && !selectedSlotIsAvailable(selectedSlot, duration)) {
      setSelectedSlot(null);
      setNotice(`The selected time is not available for a ${duration === 60 ? "1-hour" : "90-minute"} appointment. Choose another slot.`);
    }
  }

  function saveNewBooking() {
    if (!clientName.trim() || !mobile.trim() || !selectedSlot) {
      setNotice("Enter the client's name and mobile, and select an Outlook slot.");
      return;
    }
    if (!selectedSlotIsAvailable(selectedSlot)) {
      setNotice("That Outlook slot is no longer available. Please choose another time.");
      setSelectedSlot(null);
      return;
    }

    const clientId = selectedClientId || `C-${Date.now()}`;
    const status = markAttended ? "Attended" : confirmBooking ? "Confirmed" : "Pending";
    const createdAt = new Date().toISOString();
    const previousSessionNumbers = bookings
      .filter((item) => item.clientId === clientId && ["Confirmed", "Attended"].includes(item.status) && item.sessionNumber !== undefined)
      .flatMap((item) => item.sessionNumber === undefined ? [] : [item.sessionNumber]);
    const booking: Booking = {
      id: `B-${Date.now()}`,
      clientId,
      clientName: clientName.trim(),
      date: selectedSlot.date,
      time: selectedSlot.time,
      createdAt,
      durationMinutes,
      staff: "Ron Sharma",
      site: "Goulburn",
      status,
      sessionNumber: rebookFromBookingId ? bookings.find(item=>item.id===rebookFromBookingId)?.sessionNumber : manualSessionOpen ? sessionNumber : ["Confirmed", "Attended"].includes(status) ? Math.max(0, ...previousSessionNumbers) + 1 : undefined,
      reminderSent: sendReminder,
      reminderSentAt: sendReminder ? createdAt : undefined,
      clientMobile: mobile.trim(),
      clientEmail: email.trim() || undefined,
      clientDob: dob || undefined,
      clientAddress: address.trim() || undefined,
      confirmationSent: sendConfirmation,
      confirmationSentAt: sendConfirmation ? createdAt : undefined,
      consentSent: sendConsent,
      consentSentAt: sendConsent ? createdAt : undefined,
      reminderTiming: sendReminder ? reminderTiming : undefined
    };

    const coiMatches=findCoi({name:clientName,mobile,dob,address});
    let coiOverrideReason="";
    if(coiMatches.length){
      const reason=window.prompt(`ACTIVE COI FLAG: ${coiMatches.map(entry=>entry.reason).join(" | ")}.\nBooking is blocked unless you record an override reason. Leave blank to cancel.`);
      if(!reason?.trim()){setNotice("Booking stopped: an active Conflict of Interest was identified.");return;}
      if(!window.confirm("Override this active COI for this specific appointment? The decision will be audited."))return;
      coiOverrideReason=reason.trim();
    }
    try {
      if (rebookFromBookingId) {
        rescheduleBooking(rebookFromBookingId, booking);
        setRebookFromBookingId("");
        setNotice(`Booking rebooked for ${displayDate(booking.date)} at ${formatBookingTime(booking.time)}.`);
      } else {
        saveBooking(booking);
        setNotice(`Booking saved for ${displayDate(booking.date)} at ${formatBookingTime(booking.time)}.`);
      }
      if(coiOverrideReason)coiMatches.forEach(entry=>recordCoiDecision(entry.id,"Override for booking",`Booking ${booking.id}: ${coiOverrideReason}`));
      setLastSavedBooking(booking);
      if(welfareSourceBookingId) {
        navigate("/welfare?tab=Welfare%20Checks&bookingId="+encodeURIComponent(welfareSourceBookingId));
      }
    } catch (error) {
      setNotice(error instanceof Error ? `Booking could not be saved: ${error.message}` : "Booking could not be saved.");
    }
  }

  function requestFeedback() {
    if (!lastSavedBooking) return;
    setFeedbackContext({
      clientId: lastSavedBooking.clientId,
      clientName: lastSavedBooking.clientName,
      mobile: lastSavedBooking.clientMobile ?? "",
      staffName: lastSavedBooking.staff,
      site: lastSavedBooking.site,
      appointmentId: lastSavedBooking.id,
      sessionNumber: lastSavedBooking.sessionNumber,
      appointmentLabel: `${displayDate(lastSavedBooking.date)} · ${formatBookingTime(lastSavedBooking.time)}`,
      source: "Bookings",
      unattended: lastSavedBooking.status !== "Attended"
    });
  }

  return (
    <section>
      <div className="page-header sms-page-header ces-heading-theme ces-heading--bookings" ref={titleMenuRef} onClick={event=>{
        const target=event.target as HTMLElement;
        if(target.closest(".sms-title-menu,.sms-title-toggle"))return;
        if(target.closest("button,a,input,select,textarea")){setBookingMenuOpen(false);return;}
        setBookingMenuOpen(open=>!open);
      }}>
        <div className="sms-title-wrap">
          <h2>
            <button type="button" className="sms-title-toggle" aria-expanded={bookingMenuOpen} aria-controls="bookings-page-options" onClick={() => setBookingMenuOpen((open) => !open)}>
              Bookings <span className={bookingMenuOpen ? "sms-title-chevron open" : "sms-title-chevron"} aria-hidden="true" />
            </button>
          </h2>
          {bookingMenuOpen && (
            <nav id="bookings-page-options" className="sms-title-menu" aria-label="Bookings options">
              <button type="button" onClick={() => { setBookingMenuOpen(false); navigate("/settings?section=Workflow%20%26%20Display&from=bookings"); }}>Booking settings</button>
              <button type="button" onClick={() => {setBookingMenuOpen(false);setShowPageReport(true);}}>Booking Reports</button>
              <button type="button" onClick={() => {setBookingMenuOpen(false);navigate("/coi-register");}}>COI Register</button>
            </nav>
          )}
          <p>Create a new or repeat client appointment, select an Outlook-linked time, and track next steps.</p>
        </div>
        <div className="booking-heading-actions">
          <button type="button" className="secondary-button" aria-expanded={aboutOpen} onClick={() => setAboutOpen((open) => !open)}>About</button>
        </div>
      </div>

      {showPageReport&&<BookingSectionReport section="Bookings" bookings={bookings} onClose={()=>setShowPageReport(false)} onFullReport={()=>navigate("/reporting?report=appointments&from=bookings")}/>}
      {aboutOpen && (
        <aside className="sms-about-panel booking-about-panel" aria-label="About Bookings">
          <div className="panel-heading">
            <h3>About Bookings</h3>
            <button type="button" className="sms-close-button" aria-label="Close About" onClick={() => setAboutOpen(false)}>Close</button>
          </div>
          <p>The Bookings area creates new or repeat client appointments. Staff enter or reuse basic client details, the system flags possible duplicates, and an Outlook-linked time slot is selected. The booking can then be saved as Pending or Confirmed, with optional confirmation, reminder and consent actions.</p>
        </aside>
      )}

      <div className="booking-layout">
        <article className="panel booking-form-panel">
          <div className="panel-heading">
            <div>
              <h3><button type="button" className="booking-pressable-heading" aria-expanded={clientOptionsOpen} onClick={()=>setClientOptionsOpen(x=>!x)}>New Client Booking <span aria-hidden="true">{clientOptionsOpen?"⌃":"⌄"}</span></button></h3>
              <p className="booking-panel-note">Enter client details, then choose an available calendar slot.</p>
              {clientOptionsOpen && <div className="booking-client-field-menu" role="group" aria-label="Choose visible client details"><span>Show on booking form</span>{([["email","Email",showEmail],["dob","Date of birth",showDob],["address","Address",showAddress]] as const).map(([id,label,visible])=><label key={id}><input type="checkbox" checked={visible} onChange={event=>changeClientField(id,event.target.checked)}/>{label}</label>)}</div>}
              <div className="booking-heading-shortcuts">{selectedClientId && <button type="button" className="secondary-button" onClick={()=>setHistoryOpen(x=>!x)} aria-expanded={historyOpen}>View history</button>}</div>
            </div>
          </div>

          {findCoi({name:clientName,mobile,dob,address}).length>0&&<div role="alert" className="booking-coi-alert" style={{padding:"12px 14px",background:"#fff0e2",border:"2px solid #b96538",borderRadius:10,marginBottom:12,color:"#713d21"}}>
            <strong>Active Conflict of Interest — staff review required</strong>
            <p style={{margin:"5px 0 0"}}>This client's details match the COI Register. Saving will require an explicit override reason, which is kept in the audit record.</p>
          </div>}
          <div className="form-grid booking-form-grid">
<div className="booking-name-crm-row">
            <div className="booking-client-name-field">
              <label htmlFor="booking-client-name">Client name <span className="booking-required">*</span></label>
              <div className="booking-client-input-row">
                <input id="booking-client-name" value={clientName} onChange={event=>{setClientName(event.target.value);setSelectedClientId("");setClientPickerOpen(false);}} placeholder="Type a name or select existing..." autoComplete="off" aria-expanded={clientPickerOpen} aria-controls="booking-existing-list" />
                <button type="button" className="booking-client-picker-button" aria-label="Choose existing client" aria-expanded={clientPickerOpen} onClick={()=>setClientPickerOpen(open=>!open)}>⌄</button>
              </div>
              {clientPickerOpen && <div className="booking-client-picker-list" id="booking-existing-list" role="listbox" aria-label="Existing clients">
                {existingClients.filter(client=>{const q=clientName.trim().toLowerCase();return !q || client.name.toLowerCase().includes(q) || q.split(/\s+/).every(part=>client.name.toLowerCase().includes(part));}).slice(0,12).map(client=><button type="button" key={client.id} role="option" aria-selected={selectedClientId===client.id} onClick={()=>{selectClient(client.id);setClientPickerOpen(false);}}><strong>{client.name}</strong><span>{client.mobile}</span></button>)}

              </div>}
            </div>
            <div className="booking-crm-import">
              <button type="button" className="booking-crm-toggle" aria-expanded={crmOpen} onClick={()=>setCrmOpen(v=>!v)}>CRM Data <span aria-hidden="true">{crmOpen?"⌃":"⌄"}</span></button>
              {crmOpen && <div className="booking-crm-body"><label htmlFor="booking-crm-paste">Paste copied CRM client details</label><textarea id="booking-crm-paste" value={crmText} onChange={event=>{setCrmText(event.target.value);setCrmNotice("");}} rows={5} placeholder="Paste Name, Date of Birth, Mobile, Address and Email details here..." /><button type="button" className="secondary-button" disabled={!crmText.trim()} onClick={importCrm}>Fill booking details</button><small>Only matching booking fields are used. Unrelated CRM details are ignored; pasted text is cleared after import.</small>{crmNotice&&<p role="status">{crmNotice}</p>}{addressSuggestion&&<div className="booking-address-suggestion"><span>Possible spelling correction (not address-verified): {addressSuggestion}</span><button type="button" className="secondary-button" onClick={()=>{setAddress(addressSuggestion);setAddressSuggestion("");}}>Use suggested spelling</button></div>}</div>}
            </div>
</div>
            <div className="booking-optional-field booking-mobile-field">
              <div className="booking-field-heading">
                <label htmlFor="booking-mobile">Mobile number <span className="booking-required">*</span></label>
              </div>
              <input id="booking-mobile" value={mobile} onChange={(event) => { setMobile(event.target.value); setSelectedClientId(""); }} placeholder="04XX XXX XXX" />
            </div>
            {showEmail && <div className="booking-optional-field">
              <div className="booking-field-heading">
                <label htmlFor="booking-email">Email <span className="booking-optional">(optional)</span></label>

              </div>
              <input id="booking-email" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setSelectedClientId(""); }} placeholder="client@email.com" />
            </div>}
            {showDob && <div className="booking-optional-field">
              <div className="booking-field-heading">
                <label htmlFor="booking-dob">Date of birth <span className="booking-optional">(optional)</span></label>

              </div>
              <input id="booking-dob" type="date" value={dob} onChange={(event) => { setDob(event.target.value); setSelectedClientId(""); }} />
            </div>}
            {showAddress && <div className="booking-optional-field">
              <div className="booking-field-heading">
                <label htmlFor="booking-address">Address <span className="booking-optional">(optional)</span></label>

              </div>
              <div className="booking-address-autocomplete">
                <input id="booking-address" value={address} onChange={(event) => { setAddress(event.target.value);setSelectedClientId("");setAddressLookupOpen(true);setAddressLookupMessage(""); }} onFocus={()=>{if(address.trim().length>4)setAddressLookupOpen(true);}} placeholder="Start typing e.g. 13A Henry Street, Goulburn..." autoComplete="off" aria-expanded={addressLookupOpen && addressMatches.length>0} aria-controls="booking-address-results" />
                {addressLookupOpen && addressApiKey && addressMatches.length>0 && <div id="booking-address-results" className="booking-address-results" role="listbox" aria-label="Australian address suggestions">{addressMatches.map(item=><button type="button" key={item} role="option" aria-selected={false} onClick={()=>{setAddress(item);setAddressMatches([]);setAddressLookupOpen(false);setAddressLookupMessage("");}}>{item}</button>)}</div>}
                {addressLookupOpen && addressLookupBusy && <small role="status">Finding Australian addresses…</small>}
                {addressLookupOpen && !addressLookupBusy && addressLookupMessage && address.trim().length>=5 && <small role="status">{addressLookupMessage}</small>}
                {!addressApiKey && <small>Manual entry available. Live Australian address suggestions require an address lookup API key.</small>}
              </div>
            </div>}
            {sessionSettingOpen && <div className="booking-optional-field">
              <div className="booking-field-heading">
                <span className="booking-field-label">Session <span className="booking-optional">(optional)</span></span>
                <button type="button" className="booking-field-toggle" aria-expanded={manualSessionOpen} onClick={() => setManualSessionOpen((visible) => !visible)}>{manualSessionOpen ? "Hide" : "Log manually"}</button>
              </div>
              {manualSessionOpen ? (
                <select aria-label="Manually logged client session" value={sessionNumber} onChange={(event) => setSessionNumber(Number(event.target.value))}>
                  {[1, 2, 3, 4, 5].map((session) => <option key={session} value={session}>Session {session}</option>)}
                </select>
              ) : <small className="booking-field-help">Session numbers are added automatically when a booking is confirmed.</small>}
            </div>}
          </div>

          {historyOpen && selectedClientId && <aside className="booking-client-history"><h4>Client booking history</h4>{bookings.filter(item=>item.clientId===selectedClientId).length ? bookings.filter(item=>item.clientId===selectedClientId).sort((a,b)=>b.date.localeCompare(a.date)).map(item=><div key={item.id}><strong>{formatBookingDate(item.date)} · {formatBookingTime(item.time)}</strong><span>{item.status} · Session {item.sessionNumber??1}</span></div>) : <p>No previous bookings recorded for this client.</p>}</aside>}

          {duplicateCandidates.length > 0 && (
            <aside className="booking-duplicate-warning" role="status">
              <strong>Possible existing client match</strong>
              <span>Check these records before continuing. Reuse a matching client or continue with the details entered.</span>
              {duplicateCandidates.map((candidate) => (
                <button type="button" key={candidate.id} onClick={() => useClient(candidate)}>
                  Use {candidate.name}{candidate.mobile ? ` · ${candidate.mobile}` : ""}
                </button>
              ))}
            </aside>
          )}

          <div className="booking-calendar-summary">
            <div className="booking-calendar-heading">
              <span className="booking-calendar-icon" aria-hidden="true">▦</span>
              <div><h4>Outlook-linked slot</h4><p>Choose an appointment in the pretend Outlook calendar.</p></div>
            </div>
            <div className={selectedSlot ? "booking-selected-slot" : "booking-slot-empty"}>
              {selectedSlot ? (
                <>
                  <div>
                    <strong>{displayDate(selectedSlot.date)}</strong>
                    <span>{formatBookingTime(selectedSlot.time)} – {formatBookingTime(timeAfterMinutes(selectedSlot.time, durationMinutes))} · {durationMinutes === 60 ? "1 hour" : "90 minutes"}</span>
                    <small>Status: {markAttended ? "Attended" : confirmBooking ? "Confirmed" : "Pending"}</small>
                  </div>
                  <div className="booking-outlook-note"><strong>Linked to Outlook</strong><span>Saved bookings reserve this slot in the prototype calendar.</span></div>
                </>
              ) : (
                <>
                  <span>No appointment slot selected yet.</span>
                  <button type="button" className="primary-button" onClick={() => setCalendarOpen(true)}>Open Outlook Calendar</button>
                </>
              )}
              {selectedSlot && <button type="button" className="secondary-button" onClick={() => setCalendarOpen(true)}>Change slot</button>}
            </div>
          </div>

        </article>

        <aside className={`panel booking-quick-actions ${quickActionView === "sass" ? "booking-quick-actions--sass" : ""}`}>
          <div className="booking-quick-heading" ref={quickActionsHeadingRef}>
            <button type="button" className="booking-quick-heading-toggle" aria-expanded={quickMenuOpen} aria-controls="booking-quick-actions-menu" onClick={() => setQuickMenuOpen(open=>!open)}>
              <h3>Quick actions</h3>
            </button>
            {quickMenuOpen && <nav id="booking-quick-actions-menu" className="booking-quick-settings-menu" aria-label="Quick Actions options">
              <button type="button" onClick={() => {setQuickMenuOpen(false);navigate("/settings?section=Workflow%20%26%20Display&from=bookings");}}>Quick Action settings</button>
              <button type="button" onClick={() => {setQuickMenuOpen(false);navigate("/bookings");}}>Back to Bookings</button>
            </nav>}
          </div>
          <div className="booking-quick-view-picker">
            <label htmlFor="booking-quick-view">Action style</label>
            <select id="booking-quick-view" value={quickActionView} onChange={event=>changeQuickActionView(event.target.value as "classic" | "sass")}>
              <option value="classic">Classic View</option>
              <option value="sass">Sass View</option>
            </select>
          </div>
          <button type="button" className="secondary-button booking-autofill" onClick={() => selectQuickActions(allBookingQuickActions)}>Auto Fill Quick Actions</button>
          <label className="booking-action">
            <input type="checkbox" checked={sendConfirmation} onChange={(event) => { setSendConfirmation(event.target.checked); setQuickActionsDirty(true); }} />
            <span><strong>Send confirmation</strong><small>Send booking confirmation to client (SMS or email).</small></span>
          </label>
          <label className="booking-action">
            <input type="checkbox" checked={sendReminder} onChange={(event) => { setSendReminder(event.target.checked); setQuickActionsDirty(true); }} />
            <span><strong>Send reminder</strong><small>Send a reminder before the appointment.</small>
              {sendReminder && (
                <select aria-label="Reminder timing" value={reminderTiming} onChange={(event) => setReminderTiming(event.target.value)}>
                  <option>1 day before</option><option>2 days before</option><option>1 week before</option>
                </select>
              )}
            </span>
          </label>
          <label className="booking-action">
            <input type="checkbox" checked={sendConsent} onChange={(event) => { setSendConsent(event.target.checked); setQuickActionsDirty(true); }} />
            <span><strong>Send consent</strong><small>Send consent information to the client if needed.</small></span>
          </label>
          <label className="booking-action">
            <input type="checkbox" checked={confirmBooking} onChange={(event) => { setConfirmBooking(event.target.checked); if (event.target.checked) setMarkAttended(false); setQuickActionsDirty(true); }} />
            <span><strong>Confirm booking</strong><small>Save as confirmed and reserve the Outlook slot.</small></span>
          </label>
          <label className="booking-action">
            <input type="checkbox" checked={markAttended} onChange={(event) => { setMarkAttended(event.target.checked); if (event.target.checked) setConfirmBooking(false); setQuickActionsDirty(true); }} />
            <span><strong>Attended</strong><small>Mark this appointment as attended.</small></span>
          </label>
          {quickActionsDirty && <button type="button" className="secondary-button booking-remember" onClick={rememberQuickActions} aria-label="Remember Quick Action defaults">♧ Remember these Quick Actions</button>}
          <button type="button" className="primary-button booking-save-button" onClick={saveNewBooking}>Save booking</button>
          {feedbackAvailable && lastSavedBooking && (
            <button type="button" className="secondary-button booking-save-button" onClick={requestFeedback}>Feedback</button>
          )}
          {notice && <p className="booking-notice" role="status">{notice}</p>}
          <p className="booking-demo-note">Communication actions are recorded as prototype booking options; no external message is sent.</p>
        </aside>
      </div>

      {calendarOpen && (
        <div className="booking-calendar-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCalendarOpen(false); }}>
          <section className="booking-calendar-dialog" role="dialog" aria-modal="true" aria-labelledby="booking-calendar-title">
            <div className="panel-heading">
              <div><h3 id="booking-calendar-title">Outlook calendar {demoEnvironment()==="practice"?"— Practice Oct–Dec 2026":""}</h3><p>{demoEnvironment()==="practice"?"Fictional calendar · October–December 2026 · no Microsoft connection.":"Select an available appointment time for the coming Monday–Friday."}</p></div>
              <button type="button" aria-label="Close calendar" onClick={() => setCalendarOpen(false)}>Close</button>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12,flexWrap:"wrap"}}>
              <button type="button" className="secondary-button" disabled={demoEnvironment()==="practice" && calendarWeekStart<="2026-09-28"} onClick={()=>moveBookingWeek(-1)}>‹ Previous week</button>
              <strong>{displayDate(week[0].value)} – {displayDate(week[4].value)}</strong>
              <button type="button" className="secondary-button" disabled={demoEnvironment()==="practice" && calendarWeekStart>="2026-12-28"} onClick={()=>moveBookingWeek(1)}>Next week ›</button>
              {demoEnvironment()==="practice" && <span style={{fontSize:12}}>Locked to {practiceStart} – {practiceEnd}</span>}
            </div>
            <div className="booking-duration-control" role="group" aria-label="Appointment duration">
              <span>Appointment length</span>
              <button type="button" className={durationMinutes === 60 ? "active" : ""} aria-pressed={durationMinutes === 60} onClick={() => changeDuration(60)}>1 hour</button>
              <button type="button" className={durationMinutes === 90 ? "active" : ""} aria-pressed={durationMinutes === 90} onClick={() => changeDuration(90)}>90 minutes</button>
            </div>
            {welfareRebookWithinDays!==null && <p className="booking-demo-note">Welfare rebooking: select a date within {welfareRebookWithinDays} days from today. Adjust under Settings → Welfare.</p>}
            <div className="booking-calendar-legend"><span>Weekdays only</span><span>9:00 AM–4:00 PM</span><span>{durationMinutes === 60 ? "1-hour" : "90-minute"} booking · starts every 30 minutes</span></div>
            <div className="booking-calendar-grid">
              <div className="booking-calendar-corner">Time</div>
              {week.map((day) => (
                <div className="booking-calendar-day" key={day.value}>
                  <strong>{new Intl.DateTimeFormat("en-AU", { weekday: "short" }).format(day.date)}</strong>
                  <span>{new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short" }).format(day.date)}</span>
                </div>
              ))}
              {appointmentTimes.map((time) => (
                <div className="booking-calendar-row" key={time}>
                  <strong>{formatBookingTime(time)}</strong>
                  {week.map((day) => {
                    const slot = { date: day.value, time };
                    const booked = bookings.find(item => bookingDateKey(item.date)===slot.date && item.time===slot.time && ["Pending","Confirmed","Attended"].includes(item.status));
                    const available = selectedSlotIsAvailable(slot);
                    const selected = selectedSlot?.date === slot.date && selectedSlot.time === slot.time;
                    return (
                      <button
                        type="button"
                        key={day.value}
                        disabled={(!available && !booked) || !withinPracticeDates(day.value)}
                        aria-label={booked ? `Booked: ${booked.clientName}, ${displayDate(day.value)} at ${formatBookingTime(time)}. View details` : `${formatBookingTime(time)} on ${displayDate(day.value)}${available ? "" : ", unavailable"}`}
                        className={booked ? "booking-calendar-booked" : selected ? "selected" : ""}
                        onClick={() => booked ? setCalendarBookedDetails(booked) : chooseSlot(slot)}
                      >
                        {booked ? "Booked" : available ? selected ? "Selected" : formatBookingTime(time) : "Busy"}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
      {calendarBookedDetails&&<div className="booking-calendar-details-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setCalendarBookedDetails(null);}}>
        <section className="booking-calendar-details panel" role="dialog" aria-modal="true" aria-labelledby="booking-calendar-details-title" onKeyDown={event=>{if(event.key==="Escape")setCalendarBookedDetails(null);}}>
          <h3 id="booking-calendar-details-title">Booked appointment</h3>
          <p><strong>Client:</strong> {calendarBookedDetails.clientName}</p>
          <p><strong>Date:</strong> {displayDate(calendarBookedDetails.date)}</p>
          <p><strong>Time:</strong> {formatBookingTime(calendarBookedDetails.time)} · {calendarBookedDetails.durationMinutes??60} minutes</p>
          <p><strong>Status:</strong> {calendarBookedDetails.status}</p>
          <p><strong>Source:</strong> {calendarBookedDetails.bookingSource==="Client Self-Booking"?"Client self-booking":"Staff booking"}</p>
          <button type="button" className="secondary-button" onClick={()=>setCalendarBookedDetails(null)}>Close</button>
        </section>
      </div>}
      {feedbackContext && <FeedbackRequestModal context={feedbackContext} onClose={() => setFeedbackContext(null)} onSent={() => setNotice("Feedback request sent and recorded in Communication Record.")} />}
    </section>
  );
}
