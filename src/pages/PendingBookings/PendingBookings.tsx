import { useEffect, useMemo, useRef, useState } from "react";
import { readPendingLayout, type PendingColumn } from "../../services/bookings/pendingLayoutPreferences";
import { useLocation, useNavigate } from "react-router-dom";
import { clients } from "../../data/dummyData";
import { demoEnvironment, demoToday, practiceStart, practiceEnd } from "../../services/demo/demoEnvironment";
import BookingOutcomeDialog, { type BookingOutcome } from "../../components/BookingOutcomeDialog";
import BookingSectionReport from "../../components/BookingSectionReport";
import { readCdsLinks, saveCdsLink as persistCdsLink } from "../../services/bookings/cdsLinkStore";
import { useBookings } from "../../hooks/useBookings";
import { updateBooking } from "../../services/bookings/bookingStore";
import { applySafetyAction, requestSafetyAction } from "../../services/bookings/safetyAccessStore";
import { smsService } from "../../services/sms/smsService";
import { recordCommunication } from "../../services/sms/communicationStore";
import type { Booking, BookingStatus, Client } from "../../types";
import { bookingDateKey, formatBookingTime } from "../../utils/bookingFormat";
import "./PendingBookings.css";

type CalendarView = "day" | "week";

function dateInputValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function selectedRange(selectedDate: string, view: CalendarView) {
  const date = new Date(`${selectedDate}T12:00:00`);
  const start = new Date(date);
  const end = new Date(date);
  if (view === "week") {
    start.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    end.setTime(start.getTime());
    end.setDate(start.getDate() + 6);
  }
  return { start: dateInputValue(start), end: dateInputValue(end) };
}

