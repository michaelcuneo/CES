import { applySafetyAction, requestSafetyAction } from "../../services/bookings/safetyAccessStore";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import FeedbackRequestModal, { type FeedbackRequestContext } from "../../components/FeedbackRequestModal";
import BookingSectionReport from "../../components/BookingSectionReport";
import BookingOutcomeDialog from "../../components/BookingOutcomeDialog";
import { clients } from "../../data/dummyData";
import { useBookings } from "../../hooks/useBookings";
import { useCommunicationRecords } from "../../hooks/useCommunicationRecords";
import { updateBooking } from "../../services/bookings/bookingStore";
import { isActiveNoShow, readWelfareAutomationRules } from "../../services/bookings/welfareAutomationStore";
import { recordCommunication } from "../../services/sms/communicationStore";
import { smsService } from "../../services/sms/smsService";
import "./WelfareActions.css";
import { getFeedbackSettings } from "../../services/feedback/feedbackSettingsStore";
import type { Booking } from "../../types";
import { bookingDateKey, formatBookingDate, formatBookingTime } from "../../utils/bookingFormat";

type WelfareTab = "No Show" | "Welfare Checks" | "Safety";

function clientForBooking(booking: Booking) {
  return clients.find((client) => client.id === booking.clientId);
}

function appointmentLabel(booking: Booking) {
  return `${formatBookingDate(booking.date)} · ${formatBookingTime(booking.time)}`;
}

