import { applySafetyAction, requestSafetyAction } from "../../services/bookings/safetyAccessStore";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { demoEnvironment, demoToday, practiceStart, practiceEnd, withinPracticeDates } from "../../services/demo/demoEnvironment";
import { bookingDateKey } from "../../utils/bookingFormat";
import { confirmedActionLabels, readConfirmedActionDefaults, saveConfirmedActionDefaults, readConfirmedRules, type ConfirmedAction } from "../../services/bookings/confirmedActionPreferences";
import { readCdsLinks, saveCdsLink as persistCdsLink } from "../../services/bookings/cdsLinkStore";
import "./ConfirmedBookingsUpgrade.css";
import { clients } from "../../data/dummyData";
import BookingOutcomeDialog, { type BookingOutcome } from "../../components/BookingOutcomeDialog";
import BookingSectionReport from "../../components/BookingSectionReport";
import { readConfirmedControls } from "../../services/bookings/confirmedViewPreferences";
import FeedbackRequestModal, { type FeedbackRequestContext } from "../../components/FeedbackRequestModal";
import { useBookings } from "../../hooks/useBookings";
import { useCommunicationRecords } from "../../hooks/useCommunicationRecords";
import { saveBooking, updateBooking } from "../../services/bookings/bookingStore";
import { getFeedbackSettings } from "../../services/feedback/feedbackSettingsStore";
import { formatBookingDate, formatBookingTime } from "../../utils/bookingFormat";
import type { Booking } from "../../types";