function displayDate(value: string) {
  return new Intl.DateTimeFormat("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date(`${bookingDateKey(value)}T12:00:00`));
}

function displayTimestamp(value?: string) {
  if (!value) return "Time not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time not recorded";
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function endTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return time;
  const end = (hours * 60 + minutes + 60) % (24 * 60);
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

function pendingActionLinkState(booking: Booking, client?: Client) {
  return {
    rebookClient: {
      id: booking.clientId,
      name: booking.clientName,
      mobile: booking.clientMobile ?? client?.mobile ?? "",
      email: booking.clientEmail ?? client?.email,
      dob: booking.clientDob ?? client?.dob,
      address: booking.clientAddress ?? client?.address
    },
    rebookFromBookingId: booking.id
  };
}

export default function PendingBookings() {
  const bookings = useBookings();
  const navigate = useNavigate();
  const location = useLocation();
  const query = new URLSearchParams(location.search);
  const targetId = query.get("bookingId") ?? "";
  const fromDashboard = query.get("from") === "dashboard";
  const dashboardStart = query.get("start") ?? "";
  const dashboardEnd = query.get("end") ?? "";
  const hasDashboardRange = fromDashboard && /^\d{4}-\d{2}-\d{2}$/.test(dashboardStart) && /^\d{4}-\d{2}-\d{2}$/.test(dashboardEnd);
  const targetBooking = bookings.find(item=>item.id===targetId && item.status==="Pending");
  const pendingBookings = useMemo(
    () => bookings.filter((booking) => booking.status === "Pending" || booking.status === "Cancelled"),
    [bookings]
  );
  const [view, setView] = useState<CalendarView>("day");
  const [selectedDate, setSelectedDate] = useState(() => targetBooking ? bookingDateKey(targetBooking.date) : dateInputValue(demoToday()));
  const [dateFilterActive, setDateFilterActive] = useState(true);
  const [dashboardRangeActive,setDashboardRangeActive] = useState(() => hasDashboardRange && !targetBooking);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [showPageReport,setShowPageReport]=useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!settingsMenuOpen) return;
    const dismiss = (event:PointerEvent) => {if(!menuRef.current?.contains(event.target as Node))setSettingsMenuOpen(false);};
    const escape = (event:KeyboardEvent) => {if(event.key==="Escape")setSettingsMenuOpen(false);};
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",escape);
    return () => {document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",escape);};
  },[settingsMenuOpen]);
  const [notice, setNotice] = useState("");
  const [pendingLayout] = useState(readPendingLayout);
  const [moreActions,setMoreActions] = useState<string|null>(null);
  const [sendingReminderId, setSendingReminderId] = useState("");
  const [reminderDraft, setReminderDraft] = useState<{bookingId:string;recipient:string;body:string}|null>(null);
  const [selectedBookingId, setSelectedBookingId] = useState(() => targetBooking?.id ?? "");
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [cdsUrls, setCdsUrls] = useState<Record<string, string>>(readCdsLinks);
  const [cdsDraft, setCdsDraft] = useState("");
  const [editingCds, setEditingCds] = useState(false);
  const [outcome, setOutcome] = useState<{booking:Booking;mode:BookingOutcome}|null>(null);

  const range = selectedRange(selectedDate, view);
  const visibleBookings = useMemo(
    () => pendingBookings
      .filter((booking) => {
        if (dashboardRangeActive) { const key=bookingDateKey(booking.date); return key>=dashboardStart && key<=dashboardEnd; }
        if (!dateFilterActive) return true;
        const date = bookingDateKey(booking.date);
        return date >= range.start && date <= range.end;
      })
      .sort((left, right) => `${bookingDateKey(left.date)} ${left.time}`.localeCompare(`${bookingDateKey(right.date)} ${right.time}`)),
    [dateFilterActive, pendingBookings, range.end, range.start, dashboardRangeActive, dashboardStart, dashboardEnd]
  );
  const selectedBooking = bookings.find((booking) => booking.id === selectedBookingId);
  const selectedClient = selectedBooking
    ? clients.find((client) => client.id === selectedBooking.clientId)
    : undefined;
  const selectedCdsUrl = selectedBooking ? cdsUrls[selectedBooking.clientId] : undefined;

  function setRelativeDate(days: number, nextView: CalendarView = "day") {
    setDashboardRangeActive(false);
    const date = demoToday();
    date.setDate(date.getDate() + days);
    setSelectedDate(dateInputValue(date));
    setView(nextView);
    setDateFilterActive(true);
  }

  function moveCalendar(direction: number) {
    setDashboardRangeActive(false);
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + direction * (view === "week" ? 7 : 1));
    const next = dateInputValue(date);
    if(demoEnvironment()==="practice" && (next<practiceStart || next>practiceEnd))return;
    setSelectedDate(next);
    setDateFilterActive(true);
  }

  function pendingQuickAction(action:string,booking:Booking){
    if(action==="Rebook"){setOutcome({booking,mode:"Rebook"});return;}
    if(action==="Welfare"){toggleWelfareFollowUp(booking);return;}
    if(action==="Safety"){updateSafetyConcern(booking,!booking.safetyConcern);return;}
    if(action==="Cancel"){cancelStaffAppointment(booking);return;}
    if(action==="Confirm"){updateStatus(booking.id,"Confirmed");return;}
    if(action==="Attended"){if(window.confirm("Mark "+booking.clientName+" as attended?"))updateStatus(booking.id,"Attended");}
  }
  function cancelStaffAppointment(booking:Booking) {
    if(booking.status==="Cancelled")return;
    if(!window.confirm("Cancel "+booking.clientName+"'s appointment on "+displayDate(booking.date)+" at "+formatBookingTime(booking.time)+" as staff?"))return;
    updateStatus(booking.id,"Cancelled");
  }
  function pendingQuickButtons(booking:Booking){
    const allowed=(action:string)=>booking.status==="Pending" || action==="Rebook";
    const main=pendingLayout.primaryActions.filter(allowed).filter(a=>!["Rebook","Cancel","Welfare","Safety"].includes(a));
    const extras=pendingLayout.extraActions.filter(allowed).filter(a=>!["Rebook","Cancel","Welfare","Safety"].includes(a));
    const client=clients.find(c=>c.id===booking.clientId);
    const cancelled=booking.status==="Cancelled";
    return <div className="pending-row-actions" style={{display:"flex",alignItems:"flex-start",flexWrap:"wrap",gap:8}}>
      <div className="pending-row-action-buttons">
        <button type="button" className="pending-no-show-button" disabled={cancelled} title={cancelled?"This appointment is already cancelled":undefined} onClick={()=>setOutcome({booking,mode:"No Show"})}>No Show</button>
        <button type="button" className="pending-rebook-button" onClick={()=>setOutcome({booking,mode:"Rebook"})}>Rebook</button>
        <button type="button" className="pending-welfare-button" aria-pressed={!!booking.welfareFollowUp} onClick={()=>toggleWelfareFollowUp(booking)}>Welfare</button>
        <button type="button" className="pending-safety-button" aria-pressed={booking.safetyConcern??Boolean(client?.safetyFlag)} onClick={()=>updateSafetyConcern(booking,!(booking.safetyConcern??Boolean(client?.safetyFlag)))}>Safety</button>
        <button type="button" className="pending-cancel-button" disabled={cancelled} title={cancelled?"This appointment is already cancelled":undefined} onClick={()=>cancelStaffAppointment(booking)}>Cancel</button>
        {main.map(action=><button key={action} type="button" onClick={()=>pendingQuickAction(action,booking)}>{action}</button>)}
        {extras.length>0&&<div style={{position:"relative"}}>
          <button type="button" aria-label={`More actions for ${booking.clientName}`} aria-expanded={moreActions===booking.id} onClick={()=>setMoreActions(v=>v===booking.id?null:booking.id)}>＋</button>
          {moreActions===booking.id&&<div style={{position:"absolute",right:0,top:"100%",zIndex:20,display:"flex",flexDirection:"column",gap:4,padding:8,background:"var(--card-bg)",border:"1px solid var(--border)",boxShadow:"0 4px 14px #0002",minWidth:125}}>
            {extras.map(action=><button key={action} type="button" onClick={()=>{setMoreActions(null);pendingQuickAction(action,booking);}}>{action}</button>)}
          </div>}
        </div>}
      </div>
      {booking.safetyConcern && <textarea aria-label={"Safety note for "+booking.clientName} rows={2} value={booking.safetyComment??""} onChange={e=>updateSafetyComment(booking,e.target.value)} placeholder="Safety notes…"/>}
    </div>;
  }
  function updateStatus(bookingId: string, status: BookingStatus) {
    try {
      const source=bookings.find(item=>item.id===bookingId);
      const at=new Date().toISOString();
      const note=source ? "Scheduled "+displayDate(source.date)+" at "+formatBookingTime(source.time)+(source.reminderSent?"; reminder recorded "+displayTimestamp(source.reminderSentAt):"; no reminder recorded") : "";
      updateBooking(bookingId, {
        status,
        cancellationSource:status==="Cancelled"?"staff":undefined,
        welfareHistory:[...(source?.welfareHistory??[]),{at,action:status==="Cancelled"?"Staff cancelled appointment":status==="Confirmed"?"Booking confirmed":status==="Attended"?"Attended":status,details:note}]
      });
      if(status==="Cancelled")setSelectedBookingId("");
      setNotice(status==="Cancelled"?"Staff cancellation recorded.":`Booking updated to ${status}.`);
    } catch (error) {
      setNotice(error instanceof Error ? `Booking could not be updated: ${error.message}` : "Booking could not be updated.");
    }
  }

  function recordOutcome(reason:string, comments:string) {
    if (!outcome) return;
    const { booking, mode } = outcome;
    const appointmentContext = "Appointment: "+displayDate(booking.date)+" at "+formatBookingTime(booking.time)+". Reminder: "+(booking.reminderSent ? "recorded "+displayTimestamp(booking.reminderSentAt) : "not recorded")+". ";
    const trail = [...(booking.welfareHistory??[]), {at:new Date().toISOString(),action:mode,details:appointmentContext+[reason,comments].filter(Boolean).join(" — ")}];
    try {
      // A Pending rebook is recorded as a No Show with reason and comments.
      // This does NOT record an attended FC session; cancelling uses the separate Cancel action.
      updateBooking(booking.id, {
        welfareHistory: trail,
        status: "No Show",
        noShowReason: mode === "Rebook" ? "Client rebooked appointment" : reason,
        noShowComments: comments,
        ...(mode === "Rebook" ? { rebookReason: reason, rebookComments: comments } : {})
      });
      setOutcome(null);
      if(mode==="Rebook") navigate("/bookings",{state:pendingActionLinkState(booking,clients.find(item=>item.id===booking.clientId))});
      else setNotice(`No Show recorded for ${booking.clientName} with reason and comments.`);
    } catch(error) {setNotice(error instanceof Error?error.message:"Unable to save reason.");}
  }

  function toggleWelfareFollowUp(booking: Booking) {
    try {
      updateBooking(booking.id, { welfareFollowUp: !booking.welfareFollowUp, welfareHistory:[...(booking.welfareHistory??[]),{at:new Date().toISOString(),action:booking.welfareFollowUp?"Welfare closed":"Welfare started"}] });
      setNotice(`${booking.welfareFollowUp ? "Welfare follow-up removed" : "Welfare follow-up started"} for ${booking.clientName}.`);
    } catch (error) {
      setNotice(error instanceof Error ? `Welfare follow-up could not be updated: ${error.message}` : "Welfare follow-up could not be updated.");
    }
  }

  function updateSafetyConcern(booking: Booking, _safetyConcern: boolean) {
    const choice=requestSafetyAction(booking.clientName);
    if(!choice)return;
    try {
      applySafetyAction(booking,choice);
      setNotice(choice==="restrict" ? `Safety flagged and online booking restricted for ${booking.clientName}.` :
        choice==="flag" ? `Staff safety flag recorded for ${booking.clientName}; online booking remains allowed.` :
        `Safety concern cleared and online booking restriction lifted for ${booking.clientName}.`);
    } catch(error) {
      setNotice(error instanceof Error ? error.message : "Unable to update safety.");
    }
  }

  function updateSafetyComment(booking: Booking, safetyComment: string) {
    try {
      updateBooking(booking.id, { safetyComment });
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? `Safety comment could not be saved: ${error.message}` : "Safety comment could not be saved.");
    }
  }

  function openReminder(booking:Booking) {
    const client=clients.find(item=>item.id===booking.clientId);
    const recipient=booking.clientMobile??client?.mobile;
    if(!recipient){setNotice("A mobile number is required for "+booking.clientName+".");return;}
    setReminderDraft({bookingId:booking.id,recipient,body:"Reminder: your Financial Counselling appointment is on "+displayDate(booking.date)+" at "+formatBookingTime(booking.time)+". Please contact us if you need to rebook."});
  }
  async function sendReminder() {
    if(!reminderDraft || !reminderDraft.body.trim())return;
    const booking=bookings.find(item=>item.id===reminderDraft.bookingId);
    if(!booking || booking.status!=="Pending"){setReminderDraft(null);setNotice("This appointment is no longer pending.");return;}
    setSendingReminderId(booking.id);
    try {
      await smsService.send({to:reminderDraft.recipient,category:"Reminder",body:reminderDraft.body});
      const at=new Date().toISOString();
      recordCommunication({
        id:"COM-REM-"+Date.now(),clientId:booking.clientId,recipientName:booking.clientName,
        recipientNumber:reminderDraft.recipient,channel:"SMS",direction:"Sent",title:"Reminder",
        timestamp:at,status:"Sent",staff:booking.staff,relatedAppointment:booking.date+", "+booking.time,
        appointmentId:booking.id,category:"Reminder",source:"Bookings",message:reminderDraft.body
      });
      updateBooking(booking.id,{reminderSent:true,reminderSentAt:at});
      setNotice("Demo reminder recorded for "+booking.clientName+".");
      setReminderDraft(null);
    }catch(error){setNotice(error instanceof Error?error.message:"Reminder could not be recorded.");}
    finally{setSendingReminderId("");}
  }

  function saveCdsLink() {
    if (!selectedBooking) return;
    try {
      const url = new URL(cdsDraft.trim());
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Use a valid http or https link.");
      const savedUrl = persistCdsLink(selectedBooking.clientId,url.toString());
      setCdsUrls((current) => ({ ...current, [selectedBooking.clientId]: savedUrl }));
      setEditingCds(false);
      setNotice("CDS link saved.");
    } catch (error) {
      setNotice(error instanceof Error ? `CDS link could not be saved: ${error.message}` : "CDS link could not be saved.");
    }
  }

  function toggleSelectedRow(bookingId: string, checked: boolean) {
    setSelectedRows((current) => checked
      ? [...new Set([...current, bookingId])]
      : current.filter((id) => id !== bookingId));
  }

  return (
    <section className="pending-page">
      <header className="pending-page-header pending-page-header--pressable" onClick={event=>{if(!(event.target as HTMLElement).closest("button,a,nav,input"))setSettingsMenuOpen(open=>!open);}}>
        <div className="pending-heading-copy sms-title-wrap" ref={menuRef}>
          <h1>
            <button type="button" className="sms-title-toggle" aria-expanded={settingsMenuOpen} aria-controls="pending-page-options" onClick={() => setSettingsMenuOpen((open) => !open)}>
              Pending Bookings <span className={settingsMenuOpen ? "sms-title-chevron open" : "sms-title-chevron"} aria-hidden="true" />
            </button>
          </h1>
          {settingsMenuOpen && (
            <nav id="pending-page-options" className="sms-title-menu" aria-label="Pending Bookings options">
              <button type="button" onClick={() => { setSettingsMenuOpen(false); navigate("/settings?section=Welfare%20Settings&from=pending"); }}>No Show &amp; Welfare settings</button>
              <button type="button" onClick={() => { setSettingsMenuOpen(false); navigate("/settings?section=Workflow%20%26%20Display&tab=Pending%20Bookings&from=pending"); }}>Pending Booking Settings</button>
              <button type="button" onClick={() => {setSettingsMenuOpen(false);setShowPageReport(true);}}>Pending Booking Reports</button>
            </nav>
          )}
          <p>View and manage pending client bookings. Confirm, rebook, cancel or mark outcomes as required.</p>
        </div>
        <div className="pending-header-actions">
          {fromDashboard && <button type="button" className="secondary-button" onClick={()=>navigate("/")}>Back to Dashboard</button>}
          <div className="pending-staff-info"><span aria-hidden="true">⌖</span> Site: <strong>Goulburn</strong><i /> Financial Counsellor: <strong>Ron Sharma</strong></div>
          <button type="button" className="pending-about-toggle" aria-label="About Pending Bookings" aria-expanded={aboutOpen} onClick={() => setAboutOpen((open) => !open)}>i</button>
        </div>
      </header>

      {aboutOpen && (
        <aside className="pending-about-panel" aria-label="About Pending Bookings">
          Pending Bookings holds appointments that are awaiting confirmation or another action. Staff can confirm, rebook, record a no-show, start welfare follow-up or cancel an appointment.
        </aside>
      )}

      {dashboardRangeActive && <p className="booking-demo-note" role="status">Dashboard period · {dashboardStart==="0000-01-01"?"All dates":dashboardStart+" to "+dashboardEnd} · {visibleBookings.length} pending appointments</p>}
      <div className="pending-schedule-toolbar booking-unified-toolbar">
         <div className="booking-unified-main" style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:10,justifyContent:"flex-start"}}>
           <div className="pending-view-switch" role="group" aria-label="Pending calendar view">
             {(["day", "week"] as const).map(item => <button type="button" key={item} className={!dashboardRangeActive && dateFilterActive && view === item ? "active" : ""} aria-pressed={!dashboardRangeActive && dateFilterActive && view === item} onClick={() => { setDashboardRangeActive(false);setView(item); setDateFilterActive(true); }}>{item === "day" ? "Day" : "Week"}</button>)}
           </div>
           <div className="booking-unified-paging" role="group" aria-label="Browse pending appointment dates">
             <button type="button" aria-label={view === "day" ? "Previous day" : "Previous week"} onClick={() => moveCalendar(-1)}>‹</button>
             <strong aria-live="polite">{dateFilterActive ? (view === "week" ? `${displayDate(range.start)} – ${displayDate(range.end)}` : displayDate(selectedDate)) : "All pending bookings"}</strong>
             <button type="button" aria-label={view === "day" ? "Next day" : "Next week"} onClick={() => moveCalendar(1)}>›</button>
           </div>
           <div className="pending-date-controls booking-unified-actions" style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:8}}>
           <button type="button" className={dateFilterActive && view === "day" && selectedDate === dateInputValue(new Date()) ? "active" : ""} onClick={() => setRelativeDate(0)}>Today</button>
           <label className="pending-date-picker booking-unified-date-picker">
             <span className="visually-hidden">Choose pending appointment date</span>
             <input aria-label="Choose pending appointment date" type="date" min={demoEnvironment()==="practice"?practiceStart:undefined} max={demoEnvironment()==="practice"?practiceEnd:undefined} value={selectedDate} onChange={event => { setDashboardRangeActive(false);setSelectedDate(event.target.value); setDateFilterActive(true); }} />
           </label>
           <button type="button" className={!dashboardRangeActive && !dateFilterActive ? "active" : ""} aria-pressed={!dashboardRangeActive && !dateFilterActive} onClick={() => {setDashboardRangeActive(false);setDateFilterActive(false);}}>View All</button>
           </div>
         </div>
       </div>

       {showPageReport&&<BookingSectionReport section="Pending" bookings={visibleBookings} onClose={()=>setShowPageReport(false)} onFullReport={()=>navigate("/reporting?"+new URLSearchParams({report:"appointments",view:"Pending",from:"pending",start:dashboardRangeActive?dashboardStart:dateFilterActive?range.start:demoEnvironment()==="practice"?practiceStart:"2000-01-01",end:dashboardRangeActive?dashboardEnd:dateFilterActive?range.end:demoEnvironment()==="practice"?practiceEnd:"2100-12-31"}).toString())}/>}
       <article className="panel pending-bookings-panel">
        <div className="table-wrap">
          <table className="pending-bookings-table" style={{tableLayout:"auto"}}>
            <thead><tr>
              <th><input aria-label="Select all visible bookings" type="checkbox" checked={visibleBookings.length>0&&visibleBookings.every(b=>selectedRows.includes(b.id))} onChange={e=>setSelectedRows(e.target.checked?visibleBookings.map(b=>b.id):[])} /></th>
              {pendingLayout.order.filter(col=>!pendingLayout.hidden.includes(col)).map(col=><th key={col}>{col}</th>)}
            </tr></thead>
            <tbody>
              {visibleBookings.map(booking=>{
                const client=clients.find(item=>item.id===booking.clientId);
                const isCancelled=booking.status==="Cancelled";
                const isClientCancelled=isCancelled&&booking.cancellationSource==="client";
                const renderColumn=(col:PendingColumn)=>{
                  switch(col){
                    case "Date & time": return <><strong>{displayDate(booking.date)}</strong><span className="pending-table-secondary">{formatBookingTime(booking.time)} – {formatBookingTime(endTime(booking.time))}</span></>;
                    case "Client": return <>
                      <span style={{display:"inline-flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
                        {cdsUrls[booking.clientId]?<a className="pending-client-link" href={cdsUrls[booking.clientId]} target="_blank" rel="noopener noreferrer">{booking.clientName}</a>:<strong>{booking.clientName}</strong>}
                        <button type="button" className="secondary-button" style={{fontSize:11,padding:"4px 9px",minHeight:26}} disabled={!(booking.clientMobile??client?.mobile)} title="Open this client in SMS" aria-label={`SMS ${booking.clientName}`} onClick={()=>navigate("/sms-email?"+new URLSearchParams({clientId:booking.clientId,name:booking.clientName,mobile:booking.clientMobile??client?.mobile??""}).toString())}>SMS</button>
                      </span>
                      <span className={`pending-status-badge ${isCancelled?"cancelled":"waiting"}`} style={{display:"block",width:"fit-content",marginTop:4}}>{isClientCancelled?"Client cancelled":isCancelled?"Staff cancelled":"Pending"}</span>
                      <button type="button" className="pending-client-link" style={{fontSize:11,display:"block"}} onClick={()=>{setSelectedBookingId(booking.id);setCdsDraft(cdsUrls[booking.clientId]??"");setEditingCds(false);}}>View details</button>
                      <span className="pending-table-secondary">{booking.clientMobile??client?.mobile??"Mobile not recorded"}</span>
                    </>;
                    case "Communication": return <>
                      <span className="pending-communication pending-event-time">Booking created on <b>{displayTimestamp(booking.createdAt)}</b></span>
                      {booking.confirmationSent&&<span className="pending-communication pending-event-time sent">✓ Confirmation recorded · {displayTimestamp(booking.confirmationSentAt)}</span>}
                      {booking.consentSent&&<span className="pending-communication pending-event-time sent">✓ Consent recorded · {displayTimestamp(booking.consentSentAt)}</span>}
                      {booking.reminderSent?<span className="pending-communication pending-event-time sent">✓ Reminder recorded · {displayTimestamp(booking.reminderSentAt)}</span>:!isCancelled&&<button type="button" className="pending-send-reminder" disabled={sendingReminderId===booking.id} onClick={()=>openReminder(booking)}>{sendingReminderId===booking.id?"Sending…":"Review reminder"}</button>}
                    </>;
                    case "Actions": return pendingQuickButtons(booking);
                  }
                };
                return <tr key={booking.id}>
                  <td><input type="checkbox" aria-label={`Select ${booking.clientName}`} checked={selectedRows.includes(booking.id)} onChange={e=>toggleSelectedRow(booking.id,e.target.checked)}/></td>
                  {pendingLayout.order.filter(col=>!pendingLayout.hidden.includes(col)).map(col=><td key={col}>{renderColumn(col)}</td>)}
                </tr>;
              })}
              {!visibleBookings.length&&<tr><td colSpan={1+pendingLayout.order.filter(col=>!pendingLayout.hidden.includes(col)).length}>No pending bookings for this {view}.</td></tr>}
            </tbody>
          </table>
        </div>
        <footer className="pending-table-footer">
          Showing {visibleBookings.length} of {pendingBookings.length} pending booking{pendingBookings.length === 1 ? "" : "s"}
        </footer>
      </article>
      {notice && <p className="pending-notice" role="status">{notice}</p>}
      {reminderDraft && <div className="pending-drawer-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setReminderDraft(null);}}>
        <section className="panel" role="dialog" aria-modal="true" aria-label="Review SMS reminder" style={{width:"min(94vw,520px)",margin:"auto",padding:20}}>
          <h3>Review SMS reminder</h3>
          <p>To: <strong>{reminderDraft.recipient}</strong></p>
          <p className="booking-demo-note">Fictional demo SMS. Edit or add a personal message, or send the template as it is.</p>
          <label style={{display:"grid",gap:8}}>Message<textarea rows={6} value={reminderDraft.body} onChange={event=>setReminderDraft({...reminderDraft,body:event.target.value})}/></label>
          <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:14}}>
            <button type="button" className="secondary-button" onClick={()=>setReminderDraft(null)}>Close</button>
            <button type="button" className="primary-button" disabled={!reminderDraft.body.trim()||!!sendingReminderId} onClick={()=>void sendReminder()}>{sendingReminderId?"Recording…":"Send SMS (Demo)"}</button>
          </div>
        </section>
      </div>}
      {outcome && <BookingOutcomeDialog mode={outcome.mode} clientName={outcome.booking.clientName} onClose={()=>setOutcome(null)} onSave={recordOutcome}/>}

      {selectedBooking && (
        <div className="pending-drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedBookingId(""); }}>
          <aside className="pending-client-drawer" aria-label={`${selectedBooking.clientName} details`}>
            <header className="pending-drawer-header">
              <div><span>Client Details</span><div style={{display:"flex",alignItems:"center",gap:9,flexWrap:"wrap"}}><h2 style={{margin:0}}>{selectedBooking.clientName}</h2><button type="button" className="secondary-button" style={{fontSize:11,padding:"4px 9px",minHeight:26}} disabled={!(selectedBooking.clientMobile??selectedClient?.mobile??"")} aria-label={`SMS ${selectedBooking.clientName}`} onClick={()=>navigate("/sms-email?"+new URLSearchParams({clientId:selectedBooking.clientId,name:selectedBooking.clientName,mobile:selectedBooking.clientMobile??selectedClient?.mobile??""}).toString())}>SMS</button></div></div>
              <button type="button" aria-label="Close client details" onClick={() => setSelectedBookingId("")}>×</button>
            </header>
            <div className="pending-drawer-content">
              <section>
                <h3>Client information</h3>
                <dl>
                  <div><dt>Mobile</dt><dd>{selectedBooking.clientMobile ?? selectedClient?.mobile ?? "Not recorded"}</dd></div>
                  <div><dt>Email</dt><dd>{selectedBooking.clientEmail ?? selectedClient?.email ?? "Not recorded"}</dd></div>
                  <div><dt>Date of birth</dt><dd>{selectedBooking.clientDob ?? selectedClient?.dob ?? "Not recorded"}</dd></div>
                  <div><dt>Address / suburb</dt><dd>{selectedBooking.clientAddress ?? selectedClient?.address ?? selectedClient?.suburb ?? "Not recorded"}</dd></div>
                </dl>
              </section>
              <section>
                <h3>Current Appointment</h3>
                <dl>
                  <div><dt>Date</dt><dd>{displayDate(selectedBooking.date)}</dd></div>
                  <div><dt>Time</dt><dd>{formatBookingTime(selectedBooking.time)} – {formatBookingTime(endTime(selectedBooking.time))}</dd></div>
                  <div><dt>Status</dt><dd><span className={`pending-status-badge ${selectedBooking.status === "Cancelled" ? "cancelled" : "waiting"}`}>{selectedBooking.status === "Cancelled" ? selectedBooking.cancellationSource === "client" ? "Client cancelled" : "Staff cancelled" : "Pending"}</span></dd></div>
                  <div><dt>Reminder</dt><dd>{selectedBooking.reminderSent ? "Sent" : "Not sent"}</dd></div>
                  <div><dt>Consent</dt><dd>{selectedBooking.consentSent ? "Sent" : "Not recorded"}</dd></div>
                  <div><dt>Session number</dt><dd>{selectedBooking.sessionNumber ?? "Not recorded"}</dd></div>
                </dl>
              </section>
              <section>
                <h3>Previous Engagement</h3>
                <dl>
                  <div><dt>Previous sessions</dt><dd>{bookings.filter((booking) => booking.clientId === selectedBooking.clientId && booking.id !== selectedBooking.id).length}</dd></div>
                  <div><dt>No Show count</dt><dd>{bookings.filter((booking) => booking.clientId === selectedBooking.clientId && booking.status === "No Show").length}</dd></div>
                  <div><dt>Welfare history</dt><dd>{selectedBooking.welfareFollowUp ? "Welfare check started" : "No welfare history recorded"}</dd></div>
                  <div><dt>Safety status</dt><dd>{selectedBooking.safetyConcern ?? Boolean(selectedClient?.safetyFlag) ? <span className="pending-safety-flag">Safety concern</span> : "No safety concern recorded"}</dd></div>
                  {selectedBooking.safetyComment && <div><dt>Safety comment</dt><dd>{selectedBooking.safetyComment}</dd></div>}
                </dl>
              </section>
              <section>
                <h3>Appointment activity (Demo)</h3>
                <p className="booking-demo-note">Local workflow notes only; not automatically saved to CDS.</p>
                {(selectedBooking.welfareHistory??[]).length>0
                  ? <ul style={{paddingLeft:18}}>{[...(selectedBooking.welfareHistory??[])].reverse().map((entry,index)=><li key={index}><strong>{entry.action}</strong> · {displayTimestamp(entry.at)}{entry.details && <span> — {entry.details}</span>}</li>)}</ul>
                  : <p>No recorded activity yet.</p>}
              </section>
              <section className="pending-cds-section">
                <h3>CDS Record</h3>
                {selectedCdsUrl && !editingCds ? (
                  <div className="pending-cds-linked">
                    <span><i aria-hidden="true">●</i> Linked</span>
                    <div>
                      <a href={selectedCdsUrl} target="_blank" rel="noreferrer">Open CDS</a>
                      <button type="button" onClick={() => { setCdsDraft(selectedCdsUrl); setEditingCds(true); }}>Edit</button>
                    </div>
                  </div>
                ) : editingCds ? (
                  <div className="pending-cds-editor">
                    <label htmlFor="pending-cds-url">CDS URL</label>
                    <input id="pending-cds-url" type="url" value={cdsDraft} onChange={(event) => setCdsDraft(event.target.value)} placeholder="https://example.test/client" />
                    <div><button type="button" onClick={saveCdsLink}>Save link</button><button type="button" onClick={() => setEditingCds(false)}>Cancel</button></div>
                  </div>
                ) : (
                  <button type="button" className="pending-add-cds" onClick={() => setEditingCds(true)}>＋ Add CDS Link</button>
                )}
              </section>
            </div>
            <footer className="pending-drawer-actions">
              {selectedBooking.status === "Pending" && <button type="button" className="pending-confirm-button" onClick={() => updateStatus(selectedBooking.id, "Confirmed")}>✓ Confirm</button>}
              <button type="button" className="pending-rebook-button" onClick={()=>setOutcome({booking:selectedBooking,mode:"Rebook"})}>Rebook</button>
              <button type="button" className="pending-no-show-button" disabled={selectedBooking.status!=="Pending"} title={selectedBooking.status==="Cancelled"?"This appointment is already cancelled":undefined} onClick={()=>{setSelectedBookingId("");setOutcome({booking:selectedBooking,mode:"No Show"});}}>No Show</button>
              <button type="button" className="pending-welfare-button" aria-pressed={!!selectedBooking.welfareFollowUp} onClick={() => toggleWelfareFollowUp(selectedBooking)}>Welfare</button>
              <button type="button" className="pending-safety-button" aria-pressed={selectedBooking.safetyConcern??Boolean(selectedClient?.safetyFlag)} onClick={()=>updateSafetyConcern(selectedBooking,!(selectedBooking.safetyConcern??Boolean(selectedClient?.safetyFlag)))}>Safety</button>
              <button type="button" className="pending-cancel-button" disabled={selectedBooking.status==="Cancelled"} title={selectedBooking.status==="Cancelled"?"This appointment is already cancelled":undefined} onClick={()=>cancelStaffAppointment(selectedBooking)}>Cancel</button>
            </footer>
          </aside>
        </div>
      )}
    </section>
  );
}