export default function Welfare() {
  const bookings = useBookings();
  const navigate=useNavigate();
  const location=useLocation();
  const dashboardParams=new URLSearchParams(location.search);
  const dashboardStart=dashboardParams.get("start") ?? "";
  const dashboardEnd=dashboardParams.get("end") ?? "";
  const fromDashboard=dashboardParams.get("from")==="dashboard";
  const hasDashboardRange=fromDashboard && /^\d{4}-\d{2}-\d{2}$/.test(dashboardStart) && /^\d{4}-\d{2}-\d{2}$/.test(dashboardEnd);
  const communications = useCommunicationRecords();
  const [feedbackAvailable] = useState(() => getFeedbackSettings().availability.welfareChecks);
  const requestedTab = new URLSearchParams(window.location.search).get("tab");
  const [activeTab, setActiveTab] = useState<WelfareTab>(() => requestedTab === "Welfare Checks" || requestedTab === "Safety" ? requestedTab : "No Show");
  const [selectedBookingId, setSelectedBookingId] = useState(() => dashboardParams.get("bookingId") ?? "");
  const [dashboardRangeActive,setDashboardRangeActive] = useState(hasDashboardRange);
  const [notice, setNotice] = useState("");
  const [menuOpen,setMenuOpen]=useState(false);
  const [showPageReport,setShowPageReport]=useState(false);
  const titleMenuRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!menuOpen)return;
    const dismiss=(event:PointerEvent)=>{if(!titleMenuRef.current?.contains(event.target as Node))setMenuOpen(false);};
    const escape=(event:KeyboardEvent)=>{if(event.key==="Escape")setMenuOpen(false);};
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",escape);
    return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",escape);};
  },[menuOpen]);
  const [clientQuery,setClientQuery]=useState("");
  const [filterMode,setFilterMode]=useState<"Current tab"|"All three">("Current tab");
  const [rebookId,setRebookId]=useState("");
  const [welfareSmsBookingId,setWelfareSmsBookingId]=useState("");
  const [welfareSmsDraft,setWelfareSmsDraft]=useState("");
  const [contactReviewed,setContactReviewed]=useState(false);
  const [smsBusy,setSmsBusy]=useState(false);
  const [feedbackContext, setFeedbackContext] = useState<FeedbackRequestContext | null>(null);

  const noShowBookings = bookings
    .filter(isActiveNoShow)
    .sort((left, right) => `${bookingDateKey(left.date)} ${left.time}`.localeCompare(`${bookingDateKey(right.date)} ${right.time}`));
  const welfareBookings = bookings
    .filter((booking) => Boolean(booking.welfareFollowUp))
    .sort((left, right) => `${bookingDateKey(left.date)} ${left.time}`.localeCompare(`${bookingDateKey(right.date)} ${right.time}`));
  const safetyBookings = bookings
    .filter((booking) => booking.safetyConcern ?? Boolean(clientForBooking(booking)?.safetyFlag))
    .sort((left, right) => `${bookingDateKey(left.date)} ${left.time}`.localeCompare(`${bookingDateKey(right.date)} ${right.time}`));
  const groupedBookings = activeTab === "No Show" ? noShowBookings : activeTab === "Welfare Checks" ? welfareBookings : safetyBookings;
  const allBookings = [...new Map([...noShowBookings,...welfareBookings,...safetyBookings].map(item=>[item.id,item])).values()];
  const visibleBookings = (filterMode==="All three" ? allBookings : groupedBookings).filter(booking=>
    (!dashboardRangeActive || (bookingDateKey(booking.date)>=dashboardStart && bookingDateKey(booking.date)<=dashboardEnd)) && (
    booking.clientName.toLowerCase().includes(clientQuery.trim().toLowerCase()) ||
    booking.clientId.toLowerCase().includes(clientQuery.trim().toLowerCase()) ||
    (booking.clientMobile??clientForBooking(booking)?.mobile??"").includes(clientQuery.trim())
    )
  );
  const selectedBooking = visibleBookings.find((booking) => booking.id === selectedBookingId) ?? visibleBookings[0];
  const noShowCount = selectedBooking
    ? bookings.filter((booking) => booking.clientId === selectedBooking.clientId && booking.status === "No Show").length
    : 0;

  function feedbackStatus(bookingId: string) {
    const welfareCheckId = `welfare-${bookingId}`;
    const request = communications.filter((record) => record.welfareCheckId === welfareCheckId && record.category === "Feedback")
      .sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp))[0];
    if (!request) return "Not Sent";
    if (request.feedbackResponseReceived && request.starRating) return `Received · ${"★".repeat(request.starRating)} ${request.starRating}/5`;
    return `Sent ${new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short" }).format(new Date(request.timestamp))}`;
  }

  function requestFeedback(booking: Booking) {
    const client = clientForBooking(booking);
    setFeedbackContext({
      clientId: booking.clientId,
      clientName: booking.clientName,
      mobile: booking.clientMobile ?? client?.mobile ?? "",
      staffName: booking.staff,
      site: booking.site,
      appointmentId: booking.id,
      sessionNumber: booking.sessionNumber,
      appointmentLabel: `${formatBookingDate(booking.date)} · ${formatBookingTime(booking.time)}`,
      welfareCheckId: `welfare-${booking.id}`,
      source: "Welfare Check"
    });
  }

  function prepareWelfareSms(booking:Booking) {
    const firstName=booking.clientName.trim().split(/\s+/)[0] || "there";
    setWelfareSmsBookingId(booking.id);
    setWelfareSmsDraft(`Hi ${firstName}, just checking in to see if you're okay. We noticed you missed your appointment. Please reach out if you need further support or would like to arrange another time. Kind regards, Financial Counselling Team.`);
    setContactReviewed(false);
  }
  async function sendWelfareSms() {
    const booking=bookings.find(item=>item.id===welfareSmsBookingId);
    if(!booking || !contactReviewed || !welfareSmsDraft.trim() || smsBusy) return;
    const mobile=booking.clientMobile??clientForBooking(booking)?.mobile??"";
    if(!mobile.trim()) {setNotice("A mobile number is required to prepare this welfare SMS.");return;}
    setSmsBusy(true);
    try {
      await smsService.send({to:mobile,body:welfareSmsDraft,category:"Welfare"});
      const now=new Date().toISOString();
      recordCommunication({
        id:`COM-WEL-${Date.now()}`,clientId:booking.clientId,recipientName:booking.clientName,
        recipientNumber:mobile,channel:"SMS",direction:"Sent",title:"Welfare Check",
        timestamp:now,status:"Sent",staff:booking.staff,relatedAppointment:appointmentLabel(booking),
        appointmentId:booking.id,welfareCheckId:`welfare-${booking.id}`,category:"Welfare",
        source:"Welfare Check",message:welfareSmsDraft
      });
      updateBooking(booking.id,{welfareFollowUp:true,welfareHistory:[
        ...(booking.welfareHistory??[]),{at:now,action:"Welfare SMS recorded",details:"Prototype SMS only — not delivered to a real phone"}
      ]});
      setWelfareSmsBookingId("");
      setActiveTab("Welfare Checks");setSelectedBookingId(booking.id);setDashboardRangeActive(false);
      setNotice(`Demo welfare SMS recorded for ${booking.clientName}. Welfare Check is now active (no real SMS was sent).`);
    }catch(error){setNotice(error instanceof Error?error.message:"Unable to record the welfare check.");}
    finally {setSmsBusy(false);}
  }
  function toggleSafety(booking:Booking) {
    const choice=requestSafetyAction(booking.clientName);
    if(!choice)return;
    try{
      applySafetyAction(booking,choice);
      setNotice(choice==="restrict" ? "Safety flagged and future online booking restricted for "+booking.clientName+"." :
        choice==="flag" ? "Safety flagged for staff only; future online booking remains available." :
        "Safety cleared and safety-based online booking restriction lifted.");
    }catch(error){setNotice(error instanceof Error?error.message:"Unable to update safety.");}
  }
  function recordRebook(reason:string,comments:string){const booking=bookings.find(item=>item.id===rebookId);if(!booking)return;try{updateBooking(booking.id,{rebookReason:reason,rebookComments:comments,welfareHistory:[...(booking.welfareHistory??[]),{at:new Date().toISOString(),action:"Rebook",details:[reason,comments].filter(Boolean).join(" — ")}]});setRebookId("");const client=clientForBooking(booking);navigate("/bookings",{state:{rebookClient:{id:booking.clientId,name:booking.clientName,mobile:booking.clientMobile??client?.mobile??"",email:booking.clientEmail??client?.email},rebookFromBookingId:booking.id,welfareRebookWithinDays:readWelfareAutomationRules().welfareRebookWithinDays}});}catch(error){setNotice(error instanceof Error?error.message:"Unable to record rebooking.");}}

  function changeTab(tab: WelfareTab) {
    setDashboardRangeActive(false);
    setActiveTab(tab);
    setSelectedBookingId("");
    setNotice("");
  }

  function saveBookingChanges(booking: Booking, changes: Partial<Booking>, successMessage: string) {
    try {
      const activity=changes.welfareFollowUp===true?"Welfare started":changes.welfareFollowUp===false?"Welfare closed":changes.safetyConcern===true?"Safety flagged":undefined;
      updateBooking(booking.id, activity ? {...changes,welfareHistory:[...(booking.welfareHistory??[]),{at:new Date().toISOString(),action:activity}]}:changes);
      setNotice(successMessage);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The booking could not be updated.");
    }
  }

  return (
    <section>
      {fromDashboard && <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginBottom:8}}><button type="button" className="secondary-button" onClick={()=>navigate("/")}>Back to Dashboard</button>{dashboardRangeActive && <button type="button" className="secondary-button" onClick={()=>setDashboardRangeActive(false)}>Clear Dashboard date filter</button>}</div>}
      <div className="page-header sms-page-header ces-heading-theme ces-heading--welfare" ref={titleMenuRef} onClick={event=>{
        const target=event.target as HTMLElement;
        if(target.closest(".sms-title-menu,.sms-title-toggle"))return;
        if(target.closest("button,a,input,select,textarea")){setMenuOpen(false);return;}
        setMenuOpen(open=>!open);
      }}>
        <div className="sms-title-wrap">
          <h2><button type="button" className="sms-title-toggle" aria-expanded={menuOpen} aria-controls="welfare-title-options" onClick={()=>setMenuOpen(v=>!v)}>Welfare <span className={menuOpen?"sms-title-chevron open":"sms-title-chevron"} aria-hidden="true"/></button></h2>
          {menuOpen&&<nav className="sms-title-menu" id="welfare-title-options" aria-label="Welfare options"><button type="button" onClick={()=>navigate("/settings?section=Welfare%20Settings&from=welfare")}>Welfare, No Show &amp; Safety Settings</button><button type="button" onClick={()=>{setMenuOpen(false);setShowPageReport(true);}}>Welfare Reports</button></nav>}
          <p>One controlled area for No Show, Welfare Checks and client-level Safety.</p>
          {dashboardRangeActive && <p role="status">Dashboard selection · {dashboardStart==="0000-01-01"?"All dates":dashboardStart+" to "+dashboardEnd}</p>}
        </div>
      </div>
      <div style={{display:"flex",flexWrap:"wrap",gap:10,alignItems:"center",margin:"12px 0 16px"}}>
        <input type="search" aria-label="Search welfare clients" placeholder="Search client name, ID or phone" value={clientQuery} onChange={e=>setClientQuery(e.target.value)} style={{padding:9,minWidth:220,flex:"1 1 220px"}} />
        <label style={{display:"flex",gap:7,alignItems:"center"}}>Filter <select value={filterMode} onChange={e=>setFilterMode(e.target.value as typeof filterMode)}><option>Current tab</option><option>All three</option></select></label>
      </div>

      {showPageReport&&<BookingSectionReport section="Welfare" bookings={visibleBookings} onClose={()=>setShowPageReport(false)} onFullReport={()=>navigate("/reporting?report="+(activeTab==="No Show"?"no-shows":activeTab==="Safety"?"safety":"welfare")+"&from=welfare")}/>}
      <div className="tabs welfare-tabs" role="tablist" aria-label="Welfare and safety views">
        {(["No Show", "Welfare Checks", "Safety"] as const).map((tab) => (
          <button
            key={tab}
            id={`welfare-tab-${tab.toLowerCase().replace(" ", "-")}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            aria-controls="welfare-tab-panel"
            className={`tab ${activeTab === tab ? "active" : ""}`}
            onClick={() => changeTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {notice && <p className="welfare-notice" role="status">{notice}</p>}

      <div className="content-grid wide-left" id="welfare-tab-panel" role="tabpanel" aria-labelledby={`welfare-tab-${activeTab.toLowerCase().replace(" ", "-")}`}>
        <article className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                {filterMode==="All three" ? (
                  <tr><th>Client</th><th>Appointment</th><th>No Show</th><th>Welfare</th><th>Safety</th></tr>
                ) : activeTab === "No Show" ? (
                  <tr><th>Client</th><th>Missed</th><th>Reason</th><th>No Show Count</th><th>Next Action</th></tr>
                ) : activeTab === "Welfare Checks" ? (
                  <tr><th>Client</th><th>Appointment</th><th>Mobile</th><th>Welfare Check</th><th>Next Action</th></tr>
                ) : (
                  <tr><th>Client</th><th>Appointment</th><th>Mobile</th><th>Safety</th><th>Notes</th></tr>
                )}
              </thead>
              <tbody>
                {visibleBookings.map((booking) => {
                  const client = clientForBooking(booking);
                  const activeSafetyConcern = booking.safetyConcern ?? Boolean(client?.safetyFlag);
                  return (
                    <tr key={booking.id} className={selectedBooking?.id === booking.id ? "welfare-selected-row" : ""}>
                      <td>
                        <button type="button" className="welfare-client-select" onClick={() => setSelectedBookingId(booking.id)}>
                          {booking.clientName}
                        </button>
                      </td>
                      <td>{appointmentLabel(booking)}</td>
                      {filterMode==="All three" ? (
                        <>
                          <td>{booking.status==="No Show" ? booking.noShowReason??"No Show" : "—"}</td>
                          <td>{booking.welfareFollowUp ? "Follow-up active" : "—"}</td>
                          <td>{activeSafetyConcern?"Safety flag":"—"}</td>
                        </>
                      ) : activeTab === "No Show" ? (
                        <>
                          <td>{booking.noShowReason??"No response / did not attend"}{booking.noShowComments&&<small style={{display:"block"}}>{booking.noShowComments}</small>}</td>
                          <td>{bookings.filter((item) => item.clientId === booking.clientId && item.status === "No Show").length}</td>
                          <td className="action-cell">
                            <button type="button" onClick={() => prepareWelfareSms(booking)}>Send Welfare SMS</button>
                            <button type="button" aria-pressed={!!(booking.safetyConcern??client?.safetyFlag)} onClick={()=>toggleSafety(booking)}>Safety</button>
                            <button type="button" onClick={()=>setRebookId(booking.id)}>Rebook</button>
                          </td>
                        </>
                      ) : activeTab === "Welfare Checks" ? (
                        <>
                          <td>{booking.clientMobile ?? client?.mobile ?? "Mobile not recorded"}</td>
                          <td>{booking.welfareFollowUp ? "Active" : "Not started"}</td>
                          <td className="action-cell">
                            <button type="button" onClick={()=>setRebookId(booking.id)}>Rebook</button>
                            <button type="button" aria-pressed={!!(booking.safetyConcern??client?.safetyFlag)} onClick={()=>toggleSafety(booking)}>Safety</button>
                            <button type="button" onClick={()=>saveBookingChanges(booking,{welfareFollowUp:false},`Welfare Check closed for ${booking.clientName}.`)}>Close</button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td>{booking.clientMobile ?? client?.mobile ?? "Mobile not recorded"}</td>
                          <td>{activeSafetyConcern ? "Concern recorded" : "No concern"}</td>
                          <td>{booking.safetyComment || "No safety notes recorded"}</td>
                        </>
                      )}
                    </tr>
                  );
                })}
                {visibleBookings.length === 0 && (
                  <tr><td colSpan={5} className="welfare-empty-state">
                    {activeTab === "No Show" ? "No no-show appointments recorded." : activeTab === "Welfare Checks" ? "No welfare checks or no-show cases recorded." : "No safety concerns recorded."}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel welfare-client-panel">
          <p className="eyebrow">{filterMode==="All three" ? "ALL ENGAGEMENT RECORDS" : activeTab === "No Show" ? "NO-SHOW DETAILS" : activeTab === "Welfare Checks" ? "WELFARE CHECKS" : "CLIENT-LEVEL SAFETY"}</p>
          {selectedBooking ? (
            <>
              <h3>{selectedBooking.clientName}</h3>
              <p>{appointmentLabel(selectedBooking)} · {selectedBooking.clientMobile ?? clientForBooking(selectedBooking)?.mobile ?? "Mobile not recorded"}</p>
              <section style={{margin:"12px 0",padding:"10px 0",borderTop:"1px solid var(--border,#dbe3ec)"}}><h4>Engagement history</h4>{(selectedBooking.welfareHistory??[]).length ? <ul>{(selectedBooking.welfareHistory??[]).map((entry,index)=><li key={index}><strong>{entry.action}</strong> · {new Date(entry.at).toLocaleDateString("en-AU")} {entry.details&&<>— {entry.details}</>}</li>)}</ul>:<p>No recorded engagement events yet.</p>}</section>
              {activeTab === "Welfare Checks" && <section style={{margin:"8px 0 14px"}}><h4>Communication record</h4>
                {communications.filter(record=>record.clientId===selectedBooking.clientId||record.appointmentId===selectedBooking.id||record.welfareCheckId===`welfare-${selectedBooking.id}`).length ?
                  <ul>{communications.filter(record=>record.clientId===selectedBooking.clientId||record.appointmentId===selectedBooking.id||record.welfareCheckId===`welfare-${selectedBooking.id}`).sort((a,b)=>b.timestamp.localeCompare(a.timestamp)).map(record=><li key={record.id}><strong>{record.direction} {record.channel}</strong> · {record.category??"General"} · {new Date(record.timestamp).toLocaleDateString("en-AU")} · {record.status}{record.message&&<> — {record.message}</>}</li>)}</ul> :
                  <p>No communication recorded for this client in the demo.</p>}
              </section>}
              {activeTab === "No Show" ? (
                <>
                  <label>
                    No Show reason
                    <select key={selectedBooking.id} value={selectedBooking.noShowReason??"No response / did not attend"} onChange={event=>saveBookingChanges(selectedBooking,{noShowReason:event.target.value},"No Show reason saved.")}>
                      <option>No response / did not attend</option>
                      <option>Client cancelled</option>
                      <option>Client unwell</option>
                      <option>Transport issue</option>
                      <option>Client unavailable</option>
                      <option>Other</option>
                    </select>
                  </label>
                  <label>Optional comments<textarea rows={3} value={selectedBooking.noShowComments??""} onChange={event=>saveBookingChanges(selectedBooking,{noShowComments:event.target.value},"")}/></label>
                  <p className="welfare-detail-line">No-show count: {noShowCount}</p>
                  <div className="welfare-panel-actions">
                    <button type="button" onClick={() => saveBookingChanges(selectedBooking, { status: "Attended", welfareFollowUp: false }, `Attendance corrected for ${selectedBooking.clientName}.`)}>Correct to Attended</button>
                    <button type="button" onClick={() => prepareWelfareSms(selectedBooking)}>Send Welfare SMS</button>
                    <button type="button" aria-pressed={!!(selectedBooking.safetyConcern??clientForBooking(selectedBooking)?.safetyFlag)} onClick={()=>toggleSafety(selectedBooking)}>Safety</button>
                    <button type="button" onClick={()=>setRebookId(selectedBooking.id)}>Rebook</button>
                  </div>
                </>
              ) : activeTab === "Welfare Checks" ? (
                <>
                  <p>{selectedBooking.welfareFollowUp ? "A Welfare Check is active for this client." : "This no-show is available for a Welfare Check."}</p>
                  <p className="welfare-detail-line">Feedback: {feedbackStatus(selectedBooking.id)}</p>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => saveBookingChanges(
                      selectedBooking,
                      { welfareFollowUp: !selectedBooking.welfareFollowUp },
                      selectedBooking.welfareFollowUp ? `Welfare Check closed for ${selectedBooking.clientName}.` : `Welfare Check started for ${selectedBooking.clientName}.`
                    )}
                  >
                    {selectedBooking.welfareFollowUp ? "Close Welfare Check" : "Create Welfare Check"}
                  </button>
                  <div className="welfare-panel-actions">
                    <button type="button" onClick={()=>setRebookId(selectedBooking.id)}>Rebook</button>
                    <button type="button" aria-pressed={!!(selectedBooking.safetyConcern??clientForBooking(selectedBooking)?.safetyFlag)} onClick={()=>toggleSafety(selectedBooking)}>Safety</button>
                  </div>
                  <label>Safety notes
                    <textarea rows={2} value={selectedBooking.safetyComment??""} onChange={event=>saveBookingChanges(selectedBooking,{safetyComment:event.target.value},"")} placeholder="Optional safety notes"/>
                  </label>
                  {feedbackAvailable && <button type="button" onClick={() => requestFeedback(selectedBooking)}>Send Feedback Request</button>}
                </>
              ) : (
                <>
                  <label className="welfare-safety-toggle">
                    <input
                      type="checkbox"
                      checked={selectedBooking.safetyConcern ?? Boolean(clientForBooking(selectedBooking)?.safetyFlag)}
                      onChange={(event) => saveBookingChanges(
                        selectedBooking,
                        { safetyConcern: event.target.checked },
                        event.target.checked ? `Safety concern recorded for ${selectedBooking.clientName}.` : `Safety concern cleared for ${selectedBooking.clientName}.`
                      )}
                    />
                    Safety concern active
                  </label>
                  <label>
                    Safety notes
                    <textarea
                      rows={4}
                      value={selectedBooking.safetyComment ?? ""}
                      onChange={(event) => saveBookingChanges(selectedBooking, { safetyComment: event.target.value }, "")}
                      placeholder="Add relevant safety notes"
                    />
                  </label>
                </>
              )}
            </>
          ) : (
            <p>Select a client record to view details.</p>
          )}
        </article>
      </div>
      {welfareSmsBookingId&&(()=>{
        const booking=bookings.find(item=>item.id===welfareSmsBookingId);
        if(!booking)return null;
        const hasSafetyConcern=booking.safetyConcern??Boolean(clientForBooking(booking)?.safetyFlag);
        return <div className="welfare-sms-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setWelfareSmsBookingId("");}}>
          <section className="panel welfare-sms-dialog" role="dialog" aria-modal="true" aria-labelledby="welfare-sms-heading">
            <h3 id="welfare-sms-heading">Welfare Check · {booking.clientName}</h3>
            <p>SMS preview — {booking.clientMobile??clientForBooking(booking)?.mobile??"No mobile recorded"}</p>
            {hasSafetyConcern&&<p role="alert">Safety concern flagged. Verify safe contact preferences before proceeding.</p>}
            <label>Message<textarea rows={5} value={welfareSmsDraft} onChange={event=>setWelfareSmsDraft(event.target.value)}/></label>
            <label className="welfare-safe-contact"><input type="checkbox" checked={contactReviewed} onChange={event=>setContactReviewed(event.target.checked)}/> I checked consent, mobile number and whether SMS contact is safe.</label>
            <p className="booking-demo-note">Prototype only: this records a simulated SMS; no message is delivered.</p>
            <div className="welfare-panel-actions">
              <button type="button" className="secondary-button" onClick={()=>setWelfareSmsBookingId("")}>Cancel</button>
              <button type="button" className="primary-button" disabled={!contactReviewed||!welfareSmsDraft.trim()||smsBusy} onClick={()=>void sendWelfareSms()}>{smsBusy?"Recording…":"Record Demo SMS & Start Welfare"}</button>
            </div>
          </section>
        </div>;
      })()}
      {rebookId&&<BookingOutcomeDialog mode="Rebook" clientName={bookings.find(item=>item.id===rebookId)?.clientName??"Client"} onClose={()=>setRebookId("")} onSave={recordRebook}/>} 
      {feedbackContext && <FeedbackRequestModal context={feedbackContext} onClose={() => setFeedbackContext(null)} onSent={() => setNotice("Feedback request sent and recorded in Communication Record.")} />}
    </section>
  );
}
