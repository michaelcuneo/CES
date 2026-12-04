import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import { demoEnvironment, demoToday, practiceStart } from "../../services/demo/demoEnvironment";
import type { Booking } from "../../types";
import { bookingDateKey } from "../../utils/bookingFormat";
import { useBookings } from "../../hooks/useBookings";
import {findCoi} from "../../services/coi/coiStore";
import { localDay, permittedDate, permittedSlot, appointmentStart, hasBookingConflict, overlapsReleasedSlot, openPortalSlots, readPortalSettings, savePortalSettings, subscribePortal, type PortalSettings, confirmDemoSelfBooking, readSelfBookingAccess, accessDecision, dailySelfBookingLimitReached, dailyReservedSessionCount } from "../../services/bookings/selfBookingStore";
import "./SelfBookingPortal.css";

const availableTimes = ["09:00","09:30","10:00","10:30","11:00","11:30","12:00","12:30","13:00","13:30","14:00","14:30","15:00"];
function formatDay(date: string) { return new Intl.DateTimeFormat("en-AU",{ weekday:"short",day:"numeric",month:"short" }).format(new Date(date+"T12:00:00")); }
function formatTime(time: string) { return new Intl.DateTimeFormat("en-AU",{hour:"numeric",minute:"2-digit"}).format(new Date("2026-01-01T"+time+":00")); }
function formatRange(time:string) { const [h,m]=time.split(":").map(Number); const end=h*60+m+90; const endTime=String(Math.floor(end/60)).padStart(2,"0")+":"+String(end%60).padStart(2,"0"); return formatTime(time)+" – "+formatTime(endTime); }

function weekStart(value:string) { const day = new Date(value+"T12:00:00"); day.setDate(day.getDate() - ((day.getDay()+6)%7)); return day; }
function weekDays(value:string) { const start=weekStart(value); return Array.from({length:5},(_,i)=>{ const d=new Date(start); d.setDate(start.getDate()+i); return localDay(d); }); }
function calendarDays(settings: PortalSettings, now: Date) { if(demoEnvironment()==="practice") { const start=new Date(practiceStart+"T12:00:00"); return Array.from({length:92},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return localDay(d);}).filter(date=>permittedDate(date,settings,now)); } const first = new Date(now.getFullYear(),now.getMonth(),now.getDate()); return Array.from({length:settings.bookingWindowDays+1},(_,i)=>{const d=new Date(first);d.setDate(first.getDate()+i);return localDay(d);}).filter(date=>permittedDate(date,settings,now)); }