type NextBookingStatus = "Pending" | "Confirmed";
type NextBookingStage = "status" | "calendar";
const nextAppointmentTimes = Array.from({length:13},(_,index)=>{
  const minutes = 9*60+index*30;
  return `${String(Math.floor(minutes/60)).padStart(2,"0")}:${String(minutes%60).padStart(2,"0")}`;
});
const localDateKey = (date:Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
const mondayOf = (date:Date) => {
  const monday = new Date(date);
  monday.setDate(date.getDate()-((date.getDay()+6)%7));
  return monday;
};
const asMinutes = (value:string) => { const [hour,minute]=value.split(":").map(Number);return hour*60+minute; };

export default function ConfirmedBookings() {
  const bookings = useBookings();
  const navigate = useNavigate();
  const location = useLocation();
  const query = new URLSearchParams(location.search);
  const targetId = query.get("bookingId") ?? "";
  const fromDashboard = query.get("from") === "dashboard";
  const dashboardStart = query.get("start") ?? "";
  const dashboardEnd = query.get("end") ?? "";
  const hasDashboardRange = fromDashboard && /^\d{4}-\d{2}-\d{2}$/.test(dashboardStart) && /^\d{4}-\d{2}-\d{2}$/.test(dashboardEnd);
  const targetBooking = bookings.find(item => item.id === targetId && (item.status === "Confirmed" || item.status === "Attended"));
  const communications = useCommunicationRecords();
  const [feedbackAvailable] = useState(() => getFeedbackSettings().availability.confirmedBookings);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [showPageReport,setShowPageReport]=useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState(() => targetBooking?.id ?? "");
  const [feedbackContext, setFeedbackContext] = useState<FeedbackRequestContext | null>(null);
  const [cdsUrls, setCdsUrls] = useState<Record<string, string>>(readCdsLinks);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const titleMenuRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!settingsMenuOpen)return;
    const dismiss=(event:PointerEvent)=>{if(!titleMenuRef.current?.contains(event.target as Node))setSettingsMenuOpen(false);};
    const escape=(event:KeyboardEvent)=>{if(event.key==="Escape")setSettingsMenuOpen(false);};
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",escape);
    return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",escape);};
  },[settingsMenuOpen]);
  const [calendarView, setCalendarView] = useState<"day" | "week">("day");
  const [filterActive, setFilterActive] = useState(true);
  const [dashboardRangeActive, setDashboardRangeActive] = useState(() => hasDashboardRange && !targetBooking);
  const [selectedDate, setSelectedDate] = useState(() => { if (targetBooking) return bookingDateKey(targetBooking.date); const d = demoToday(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; });
  const [selectedActions, setSelectedActions] = useState<ConfirmedAction[]>(() => {
    const defaults=readConfirmedActionDefaults();
    // One-time migration: legacy "Rebook" meant attended Book Next. The new
    // Rebook action must not inherit that old preference by accident.
    if(window.localStorage.getItem("ces-confirmed-action-rebook-v2")!=="true"){
      const migrated=Array.from(new Set(defaults.map(action=>action==="Rebook"?"Book Next FC Session":action))) as ConfirmedAction[];
      saveConfirmedActionDefaults(migrated);
      window.localStorage.setItem("ces-confirmed-action-rebook-v2","true");
      return migrated;
    }
    return defaults;
  });
  const [actionsDirty, setActionsDirty] = useState(false);
  const [moreActionsOpen, setMoreActionsOpen] = useState(false);
  const moreActionsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!moreActionsOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!moreActionsRef.current?.contains(event.target as Node)) setMoreActionsOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setMoreActionsOpen(false); };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [moreActionsOpen]);
  const [outcome, setOutcome] = useState<{mode:BookingOutcome;bookingId:string}|null>(null);
  const [nextBookingStage, setNextBookingStage] = useState<NextBookingStage|null>(null);
  const [rebookDraft, setRebookDraft] = useState<{bookingId:string;reason:string;comments:string}|null>(null);
  const [nextBookingStatus, setNextBookingStatus] = useState<NextBookingStatus>("Confirmed");
  const [nextWeekStart, setNextWeekStart] = useState(() => localDateKey(mondayOf(demoToday())));
  const [nextDuration, setNextDuration] = useState<60|90>(60);
  const [nextBookingError, setNextBookingError] = useState("");
  const nextWeekdays = useMemo(()=>Array.from({length:5},(_,index)=>{
    const date=new Date(nextWeekStart+"T12:00:00");date.setDate(date.getDate()+index);
    return {date,value:localDateKey(date)};
  }),[nextWeekStart]);
  const [filtersVisible, setFiltersVisible] = useState(()=>window.localStorage.getItem("ces-confirmed-show-filters")!=="false");
  const [visibleControls] = useState(readConfirmedControls);
  const [cdsDrafts, setCdsDrafts] = useState<Record<string, string>>({});
  const [editingCds, setEditingCds] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState("");
  const rows = useMemo(() => bookings.filter((booking) => {
    if (booking.status !== "Confirmed" && booking.status !== "Attended") return false;
    if (dashboardRangeActive) { const key=bookingDateKey(booking.date); return key>=dashboardStart && key<=dashboardEnd; }
    if (!filterActive) return true;
    const key = bookingDateKey(booking.date);
    if (calendarView === "day") return key === selectedDate;
    const start = new Date(`${selectedDate}T12:00:00`);
    start.setDate(start.getDate() - (start.getDay() + 6) % 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    const stamp = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    return key >= stamp(start) && key <= stamp(end);
  }).sort((a,b) => `${bookingDateKey(a.date)} ${a.time}`.localeCompare(`${bookingDateKey(b.date)} ${b.time}`)), [bookings, calendarView, selectedDate, filterActive, dashboardRangeActive, dashboardStart, dashboardEnd]);
  const selectedBooking = rows.find((booking) => booking.id === selectedBookingId) ?? rows[0];
  function selectDay(offset: number, view: "day" | "week" = "day") { setDashboardRangeActive(false); const d = demoToday(); d.setDate(d.getDate()+offset); setSelectedDate(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`); setCalendarView(view); setFilterActive(true); }
  function moveCalendar(direction: number) {
    setDashboardRangeActive(false);
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + direction * (calendarView === "week" ? 7 : 1));
    const next = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    if(demoEnvironment()==="practice" && (next<practiceStart || next>practiceEnd))return;
    setSelectedDate(next);
    setFilterActive(true);
  }
  const selectedDisplay = new Intl.DateTimeFormat("en-AU", {weekday:"short",day:"numeric",month:"short",year:"numeric"}).format(new Date(`${selectedDate}T12:00:00`));
  function toggleAction(action: ConfirmedAction) { setSelectedActions(current => current.includes(action) ? current.filter(item => item !== action) : [...current, action]); setActionsDirty(true); }
  function rememberActions() { saveConfirmedActionDefaults(selectedActions); setActionsDirty(false); setNotice("Confirmed Quick Actions saved for future appointments."); }
  function completeOutcome(reason:string, comments:string) {
    const booking=bookings.find(item=>item.id===outcome?.bookingId);
    if (!booking || !outcome) return;
    const trail=[...(booking.welfareHistory??[]),{at:new Date().toISOString(),action:outcome.mode,details:[reason,comments].filter(Boolean).join(" — ")}];
    try {
      if (outcome.mode === "Rebook") {
        // Rebooking only becomes a No Show once the replacement is saved.
        setRebookDraft({bookingId:booking.id,reason,comments});
        setOutcome(null);
        const nextStatus=readConfirmedRules().nextSessionStatus;
        setNextBookingStatus(nextStatus);
        setNextBookingError("");
        const start=new Date(bookingDateKey(booking.date)+"T12:00:00");
        const today=demoToday();
        setNextWeekStart(localDateKey(mondayOf(start>today?start:today)));
        setNextBookingStage("status");
      } else {
        updateBooking(booking.id,{status:"No Show",noShowReason:reason,noShowComments:comments,welfareHistory:trail});
        setOutcome(null);
        setNotice(`No Show recorded for ${booking.clientName}.`);
      }
    } catch(error) {setNotice(error instanceof Error?error.message:"Unable to save booking outcome.");}
  }
  function navigateToBooking(nextSession: boolean) {
    if (!selectedBooking) return;
    if (!nextSession && selectedBooking.status === "Attended") { setNotice("This session is already attended. Use Book Next to preserve its history."); return; }
    const client = clients.find(item => item.id === selectedBooking.clientId);
    navigate("/bookings", { state: { rebookClient: { id:selectedBooking.clientId, name:selectedBooking.clientName, mobile:selectedBooking.clientMobile ?? client?.mobile ?? "", email:selectedBooking.clientEmail ?? client?.email, dob:selectedBooking.clientDob ?? client?.dob, address:selectedBooking.clientAddress ?? client?.address }, ...(nextSession ? { nextFcSession:true, nextSessionNumber:Math.max(1,...bookings.filter(item=>item.clientId===selectedBooking.clientId).map(item=>item.sessionNumber??1))+1 } : { rebookFromBookingId:selectedBooking.id }) } });
  }
  function updateSelected(changes: Partial<import("../../types").Booking>) {
    if (!selectedBooking) return;
    try { updateBooking(selectedBooking.id, changes); setNotice(`${selectedBooking.clientName}: record updated.`); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Could not update appointment."); }
  }
  function applySelectedActions() {
    if (!selectedBooking || !selectedActions.length) return;
    const terminal = selectedActions.filter(item=>["No Show","Rebook","Book Next FC Session","Cancel Appointment"].includes(item));
    if (terminal.length > 1 || (terminal.length && selectedActions.length > 1)) { setNotice("No Show, Book Next and Cancel must each be applied separately from other actions."); return; }
    if (selectedActions.includes("Cancel Appointment")) { cancelSelectedAppointment(); return; }
    if (selectedActions.includes("Rebook")) {
      if (selectedBooking.status === "Attended") { setNotice("This session was attended. Use Book Next instead."); return; }
      setOutcome({mode:"Rebook",bookingId:selectedBooking.id});
      return;
    }
    if (selectedActions.includes("Book Next FC Session")) {
      // Only record attendance after the next booking has been saved successfully.
      const defaultStatus = readConfirmedRules().nextSessionStatus;
      setNextBookingStatus(defaultStatus);
      setNextBookingError("");
      const current = new Date(bookingDateKey(selectedBooking.date)+"T12:00:00");
      const today = demoToday();
      const start = current > today ? current : today;
      setNextWeekStart(localDateKey(mondayOf(start)));
      setNextBookingStage("status");
      return;
    }
    const changes: Partial<import("../../types").Booking> = {};
    if (selectedActions.includes("Mark Attended")) changes.status = "Attended";
    if (selectedActions.includes("No Show")) { setOutcome({mode:"No Show",bookingId:selectedBooking.id}); return; }
    if (selectedActions.includes("Welfare Check")) {
      changes.welfareFollowUp = true;
      changes.welfareHistory=[...(selectedBooking.welfareHistory??[]),{at:new Date().toISOString(),action:"Welfare started"}];
    }
    const safetyChoice=selectedActions.includes("Safety") ? requestSafetyAction(selectedBooking.clientName) : null;
    if(selectedActions.includes("Safety") && !safetyChoice)return;
    // Apply other actions first so the client-level safety decision's audit event
    // cannot be overwritten by a stale appointment history snapshot.
    if (Object.keys(changes).length) updateSelected(changes);
    if(safetyChoice){
      try {
        applySafetyAction(selectedBooking,safetyChoice);
        setNotice(safetyChoice==="restrict"?"Safety flagged; further online bookings restricted.":safetyChoice==="flag"?"Safety flagged for staff; self-booking remains allowed.":"Safety cleared; safety-based booking restriction lifted.");
      } catch(error){setNotice(error instanceof Error?error.message:"Unable to update safety.");return;}
    }
    if (selectedActions.includes("Send Feedback Request") || (selectedActions.includes("Mark Attended") && readConfirmedRules().feedbackAfterAttendance === "Prepare feedback request")) { if (!feedbackAvailable) setNotice("Feedback requests are disabled in Communication Settings."); else if (feedbackStatus(selectedBooking.id) !== "Not Sent") setNotice("Feedback was already requested for this appointment."); else requestFeedback(); }
  }

  function moveNextWeek(delta:number) {
    const date=new Date(nextWeekStart+"T12:00:00");
    date.setDate(date.getDate()+delta*7);
    setNextWeekStart(localDateKey(date));
    setNextBookingError("");
  }
  function nextSlotAvailable(date:string,time:string) {
    const start=asMinutes(time);
    if(!withinPracticeDates(date) || start+nextDuration>16*60) return false;
    return !bookings.some(item=>{
      if(bookingDateKey(item.date)!==date || !["Pending","Confirmed","Attended"].includes(item.status)) return false;
      const other=asMinutes(item.time);
      return start<other+(item.durationMinutes??60) && other<start+nextDuration;
    });
  }
  function saveNextBooking(date:string,time:string) {
    if(!selectedBooking)return;
    if(!nextSlotAvailable(date,time)) {setNextBookingError("This appointment time is unavailable. Choose another slot.");return;}
    const original=selectedBooking;
    const client=clients.find(item=>item.id===original.clientId);
    const isMissedRebook=rebookDraft?.bookingId===original.id;
    const nextNumber=isMissedRebook ? original.sessionNumber : Math.max(1,...bookings.filter(item=>item.clientId===original.clientId).map(item=>item.sessionNumber??1))+1;
    const booking:Booking={
      id:`B-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
      clientId:original.clientId, clientName:original.clientName,
      clientMobile:original.clientMobile??client?.mobile??"",
      clientEmail:original.clientEmail??client?.email,
      clientDob:original.clientDob??client?.dob,
      clientAddress:original.clientAddress??client?.address,
      staff:original.staff,site:original.site,date,time,
      durationMinutes:nextDuration,status:nextBookingStatus,
      sessionNumber:nextNumber,createdAt:new Date().toISOString()
    };
    try {
      saveBooking(booking);
      if(isMissedRebook && rebookDraft) {
        updateBooking(original.id,{
          status:"No Show",
          noShowReason:rebookDraft.reason,
          noShowComments:rebookDraft.comments,
          rebookReason:rebookDraft.reason,
          rebookComments:rebookDraft.comments,
          welfareHistory:[...(original.welfareHistory??[]),
            {at:new Date().toISOString(),action:"No Show recorded",details:[rebookDraft.reason,rebookDraft.comments].filter(Boolean).join(" — ")},
            {at:new Date().toISOString(),action:"Rebook completed",details:`Replacement appointment: ${booking.id} (${date}, ${time})`}
          ]
        });
      } else if(original.status!=="Attended") {
        updateBooking(original.id,{
          status:"Attended",
          welfareHistory:[...(original.welfareHistory??[]),{at:new Date().toISOString(),action:"Attended",details:"Session completed; next FC session booked"}]
        });
      }
      setNextBookingStage(null);
      setRebookDraft(null);
      setSelectedActions([]);
      setNotice(isMissedRebook
        ? `${original.clientName}: original appointment recorded as No Show; replacement booked as ${nextBookingStatus} for ${formatBookingDate(date)} at ${formatBookingTime(time)}.`
        : `${original.clientName}: Session ${nextNumber} booked as ${nextBookingStatus} for ${formatBookingDate(date)} at ${formatBookingTime(time)}.`);
      setSelectedDate(date);
      setCalendarView("day");
      setDashboardRangeActive(false);
      setFilterActive(true);
      if(nextBookingStatus==="Pending") {
        navigate("/pending?bookingId="+encodeURIComponent(booking.id));
      } else {
        setSelectedBookingId(booking.id);
      }
    } catch(error) {
      setNextBookingError(error instanceof Error?error.message:"Unable to save the next appointment.");
    }
  }

  function feedbackStatus(bookingId: string) {
    const request = communications.filter((record) => record.appointmentId === bookingId && record.category === "Feedback")
      .sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp))[0];
    if (!request) return "Not Sent";
    if (request.feedbackResponseReceived && request.starRating) {
      return `Response Received · ${"★".repeat(request.starRating)}${request.starRating} / 5`;
    }
    return `Sent · ${new Intl.DateTimeFormat("en-AU", { day: "2-digit", month: "short" }).format(new Date(request.timestamp))}`;
  }

  function requestFeedback() {
    if (!selectedBooking) return;
    const client = clients.find((item) => item.id === selectedBooking.clientId);
    setFeedbackContext({
      clientId: selectedBooking.clientId,
      clientName: selectedBooking.clientName,
      mobile: selectedBooking.clientMobile ?? client?.mobile ?? "",
      staffName: selectedBooking.staff,
      site: selectedBooking.site,
      appointmentId: selectedBooking.id,
      sessionNumber: selectedBooking.sessionNumber,
      appointmentLabel: `${formatBookingDate(selectedBooking.date)} · ${formatBookingTime(selectedBooking.time)}`,
      source: "Confirmed Booking",
      unattended: selectedBooking.status !== "Attended" && !selectedActions.includes("Mark Attended")
    });
  }

  function cancelSelectedAppointment() {
    if (!selectedBooking || selectedBooking.status !== "Confirmed") return;
    if (!window.confirm(`Cancel the confirmed appointment for ${selectedBooking.clientName}? This will release any associated self-booking slot.`)) return;
    try {
      updateBooking(selectedBooking.id, { status: "Cancelled", cancellationSource: "staff" });
      setSelectedBookingId("");
      setNotice(`Appointment cancelled for ${selectedBooking.clientName}. The slot can be booked again if it is still published and within the booking window.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The appointment could not be cancelled.");
    }
  }

  function markAttended() {
    if (!selectedBooking) return;
    try {
      updateBooking(selectedBooking.id, { status: "Attended" });
      setNotice(`${selectedBooking.clientName} marked Attended.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The appointment could not be updated.");
    }
  }

  function saveCdsLink(clientId: string) {
    const draft = (cdsDrafts[clientId] ?? "").trim();
    if (!draft) {
      setEditingCds((current) => ({ ...current, [clientId]: !cdsUrls[clientId] }));
      setCdsDrafts((current) => ({ ...current, [clientId]: cdsUrls[clientId] ?? "" }));
      return;
    }

    try {
      const url = new URL(draft);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("Use a valid http or https link.");
      }
      const savedUrl = persistCdsLink(clientId,url.toString());
      setCdsUrls((current) => ({ ...current, [clientId]: savedUrl }));
      setCdsDrafts((current) => ({ ...current, [clientId]: url.toString() }));
      setEditingCds((current) => ({ ...current, [clientId]: false }));
      setNotice("CDS link saved.");
    } catch (error) {
      setNotice(error instanceof Error ? `CDS link could not be saved: ${error.message}` : "CDS link could not be saved.");
    }
  }

  return (
    <section>
      <div className="page-header sms-page-header ces-heading-theme ces-heading--confirmed" ref={titleMenuRef} onClick={event=>{
        const target=event.target as HTMLElement;
        if(target.closest(".sms-title-menu,.sms-title-toggle"))return;
        if(target.closest("button,a,input,select,textarea")){setSettingsMenuOpen(false);return;}
        setSettingsMenuOpen(open=>!open);
      }}>
        <div className="sms-title-wrap">
          <h2><button type="button" className="sms-title-toggle" aria-expanded={settingsMenuOpen} aria-controls="confirmed-page-options" onClick={() => setSettingsMenuOpen(open=>!open)}>
            Confirmed Bookings <span className={settingsMenuOpen ? "sms-title-chevron open" : "sms-title-chevron"} aria-hidden="true" />
          </button></h2>
          {settingsMenuOpen && <nav id="confirmed-page-options" className="sms-title-menu" aria-label="Confirmed Bookings options">
            <button type="button" onClick={() => navigate("/settings?section=Workflow%20%26%20Display&tab=Confirmed%20Bookings&from=confirmed")}>Confirmed Booking Settings</button>
            <button type="button" onClick={() => navigate("/settings?section=Welfare%20Settings&from=confirmed")}>Welfare &amp; No Show Settings</button>
            <button type="button" onClick={()=>{setSettingsMenuOpen(false);setShowPageReport(true);}}>Confirmed Booking Reports</button>
          </nav>}
          <p>Manage confirmed appointments and the next step in the client journey.</p>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          {fromDashboard && <button type="button" className="secondary-button" onClick={() => navigate("/")}>Back to Dashboard</button>}
          <button type="button" className="secondary-button" aria-expanded={aboutOpen} onClick={() => setAboutOpen(open=>!open)}>About</button>
        </div>
      </div>
      {aboutOpen && (
        <aside className="sms-about-panel confirmed-about-panel" aria-label="About Confirmed Bookings">
          <div className="panel-heading">
            <h3>About Confirmed Bookings</h3>
            <button type="button" className="sms-close-button" aria-label="Close About" onClick={() => setAboutOpen(false)}>Close</button>
          </div>
          <p>Confirmed Bookings provides a daily or weekly view of appointments that are ready to proceed. From the client panel, staff can record attendance, no-show, rebook, start welfare or safety actions, or book the next Financial Counselling session without reopening the full New Booking screen.</p>
        </aside>
      )}
      {notice && <p className="confirmed-bookings-notice" role="status">{notice}</p>}
      <div className="confirmed-filter-tools"><button type="button" className="secondary-button" onClick={()=>setFiltersVisible(current=>{window.localStorage.setItem("ces-confirmed-show-filters",String(!current));return !current;})}>{filtersVisible?"Hide date filters":"Show date filters"}</button></div>
      {filtersVisible && <div className="confirmed-filter-bar booking-unified-toolbar">
         <div className="booking-unified-main">
           <div role="group" aria-label="Confirmed calendar view" className="confirmed-view-switch">
             {visibleControls.includes("Day View") && <button type="button" className={!dashboardRangeActive && filterActive && calendarView==="day" ? "active" : ""} aria-pressed={filterActive && calendarView==="day"} onClick={()=>{setDashboardRangeActive(false);setCalendarView("day");setFilterActive(true);}}>Day</button>}
             {visibleControls.includes("Week View") && <button type="button" className={!dashboardRangeActive && filterActive && calendarView==="week" ? "active" : ""} aria-pressed={filterActive && calendarView==="week"} onClick={()=>{setDashboardRangeActive(false);setCalendarView("week");setFilterActive(true);}}>Week</button>}
           </div>
           <div className="booking-unified-paging" role="group" aria-label="Browse confirmed appointment dates">
             <button type="button" aria-label={calendarView === "day" ? "Previous day" : "Previous week"} onClick={() => moveCalendar(-1)}>‹</button>
             <strong aria-live="polite">{filterActive ? (calendarView === "day" ? selectedDisplay : `Week of ${selectedDisplay}`) : "All confirmed bookings"}</strong>
             <button type="button" aria-label={calendarView === "day" ? "Next day" : "Next week"} onClick={() => moveCalendar(1)}>›</button>
           </div>
         </div>
         <div className="booking-unified-actions">
           {visibleControls.includes("Today") && <button type="button" className={filterActive && calendarView==="day" && selectedDate === (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; })() ? "active" : ""} onClick={()=>selectDay(0)}>Today</button>}
           {visibleControls.includes("Date picker") && <input type="date" aria-label="Choose confirmed appointment date" min={demoEnvironment()==="practice"?practiceStart:undefined} max={demoEnvironment()==="practice"?practiceEnd:undefined} value={selectedDate} onChange={event=>{setDashboardRangeActive(false);setSelectedDate(event.target.value);setFilterActive(true);}} />}
           {visibleControls.includes("All") && <button type="button" className={!dashboardRangeActive && !filterActive?"active":""} aria-pressed={!dashboardRangeActive && !filterActive} onClick={()=>{setDashboardRangeActive(false);setFilterActive(false);}}>View All</button>}
         </div>
       </div>}
       {dashboardRangeActive && <p className="booking-demo-note" role="status">Dashboard period · {dashboardStart==="0000-01-01"?"All dates":dashboardStart+" to "+dashboardEnd} · {rows.length} confirmed/attended appointments</p>}
       {showPageReport&&<BookingSectionReport section="Confirmed" bookings={rows} onClose={()=>setShowPageReport(false)} onFullReport={()=>navigate("/reporting?"+new URLSearchParams({report:"appointments",view:"Confirmed",from:"confirmed",start:dashboardRangeActive?dashboardStart:rows.length?bookingDateKey(rows[0].date):selectedDate,end:dashboardRangeActive?dashboardEnd:rows.length?bookingDateKey(rows[rows.length-1].date):selectedDate}).toString())}/>}
       <div className="content-grid wide-left">
        <article className="panel">
          <div className="table-wrap">
            <table className="confirmed-bookings-table">
              <thead>
                <tr><th>Client</th><th>Session</th><th>Feedback</th><th>CDS Link</th></tr>
              </thead>
              <tbody>
                {rows.map((booking) => {
                  const cdsUrl = cdsUrls[booking.clientId];
                  const isEditingCds = editingCds[booking.clientId] ?? !cdsUrl;
                  const client = clients.find((item) => item.id === booking.clientId);
                  return (
                    <tr key={booking.id}>
                      <td>
                        <div className="confirmed-client-select">
                        <span style={{display:"inline-flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
                        {cdsUrl ? <a className="confirmed-client-name" href={cdsUrl} target="_blank" rel="noopener noreferrer">{booking.clientName}</a> : <strong className="confirmed-client-name">{booking.clientName}</strong>}
                        <button type="button" className="secondary-button" style={{fontSize:11,padding:"4px 9px",minHeight:26}} disabled={!(booking.clientMobile??client?.mobile)} title="Open this client in SMS" aria-label={`SMS ${booking.clientName}`} onClick={()=>navigate("/sms-email?"+new URLSearchParams({clientId:booking.clientId,name:booking.clientName,mobile:booking.clientMobile??client?.mobile??""}).toString())}>SMS</button>
                        </span>
                        <button type="button" className="confirmed-client-details-link" onClick={() => setSelectedBookingId(booking.id)}>View details</button>
                        <span className="confirmed-client-detail">{booking.clientMobile ?? client?.mobile ?? "Mobile not recorded"}</span>
                        <span className="confirmed-client-detail">{formatBookingDate(booking.date)}</span>
                        {booking.bookingSource === "Client Self-Booking" && <span className="confirmed-self-booked">Self-Booked</span>}
                        <span className="confirmed-client-detail">{formatBookingTime(booking.time)}</span>
                        </div>
                      </td>
                      <td>{booking.sessionNumber ? `Session ${booking.sessionNumber}` : "—"}</td>
                      <td><span className={`confirmed-feedback-status ${feedbackStatus(booking.id).startsWith("Not Sent") ? "" : "is-sent"}`}>{feedbackStatus(booking.id)}</span></td>
                      <td>
                        {isEditingCds ? (
                          <input
                            className="confirmed-cds-input"
                            type="url"
                            aria-label={`CDS link for ${booking.clientName}`}
                            placeholder="Paste CDS link"
                            value={cdsDrafts[booking.clientId] ?? cdsUrl ?? ""}
                            onChange={(event) => setCdsDrafts((current) => ({ ...current, [booking.clientId]: event.target.value }))}
                            onBlur={() => saveCdsLink(booking.clientId)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                event.currentTarget.blur();
                              } else if (event.key === "Escape") {
                                setCdsDrafts((current) => ({ ...current, [booking.clientId]: cdsUrl ?? "" }));
                                setEditingCds((current) => ({ ...current, [booking.clientId]: !cdsUrl }));
                              }
                            }}
                          />
                        ) : (
                          <a
                            className="confirmed-cds-link"
                            href={cdsUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Double-click to edit the CDS link"
                            onDoubleClick={(event) => {
                              event.preventDefault();
                              setCdsDrafts((current) => ({ ...current, [booking.clientId]: cdsUrl }));
                              setEditingCds((current) => ({ ...current, [booking.clientId]: true }));
                            }}
                          >
                            {booking.clientName}
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && <tr><td colSpan={4}>No confirmed or attended bookings.</td></tr>}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel client-panel">
          <p className="eyebrow">CLIENT PANEL</p>
          {selectedBooking ? (
            <>
          <div style={{display:"flex",alignItems:"center",gap:9,flexWrap:"wrap"}}><h3 style={{margin:0}}>{cdsUrls[selectedBooking.clientId] ? <a href={cdsUrls[selectedBooking.clientId]} target="_blank" rel="noopener noreferrer">{selectedBooking.clientName}</a> : selectedBooking.clientName}</h3><button type="button" className="secondary-button" style={{fontSize:11,padding:"4px 9px",minHeight:26}} disabled={!(selectedBooking.clientMobile??clients.find(c=>c.id===selectedBooking.clientId)?.mobile??"")} aria-label={`SMS ${selectedBooking.clientName}`} onClick={()=>navigate("/sms-email?"+new URLSearchParams({clientId:selectedBooking.clientId,name:selectedBooking.clientName,mobile:selectedBooking.clientMobile??clients.find(c=>c.id===selectedBooking.clientId)?.mobile??""}).toString())}>SMS</button></div>
          <p>Financial Counselling · {selectedBooking.sessionNumber ? `Session ${selectedBooking.sessionNumber}` : "Session not recorded"}</p>
          <p className="confirmed-panel-feedback">Feedback · {feedbackStatus(selectedBooking.id)}</p>
          <div className="confirmed-quick-actions">
            <button type="button" className="secondary-button booking-autofill" onClick={()=>{setSelectedActions(["Mark Attended","Send Feedback Request"]);setActionsDirty(true);}}>Auto Fill Quick Actions</button>
            <div className="confirmed-primary-action-row">
              {(["Mark Attended", "Book Next FC Session", "No Show", "Send Feedback Request"] as ConfirmedAction[]).map(action => (
                <label key={action} className="booking-action confirmed-action">
                  <input type="checkbox" checked={selectedActions.includes(action)} onChange={() => toggleAction(action)} />
                  <span><strong>{action === "Mark Attended" ? "Attended" : action === "Book Next FC Session" ? "Book Next" : action === "Send Feedback Request" ? "Feedback" : action}</strong></span>
                </label>
              ))}
              <div className="confirmed-more-actions" ref={moreActionsRef}>
                <button type="button" className="secondary-button confirmed-more-trigger" aria-expanded={moreActionsOpen} onClick={() => setMoreActionsOpen(open => !open)}>
                  More Options {selectedActions.some(action => ["Rebook", "Welfare Check", "Safety", "Cancel Appointment"].includes(action)) ? "• " : ""}{moreActionsOpen ? "▴" : "▾"}
                </button>
                {moreActionsOpen && (
                  <div className="confirmed-more-menu" role="group" aria-label="Additional confirmed booking actions">
                    {(["Rebook", "Welfare Check", "Safety", "Cancel Appointment"] as ConfirmedAction[]).map(action => (
                      <label key={action} className="booking-action confirmed-action">
                        <input type="checkbox" checked={selectedActions.includes(action)} onChange={() => toggleAction(action)} />
                        <span><strong>{action === "Rebook" ? "Rebook (No Show)" : action === "Welfare Check" ? "Welfare" : action === "Safety" ? "Safety Concern" : "Cancel"}</strong></span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {actionsDirty && <button type="button" className="secondary-button booking-remember" onClick={rememberActions}>♧ Remember these Quick Actions</button>}
            <button type="button" className="primary-button" onClick={applySelectedActions} disabled={!selectedActions.length}>Apply Selected Actions</button>
            <p className="booking-demo-note">Actions update the demo booking record; Feedback works as before. Book Next records an attended session and its next appointment. More Options → Rebook creates a replacement and records the missed session as No Show after saving.</p>
          </div>
            </>
          ) : <p>Select an appointment to view client actions.</p>}
        </article>
      </div>
      {nextBookingStage && selectedBooking && (
        <div className="confirmed-next-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setNextBookingStage(null);setRebookDraft(null);}}>
          <section className="confirmed-next-dialog panel" role="dialog" aria-modal="true" aria-labelledby="confirmed-next-heading" onKeyDown={event=>{if(event.key==="Escape")setNextBookingStage(null);}}>
            <div className="confirmed-next-heading">
              <div><h3 id="confirmed-next-heading">{rebookDraft ? "Rebook missed appointment" : "Book Next"} · {selectedBooking.clientName}</h3><p>{rebookDraft ? "Missed appointment will be recorded as No Show when replacement is saved" : `Session ${Math.max(1,...bookings.filter(item=>item.clientId===selectedBooking.clientId).map(item=>item.sessionNumber??1))+1}`}</p></div>
              <button type="button" className="secondary-button" onClick={()=>{setNextBookingStage(null);setRebookDraft(null);}}>Close</button>
            </div>
            {nextBookingStage==="status" ? (
              <>
                <p>Where should the next appointment appear?</p>
                <div className="confirmed-next-status-options" role="group" aria-label="Next booking status">
                  {(["Pending","Confirmed"] as NextBookingStatus[]).map(status=>(
                    <button key={status} type="button" className={nextBookingStatus===status?"selected":""} aria-pressed={nextBookingStatus===status} onClick={()=>setNextBookingStatus(status)}>{status}</button>
                  ))}
                </div>
                <button type="button" className="primary-button" onClick={()=>setNextBookingStage("calendar")}>Continue to Calendar</button>
              </>
            ) : (
              <>
                <div className="confirmed-next-calendar-controls">
                  <button type="button" className="secondary-button" onClick={()=>setNextBookingStage("status")}>‹ Status: {nextBookingStatus}</button>
                  <button type="button" className="secondary-button" disabled={demoEnvironment()==="practice" && nextWeekStart<="2026-09-28"} onClick={()=>moveNextWeek(-1)}>‹</button>
                  <strong>{formatBookingDate(nextWeekdays[0].value)} – {formatBookingDate(nextWeekdays[4].value)}</strong>
                  <button type="button" className="secondary-button" disabled={demoEnvironment()==="practice" && nextWeekStart>="2026-12-28"} onClick={()=>moveNextWeek(1)}>›</button>
                  <div className="confirmed-next-duration" role="group" aria-label="Appointment length">
                    {([60,90] as const).map(duration=><button key={duration} type="button" className={nextDuration===duration?"selected":""} aria-pressed={nextDuration===duration} onClick={()=>setNextDuration(duration)}>{duration===60?"1 hour":"90 min"}</button>)}
                  </div>
                </div>
                <p className="booking-demo-note">Select a free time to save as {nextBookingStatus}. The original session stays recorded as attended.</p>
                <div className="confirmed-next-calendar-scroll"><div className="confirmed-next-calendar-grid">
                  <span className="confirmed-next-day-heading">Time</span>
                  {nextWeekdays.map(day=><strong key={day.value} className="confirmed-next-day-heading">{new Intl.DateTimeFormat("en-AU",{weekday:"short",day:"numeric",month:"short"}).format(day.date)}</strong>)}
                  {nextAppointmentTimes.map(time=>(
                    <div className="confirmed-next-time-row" key={time}>
                      <strong>{formatBookingTime(time)}</strong>
                      {nextWeekdays.map(day=>{
                        const available=nextSlotAvailable(day.value,time);
                        return <button key={day.value} type="button" disabled={!available} onClick={()=>saveNextBooking(day.value,time)} aria-label={`${formatBookingDate(day.value)} at ${formatBookingTime(time)} ${available?"available":"unavailable"}`}>{available?formatBookingTime(time):"Busy"}</button>;
                      })}
                    </div>
                  ))}
                </div></div>
              </>
            )}
            {nextBookingError && <p role="alert" className="booking-notice">{nextBookingError}</p>}
          </section>
        </div>
      )}
      {outcome && <BookingOutcomeDialog mode={outcome.mode} clientName={bookings.find(item=>item.id===outcome.bookingId)?.clientName??"Client"} onClose={()=>setOutcome(null)} onSave={completeOutcome}/>} 
      {feedbackContext && <FeedbackRequestModal context={feedbackContext} onClose={() => setFeedbackContext(null)} onSent={() => setNotice("Feedback request sent and recorded in Communication Record.")} />}
    </section>
  );
}