export default function SelfBookingPortal({ publicView = false }: { publicView?: boolean }) {
  const bookings = useBookings();
  const navigate = useNavigate();
  const [settings,setSettings] = useState<PortalSettings>(readPortalSettings);
  const [settingsMenuOpen,setSettingsMenuOpen]=useState(false);
  const settingsMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!settingsMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!settingsMenuRef.current?.contains(event.target as Node)) setSettingsMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettingsMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [settingsMenuOpen]);
  const [collapsed,setCollapsed] = useState<Record<"calendar"|"portal"|"link",boolean>>(()=>{
    try { const value=JSON.parse(window.localStorage.getItem("client-engagement-self-portal-collapsed")??"{}");return {calendar:value?.calendar===true,portal:value?.portal===true,link:value?.link===true}; }
    catch {return {calendar:false,portal:false,link:false};}
  });
  const [selectedDay,setSelectedDay] = useState("");
  const [calendarView,setCalendarView] = useState<"Day"|"Week">("Day");
  const [selectedMetric,setSelectedMetric] = useState<"bookable"|"confirmed"|null>(null);
  const [viewedBooking,setViewedBooking] = useState<Booking|null>(null);
  const [availableSummaryView,setAvailableSummaryView] = useState<"Day"|"Week"|"All">("Day");
  const [availableSummaryDate,setAvailableSummaryDate] = useState("");
  const [chosenSlot,setChosenSlot] = useState("");
  const [details,setDetails] = useState({name:"",mobile:"",email:"",dob:"",address:""});
  const [notice,setNotice] = useState("");
  const [access,setAccess]=useState(readSelfBookingAccess);
  const [completed,setCompleted] = useState(false);
  // Re-evaluate bookability every minute, including across midnight while the portal stays open.
  const [currentTime,setCurrentTime] = useState(() => demoToday());
  useEffect(() => {
    const refresh = () => setCurrentTime(demoToday());
    const interval = window.setInterval(refresh, 60_000);
    window.addEventListener("focus",refresh);
    document.addEventListener("visibilitychange",refresh);
    return () => { window.clearInterval(interval); window.removeEventListener("focus",refresh); document.removeEventListener("visibilitychange",refresh); };
  }, []);
  const days = calendarDays(settings,currentTime);
  const displayDay = days.includes(selectedDay) ? selectedDay : (days[0]??"");
  const publicLink = typeof window !== "undefined" ? window.location.origin+"/self-booking/book" : "/self-booking/book";
  useEffect(()=>subscribePortal(()=>setSettings(readPortalSettings())),[]);
  useEffect(()=>{const refresh=()=>setAccess(readSelfBookingAccess());window.addEventListener("self-booking-access-changed",refresh);window.addEventListener("storage",refresh);return ()=>{window.removeEventListener("self-booking-access-changed",refresh);window.removeEventListener("storage",refresh);};},[]);
  const reportingPeriod = calendarView === "Day" ? (displayDay ? [displayDay] : []) : weekDays(displayDay || localDay(currentTime));
  const periodName = calendarView === "Day" ? (displayDay ? formatDay(displayDay) : "No eligible day") : `Week of ${formatDay(reportingPeriod[0])}`;
  const slots = openPortalSlots(settings,currentTime);
  const clientAccess = details.name.trim()&&details.mobile.trim()?accessDecision(details):null;
  // Count only future FC-released 90-minute appointments that remain eligible and unbooked.
  // The staff summary still shows these while the public portal is paused.
  const futureReleasedSlots = settings.released
    .filter(slot => (demoEnvironment()==="practice" || appointmentStart(slot.date,slot.time) > currentTime.getTime())
      && permittedDate(slot.date,settings,currentTime)
      && permittedSlot(slot.date,slot.time)
      && !dailySelfBookingLimitReached(slot.date,settings)
      && !hasBookingConflict(slot.date,slot.time))
    .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const periodBookings = bookings.filter(b=>b.bookingSource==="Client Self-Booking" && ["Confirmed","Attended"].includes(b.status) && reportingPeriod.includes(b.date));
  const availableDates = [...new Set(futureReleasedSlots.map(slot => slot.date))].sort();
  const availableWeeks = [...new Set(availableDates.map(date => localDay(weekStart(date))))].sort();
  const summaryDate = availableDates.includes(availableSummaryDate) ? availableSummaryDate : (availableDates[0] ?? "");
  const summaryWeek = availableWeeks.includes(localDay(weekStart(availableSummaryDate || summaryDate || localDay(currentTime))))
    ? localDay(weekStart(availableSummaryDate || summaryDate || localDay(currentTime)))
    : (availableWeeks[0] ?? "");
  // Day summary is a two-date spread; the arrows page by two released dates.
  const summaryDayIndex = Math.max(0,availableDates.indexOf(summaryDate));
  const summaryDayPair = availableDates.slice(summaryDayIndex,summaryDayIndex+2);
  const shownAvailable = futureReleasedSlots.filter(slot =>
    availableSummaryView === "All" ||
    (availableSummaryView === "Day" ? summaryDayPair.includes(slot.date) : localDay(weekStart(slot.date)) === summaryWeek));
  const summarySteps = availableSummaryView === "Day" ? availableDates : availableWeeks;
  const summaryStep = availableSummaryView === "Day" ? summaryDate : summaryWeek;
  const summaryStepIndex = summarySteps.indexOf(summaryStep);
  const metricRows = selectedMetric === "bookable"
    ? shownAvailable.map(slot=>({id:slot.id,date:slot.date,time:slot.time,name:"Available to book"}))
    : periodBookings.map(b=>({id:b.id,date:b.date,time:b.time,name:b.clientName}));
  function updateSettings(next:PortalSettings){savePortalSettings(next);setSettings(readPortalSettings());setNotice("");}
  function togglePanel(key:"calendar"|"portal"|"link"){setCollapsed(current=>{const next={...current,[key]:!current[key]};window.localStorage.setItem("client-engagement-self-portal-collapsed",JSON.stringify(next));return next;});}
  function toggleSlot(date:string,time:string){
    const id=date+"T"+time;
    const exists=settings.released.some(slot=>slot.id===id);
    if(exists && hasBookingConflict(date,time)){setNotice("This slot already has a booking. Use Confirmed Bookings to cancel it.");return;}
    if(!exists && dailyReservedSessionCount(date,settings)>=settings.maxDailySelfBookings){setNotice(`Only ${settings.maxDailySelfBookings} sessions can be reserved per day, including booked and released slots. Withdraw a slot to free capacity.`);return;}
    if(!exists && hasBookingConflict(date,time)){setNotice("This time overlaps an existing appointment.");return;}
    if(!exists && overlapsReleasedSlot(date,time,settings.released)){setNotice("This time overlaps a 90-minute slot you have already made available.");return;}
    const next=exists?settings.released.filter(slot=>slot.id!==id):[...settings.released,{id,date,time}];
    updateSettings({...settings,released:next});
  }
  function chooseDate(date:string){setSelectedDay(date);setChosenSlot("");}
  function submitBooking(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    const conflicts=findCoi({name:details.name,mobile:details.mobile,dob:details.dob,address:details.address});
    if(conflicts.length){setNotice("This booking requires a staff review. Please contact the financial counselling service directly.");return;}
    try{confirmDemoSelfBooking(chosenSlot,details);setCompleted(true);setNotice("Your demonstration appointment is confirmed. This is not a real booking or SMS confirmation.");}
    catch(error){setNotice(error instanceof Error?error.message:"Booking could not be completed.");}
  }
  if(publicView) return <section className="self-booking-public">
    <div className="self-public-card panel">
      <p className="eyebrow">CLIENT ENGAGEMENT SYSTEM · DEMONSTRATION</p>
      <h2>Book a Financial Counselling appointment</h2>
      <p>Select one of the times made available by your Financial Counsellor. Appointments are 90 minutes.</p>
      {!settings.enabled?<p className="self-booking-message">Online booking requests are currently paused.</p>:completed?
        <div className="self-booking-success"><h3>Booking confirmed — demonstration</h3><p>This appointment is recorded in this browser's Confirmed Bookings. No real SMS or calendar invitation has been sent.</p><button type="button" className="secondary-button" onClick={()=>{setCompleted(false);setChosenSlot("");setDetails({name:"",mobile:"",email:"",dob:"",address:""});}}>Book another appointment</button></div>:
        <form onSubmit={submitBooking}>
          <h3>Available dates</h3>
          <div className="self-booking-dates">{[...new Set(slots.map(slot=>slot.date))].sort().map(date=><button key={date} type="button" className={selectedDay===date?"is-selected":""} onClick={()=>chooseDate(date)}>{formatDay(date)}</button>)}</div>
          {!slots.length&&<p className="self-booking-message">No appointments are currently available. Please contact your Financial Counsellor.</p>}
          {selectedDay&&<><h3>Available 90-minute appointments</h3><div className="self-booking-times">{slots.filter(slot=>slot.date===selectedDay).map(slot=><button key={slot.id} type="button" className={chosenSlot===slot.id?"is-selected":""} onClick={()=>setChosenSlot(slot.id)}>{formatRange(slot.time)}</button>)}</div></>}
          {chosenSlot&&<div className="self-booking-form-fields">
            <h3>Your details</h3><p>Only enter fictional details when testing this demonstration.</p>
            <label>Full name<input required value={details.name} onChange={e=>setDetails({...details,name:e.target.value})}/></label>
            <label>Mobile<input required type="tel" value={details.mobile} onChange={e=>setDetails({...details,mobile:e.target.value})}/></label>
            <label>Email (optional)<input type="email" value={details.email} onChange={e=>setDetails({...details,email:e.target.value})}/></label>
            <label>Date of birth (optional)<input type="date" value={details.dob} onChange={e=>setDetails({...details,dob:e.target.value})}/></label>
            <label>Address (optional)<input value={details.address} onChange={e=>setDetails({...details,address:e.target.value})}/></label>
            {findCoi({name:details.name,mobile:details.mobile,dob:details.dob,address:details.address}).length>0&&<div className="self-booking-message" role="alert">
              This booking requires a staff review. Please contact the financial counselling team directly.
            </div>}
            {clientAccess&&<div className="self-booking-message" role="status">
              Online booking is unavailable for these details. Please contact the Financial Counselling Team to arrange an appointment.
              {(access.phone||access.email)&&<div className="self-booking-contact-links">
                {access.phone&&<a href={`tel:${access.phone.replace(/[^+0-9]/g,"")}`}>{access.phone}</a>}
                {access.email&&<a href={`mailto:${access.email}`}>{access.email}</a>}
              </div>}
            </div>}
            <button type="submit" className="primary-button" disabled={!!clientAccess||findCoi({name:details.name,mobile:details.mobile,dob:details.dob,address:details.address}).length>0}>Confirm demonstration booking</button>
          </div>}
        </form>}
      {notice&&<p role="status" className="self-booking-message">{notice}</p>}
      {(access.phone||access.email)&&<p className="self-booking-contact-note">Prefer to book with staff? {access.phone&&<a href={`tel:${access.phone.replace(/[^+0-9]/g,"")}`}>{access.phone}</a>}{access.phone&&access.email?" · ":""}{access.email&&<a href={`mailto:${access.email}`}>{access.email}</a>}</p>}
      <p className="self-booking-disclaimer">Prototype only. This link and availability use local browser storage and are not a working public booking service.</p>
    </div>
  </section>;

  return <section className="self-booking-staff">
    <div className="page-header self-portal-page-header">
      <div className="self-portal-heading-block self-portal-heading-pressable" ref={settingsMenuRef}
        onClick={event=>{if(!(event.target as HTMLElement).closest("button,a,[role=menu]"))setSettingsMenuOpen(open=>!open);}}
        onKeyDown={event=>{if(event.target===event.currentTarget&&(event.key==="Enter"||event.key===" ")){event.preventDefault();setSettingsMenuOpen(open=>!open);}}}
        role="button" tabIndex={0} aria-expanded={settingsMenuOpen} aria-controls="self-portal-heading-options">
        <div className="self-portal-title-row">
          <h2>Self-Booking Portal</h2>
          <span className="sms-title-chevron self-portal-heading-chevron" aria-hidden="true" />
        </div>
        <p>Release selected 90-minute appointments for clients to book directly into Confirmed Bookings.</p>
        {settingsMenuOpen&&<nav id="self-portal-heading-options" className="sms-title-menu self-portal-menu-list" aria-label="Self-Booking Portal options">
          <button type="button" onClick={()=>{setSettingsMenuOpen(false);navigate("/settings?section=Self-Booking%20Portal");}}>Self-Booking Settings</button>
          <button type="button" onClick={()=>{setSettingsMenuOpen(false);navigate("/settings?section=Self-Booking%20Portal#self-access-management");}}>Block Client Access</button>
          <button type="button" onClick={()=>{setSettingsMenuOpen(false);navigate("/reporting?report=self-engagement&from=self-booking");}}>Client Engagement Report</button>
          <button type="button" onClick={()=>{setSettingsMenuOpen(false);navigate("/reporting?report=self-slots&from=self-booking");}}>Slot Availability &amp; Usage Report</button>
        </nav>}
      </div>
    </div>
    <div className={`self-booking-layout ${collapsed.portal && collapsed.link ? "self-booking-layout--wide" : ""}`}>
      <article className="panel self-calendar-panel">
        <div className="self-booking-heading">
          <div className="self-heading-title"><h3>Calendar availability {demoEnvironment()==="practice"?"· Test Oct–Dec 2026":""}</h3><button type="button" className="self-minimise" aria-expanded={!collapsed.calendar} onClick={()=>togglePanel("calendar")}>{collapsed.calendar?"Show":"Minimise"}</button></div>
          {selectedMetric==="bookable" && <div className="self-summary-toolbar">
            <div className="self-summary-view-tabs" role="group" aria-label="Available appointment summary view">
              {(["Day","Week","All"] as const).map(view=><button type="button" key={view} aria-pressed={availableSummaryView===view} className={availableSummaryView===view?"is-active":""} onClick={()=>setAvailableSummaryView(view)}>{view==="All"?"View all":view}</button>)}
            </div>
            {availableSummaryView!=="All" && <div className="self-summary-pager">
              <button type="button" aria-label={availableSummaryView==="Day"?"Previous available day":"Previous available week"} disabled={summaryStepIndex<=0} onClick={()=>{const prior=summarySteps[availableSummaryView==="Day"?Math.max(0,summaryStepIndex-2):summaryStepIndex-1];if(prior)setAvailableSummaryDate(availableSummaryView==="Day"?prior:(availableDates.find(date=>localDay(weekStart(date))===prior)??prior));}}>‹</button>
              <strong>{availableSummaryView==="Day"?(summaryDate?(summaryDayPair.length>1?`${formatDay(summaryDayPair[0])} – ${formatDay(summaryDayPair[1])}`:formatDay(summaryDate)):"No available dates"):(summaryWeek?`Week of ${formatDay(summaryWeek)}`:"No available weeks")}</strong>
              <button type="button" aria-label={availableSummaryView==="Day"?"Next available day":"Next available week"} disabled={summaryStepIndex<0||summaryStepIndex>=summarySteps.length-(availableSummaryView==="Day"?2:1)} onClick={()=>{const next=summarySteps[availableSummaryView==="Day"?Math.min(summarySteps.length-1,summaryStepIndex+2):summaryStepIndex+1];if(next)setAvailableSummaryDate(availableSummaryView==="Day"?next:(availableDates.find(date=>localDay(weekStart(date))===next)??next));}}>›</button>
            </div>}
            <span className="self-summary-visible-count">{metricRows.length} {metricRows.length===1?"slot":"slots"} shown{availableSummaryView!=="All" && ` · ${futureReleasedSlots.length} total upcoming`}</span>
          </div>}
        </div>
        {!collapsed.calendar&&<>
        <div className="self-calendar-metrics" aria-label={`Availability for ${periodName}`}>
          <button type="button" className={selectedMetric==="bookable"?"self-calendar-metric is-active":"self-calendar-metric"} aria-expanded={selectedMetric==="bookable"} onClick={()=>setSelectedMetric(selectedMetric==="bookable"?null:"bookable")}><span>Available</span><strong>{futureReleasedSlots.length}</strong><small>{settings.enabled ? "Open booking times" : "Ready to publish · portal paused"}</small></button>
          <button type="button" className={selectedMetric==="confirmed"?"self-calendar-metric is-active":"self-calendar-metric"} aria-expanded={selectedMetric==="confirmed"} onClick={()=>setSelectedMetric(selectedMetric==="confirmed"?null:"confirmed")}><span>Confirmed self-booked</span><strong>{periodBookings.length}</strong><small>{periodName} · View booked times</small></button>
        </div>

        {selectedMetric && <div className="self-metric-details">
          {selectedMetric==="bookable" && !settings.enabled && <p className="self-booking-muted">The portal is paused. These released slots are not visible to clients until self-booking is enabled.</p>}
          <div className="self-metric-heading">
            <div><strong>{selectedMetric==="bookable"?"FC Session Slots Available":"Confirmed self-bookings"}</strong><p>{selectedMetric==="bookable" ? `Next ${settings.bookingWindowDays} days · times clients can still book` : periodName}</p></div>
            <div className="self-metric-heading-actions">
              {selectedMetric==="confirmed"&&<Link to="/confirmed" className="self-confirmed-manage-link">Manage confirmed bookings</Link>}
              <button type="button" aria-label="Close appointment summary" onClick={()=>setSelectedMetric(null)}>Close</button>
            </div>
          </div>

          {metricRows.length ? (
            <div className={`self-summary-days ${selectedMetric==="bookable" && availableSummaryView==="All" ? "self-summary-days--all" : ""}`}>
              {[...new Set(metricRows.map(item=>item.date))].sort().map(date=>(
                <section className="self-summary-day" key={date}>
                  <div className="self-summary-day-heading">
                    <strong>{formatDay(date)}</strong>
                    <span>{metricRows.filter(item=>item.date===date).length} {metricRows.filter(item=>item.date===date).length===1?"appointment":"appointments"}</span>
                  </div>
                  <div className="self-summary-appointments">
                    {metricRows.filter(item=>item.date===date).slice().sort((a,b)=>a.time.localeCompare(b.time)).map(item=>(
                      <div className="self-summary-appointment" key={item.id}>
                        <span className="self-summary-time">{formatRange(item.time)}</span>
                        {selectedMetric==="bookable"
                          ? <button type="button" className="self-available-withdraw" aria-label={`Withdraw available appointment ${formatDay(item.date)} ${formatRange(item.time)}`} onClick={()=>toggleSlot(item.date,item.time)}>Withdraw</button>
                          : <strong className="self-summary-client">{item.name}</strong>}
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : <p className="self-summary-empty">{selectedMetric==="bookable" ? "No times available for clients yet. Select a start time below to make it bookable." : "No confirmed self-bookings for this period."}</p>}
        </div>}
        <div className="self-slot-view-row"><span>Slot selection</span>          <div className="self-calendar-view" role="group" aria-label="Slot calendar view">
            <button type="button" className={calendarView==="Day"?"active":""} aria-pressed={calendarView==="Day"} onClick={()=>setCalendarView("Day")}>Day</button>
            <button type="button" className={calendarView==="Week"?"active":""} aria-pressed={calendarView==="Week"} onClick={()=>setCalendarView("Week")}>Week</button>
          </div></div>
        <p>Select a {calendarView==="Day"?"day":"weekday"}, then click a 30-minute start time to release a 90-minute appointment. Overlapping times are blocked. Once a client confirms, manage that booking through Confirmed Bookings.</p>
        <div className="self-booking-dates">{(calendarView==="Week"?weekDays(displayDay||localDay(currentTime)).filter(date=>settings.availableWeekdays.includes(new Date(date+"T12:00:00").getDay())):(displayDay?[displayDay]:[])).map(date=><button key={date} type="button" disabled={!permittedDate(date,settings,currentTime)} className={displayDay===date?"is-selected":""} onClick={()=>chooseDate(date)}><span>{formatDay(date)}</span><small>{slots.filter(slot=>slot.date===date).length} available</small></button>)}</div>
        {calendarView==="Day"&&<div className="self-week-navigation self-week-navigation--compact">
          <button type="button" className="secondary-button" disabled={!displayDay||days.indexOf(displayDay)<=0} onClick={()=>chooseDate(days[days.indexOf(displayDay)-1])}>‹ Previous</button>
          <button type="button" className="secondary-button" disabled={!displayDay||days.indexOf(displayDay)>=days.length-1} onClick={()=>chooseDate(days[days.indexOf(displayDay)+1])}>Next ›</button>
        </div>}
        {!displayDay&&<p className="self-booking-message">No eligible days are currently available. Choose at least one weekday in Self-Booking Settings.</p>}
        {calendarView==="Week"&&<div className="self-week-navigation self-week-navigation--compact">
          <button type="button" className="secondary-button" disabled={demoEnvironment()==="practice" && (selectedDay||displayDay)<="2026-10-05"} onClick={()=>{const d=weekStart(selectedDay||displayDay||localDay(currentTime));d.setDate(d.getDate()-7);chooseDate(localDay(d));}}>‹ Previous week</button>
          <button type="button" className="secondary-button" disabled={demoEnvironment()==="practice" && (selectedDay||displayDay)>="2026-12-28"} onClick={()=>{const d=weekStart(selectedDay||displayDay||localDay(currentTime));d.setDate(d.getDate()+7);chooseDate(localDay(d));}}>Next week ›</button>
        </div>}
        {displayDay&&<><h3>{formatDay(displayDay)} · appointment times</h3><p className="self-calendar-hint">Select a start time to release a 90-minute appointment. Outlook integration is planned; availability currently uses demo records.</p>{dailyReservedSessionCount(displayDay,settings)>=settings.maxDailySelfBookings&&<p className="self-booking-message" role="status">Daily capacity reached ({dailyReservedSessionCount(displayDay,settings)}/{settings.maxDailySelfBookings} booked or released sessions). Withdraw an available slot or manage existing bookings to free capacity.</p>}<div className="self-booking-times">{availableTimes.map(time=>{
          const id=displayDay+"T"+time;const released=settings.released.some(slot=>slot.id===id);
          const conflict=hasBookingConflict(displayDay,time);
          const overlapsReleased=!released&&overlapsReleasedSlot(displayDay,time,settings.released);
          const booked=bookings.find(b=>["Pending","Confirmed","Attended"].includes(b.status)&&bookingDateKey(b.date)===displayDay&&b.time===time);
          if(booked) return <button type="button" key={time} className="is-booked self-booked-details-button" onClick={()=>setViewedBooking(booked)} title="View booking details">{formatTime(time)} · Booked</button>;
          if((!released && dailyReservedSessionCount(displayDay,settings)>=settings.maxDailySelfBookings) || conflict || overlapsReleased) return null;
          return <button type="button" key={time} disabled={!permittedDate(displayDay,settings,currentTime)} aria-pressed={released} className={released?"is-selected":""} onClick={()=>toggleSlot(displayDay,time)} title={released?"Withdraw slot":"Release slot"}>{released?formatRange(time):formatTime(time)} {released?"✓":""}</button>;
        })}</div></>}
        </>}
      </article>
      <aside className="self-booking-controls">
        <section className="panel self-portal-settings-card">
        <button type="button" className="self-section-heading self-section-trigger" aria-expanded={!collapsed.portal} onClick={()=>togglePanel("portal")}><span className="self-section-title">Portal settings</span><span className="self-section-indicator" aria-hidden="true">{collapsed.portal?"＋":"−"}</span></button>
        {!collapsed.portal&&<div className="self-section-body">
          <label className="self-booking-toggle"><span>Enable client self-booking</span><input type="checkbox" checked={settings.enabled} onChange={e=>updateSettings({...settings,enabled:e.target.checked})}/></label>
          <p className="self-booking-muted">Pause new bookings without cancelling confirmed appointments.</p>
          <strong>Which days would you like self-booking available?</strong>
          <div className="self-portal-weekdays">{[{day:1,name:"Monday"},{day:2,name:"Tuesday"},{day:3,name:"Wednesday"},{day:4,name:"Thursday"},{day:5,name:"Friday"}].map(day=><label key={day.day}><span>{day.name}</span><input type="checkbox" checked={settings.availableWeekdays.includes(day.day)} onChange={e=>updateSettings({...settings,availableWeekdays:e.target.checked?[...settings.availableWeekdays,day.day].sort():settings.availableWeekdays.filter(value=>value!==day.day)})}/></label>)}</div>
          <p className="self-booking-muted">Choose working days in <Link to="/settings?section=Self-Booking%20Portal">Self-Booking Settings</Link>.</p>
          <label>Daily appointment limit
            <select value={settings.maxDailySelfBookings} onChange={e=>updateSettings({...settings,maxDailySelfBookings:Number(e.target.value) as 2|3|4})}>
              <option value={2}>2 appointments per day (recommended)</option>
              <option value={3}>3 appointments per day</option>
              <option value={4}>4 appointments per day</option>
            </select>
          </label>
          {settings.maxDailySelfBookings>2&&<p className="self-booking-muted" role="status">Higher limits can increase workload. Two appointments per day is the recommended starting point.</p>}
          <label>Minimum booking notice <span className="self-setting-info" title="How far in advance clients must book. Three days means no new appointments within the next three calendar days.">ⓘ</span><select value={settings.minimumNoticeDays} onChange={e=>updateSettings({...settings,minimumNoticeDays:Number(e.target.value)})}>{Array.from({length:14},(_,index)=>index+1).map(day=><option key={day} value={day}>{day} {day===1?"day":"days"}</option>)}</select></label>
          <p className="self-booking-muted">Minimum notice is how far ahead a client must book. For example, with three days' notice, a Monday request can first book Thursday.</p>
          <label>Booking window (days ahead)
            <div className="self-booking-window-row">
              <input type="number" min="1" max="14" step="1" value={settings.bookingWindowDays} onChange={e=>{const value=Number(e.target.value);if(Number.isInteger(value)&&value>=1&&value<=14)updateSettings({...settings,bookingWindowDays:value});}} aria-label="Number of days ahead clients may book"/>
              <button type="button" className="secondary-button" aria-pressed={settings.bookingWindowDays===7} onClick={()=>updateSettings({...settings,bookingWindowDays:7})}>1 week</button>
              <button type="button" className="secondary-button" aria-pressed={settings.bookingWindowDays===14} onClick={()=>updateSettings({...settings,bookingWindowDays:14})}>2 weeks</button>
            </div>
          </label>
          <p className="self-booking-muted">Choose any window from 1–14 days ahead. Minimum notice still applies.</p>
          {settings.bookingWindowDays<settings.minimumNoticeDays&&<p className="self-booking-message" role="status">The booking window is shorter than your minimum notice. Increase the window or reduce the notice to offer appointments.</p>}
          <label className="self-booking-toggle"><span>Request automatic reminders</span><input type="checkbox" checked={settings.reminderEnabled} onChange={e=>updateSettings({...settings,reminderEnabled:e.target.checked})}/></label>
          <label>Reminder timing<select value={settings.reminderTiming} disabled={!settings.reminderEnabled} onChange={e=>updateSettings({...settings,reminderTiming:e.target.value})}><option>1 day before</option><option>2 days before</option><option>1 week before</option></select></label>
          <p className="self-booking-muted">Reminders are recorded as intended actions only. No SMS scheduler or Microsoft Outlook connection is active.</p>
          <label className="self-booking-toggle"><span>Show portal in sidebar</span><input type="checkbox" checked={settings.showInSidebar} onChange={e=>updateSettings({...settings,showInSidebar:e.target.checked})}/></label>
        </div>}
        </section>
        <section className="panel self-portal-link-card">
        <button type="button" className="self-section-heading self-section-trigger" aria-expanded={!collapsed.link} onClick={()=>togglePanel("link")}><span className="self-section-title">Shareable link</span><span className="self-section-indicator" aria-hidden="true">{collapsed.link?"＋":"−"}</span></button>
        {!collapsed.link&&<div className="self-section-body">
          <p>The demo link stays the same. Only selected available dates are shown; no automatic link expiry.</p>
          <input readOnly aria-label="Demonstration client booking link" value={publicLink}/>
          <div className="button-row"><button type="button" className="secondary-button" onClick={()=>{void navigator.clipboard.writeText(publicLink).then(()=>setNotice("Demo link copied. It only works with this browser's local data.")).catch(()=>setNotice("Copy the address manually from the field."));}}>Copy demo link</button><Link className="secondary-button" to="/self-booking/book">Preview client portal</Link></div>
          <p className="self-booking-muted">This is not a live public service: another browser will not share these settings until a secure backend is built.</p>
          <Link to="/confirmed">Open Confirmed Bookings →</Link>
        </div>}
        </section>
      </aside>
    </div>
    {viewedBooking&&<div className="self-booked-dialog-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setViewedBooking(null);}}>
      <section className="self-booked-dialog panel" role="dialog" aria-modal="true" aria-labelledby="self-booking-details-title" onKeyDown={event=>{if(event.key==="Escape")setViewedBooking(null);}}>
        <div className="self-booked-dialog-title"><h3 id="self-booking-details-title">Booked appointment</h3><button type="button" className="secondary-button" onClick={()=>setViewedBooking(null)} aria-label="Close booking details">×</button></div>
        <dl><dt>Client</dt><dd>{viewedBooking.clientName}</dd><dt>Date</dt><dd>{formatDay(bookingDateKey(viewedBooking.date))}</dd><dt>Time</dt><dd>{formatTime(viewedBooking.time)} · {viewedBooking.durationMinutes??60} minutes</dd><dt>Status</dt><dd>{viewedBooking.status}</dd><dt>Booking source</dt><dd>{viewedBooking.bookingSource==="Client Self-Booking"?"Client self-booked":"Staff booking"}</dd><dt>Financial counsellor</dt><dd>{viewedBooking.staff}</dd></dl>
        <div className="self-booked-dialog-actions"><button type="button" className="secondary-button" onClick={()=>setViewedBooking(null)}>Close</button><Link to="/confirmed" className="secondary-button" onClick={()=>setViewedBooking(null)}>Open Confirmed Bookings</Link></div>
      </section>
    </div>}
    {notice&&<p role="status" className="self-booking-message">{notice}</p>}
  </section>;
}
