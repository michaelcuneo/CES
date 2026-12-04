import { useMemo, useState } from "react";
import { useBookings } from "../hooks/useBookings";
import { readPortalSettings, readPublishedSlotHistory, type ReleasedSlot } from "../services/bookings/selfBookingStore";
import { bookingDateKey, formatBookingDate, formatBookingTime } from "../utils/bookingFormat";
import type { Booking } from "../types";
import { printReportPdf } from "../utils/printReportPdf";
import AppointmentsPrintReports, { type AppointmentPrintOption } from "./AppointmentsPrintReports";
import BookingSourceComparison from "./BookingSourceComparison";
import { historicalAppointments, getReportCommunications } from "../pages/Reporting/reportingData";
import type { ReportAppointment, AppointmentOutcome } from "../pages/Reporting/reportingData";
import { printSelfBookingBoardReport } from "./selfBookingBoardPrint";
import "./SelfBookingReports.css";

export type SelfBookingReportKind = "engagement" | "slots";
type ReportPeriod = "Day" | "Week" | "Month" | "3 Months" | "6 Months" | "Year" | "Custom";
const isoDate = (date:Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
function boundsFor(period:ReportPeriod,anchor:string,customStart="",customEnd="") {
  if(period==="Custom")return {start:customStart||customEnd||anchor,end:customEnd||customStart||anchor};
  const reference = new Date(anchor+"T12:00:00");
  if (period==="Day") return {start:anchor,end:anchor};
  const start=new Date(reference);
  if(period==="Week")start.setDate(start.getDate()-((start.getDay()+6)%7));
  else if(period==="Month"||period==="3 Months"||period==="6 Months"||period==="Year")start.setDate(1);
  if(period==="3 Months"||period==="6 Months")start.setMonth(start.getMonth()-(period==="3 Months"?2:5));
  if(period==="Year")start.setMonth(0);
  const end=new Date(reference);
  if(period==="Week")end.setTime(start.getTime()),end.setDate(start.getDate()+6);
  else if(period==="Year")end.setMonth(11,31);
  else end.setMonth(reference.getMonth()+1,0);
  return {start:isoDate(start),end:isoDate(end)};
}
const percent = (numerator:number,denominator:number) => denominator ? `${Math.round(numerator/denominator*100)}%` : "—";
function exportCsv(filename:string,rows:Record<string,string|number>[]) {
  if(!rows.length)return;
  const fields=Object.keys(rows[0]);
  const csv=[fields.join(","),...rows.map(row=>fields.map(field=>'"'+String(row[field]??"").replaceAll('"','""')+'"').join(","))].join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download=filename;link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),0);
}
const slotKey = (date:string,time:string) => date+"|"+time;
const outcomeFilters=["Pending","Confirmed","Attended","No Show","Cancelled"] as const;
const engagementViews=["Overview","Pending","Confirmed","Attended","No Show","Client Sessions","Attendance Outcomes"] as const;
type EngagementView=typeof engagementViews[number];
const engagementFilters=["All appointments","First appointment","Repeat appointment"] as const;
const followUpFilters=["All follow-ups","Welfare","Safety","Rebooked"] as const;
const slotViews=["Overview","Open / unbooked","Expired / unbooked","Withdrawn","Unavailable","Unverified release","Client-cancelled bookings"] as const;
type SlotView=typeof slotViews[number];
function Stat({label,value,detail}:{label:string;value:string|number;detail?:string}) {
 return <div className="self-report-stat"><span>{label}</span><strong>{value}</strong>{detail&&<small>{detail}</small>}</div>;
}
export default function SelfBookingReports({kind}:{kind:SelfBookingReportKind}) {
 const bookings=useBookings();
 const [period,setPeriod]=useState<ReportPeriod>("Month");
 const [anchor,setAnchor]=useState(()=>isoDate(new Date()));
 const [customStart,setCustomStart]=useState("");
 const [customEnd,setCustomEnd]=useState("");
 const [engagementView,setEngagementView]=useState<EngagementView>("Overview");
 const [comparison,setComparison]=useState(false);
 const [engagement,setEngagement]=useState<string>("All appointments");
 const [followUp,setFollowUp]=useState<string>("All follow-ups");
 const [staff,setStaff]=useState("All Staff");
 const [slotView,setSlotView]=useState<SlotView>("Overview");
 const [pdfMode,setPdfMode]=useState<"register"|"visual"|"pictograph">("register");
 const [pdfSections,setPdfSections]=useState<Array<"feedback"|"safety"|"journey"|"breakdown"|"register">>(["feedback","safety","journey","breakdown","register"]);
 const [pdfOptionsExpanded,setPdfOptionsExpanded]=useState(true);
 const bounds=useMemo(()=>boundsFor(period,anchor,customStart,customEnd),[period,anchor,customStart,customEnd]);
 const settings=readPortalSettings();
 const allSelfBooked=bookings.filter(item=>item.bookingSource==="Client Self-Booking");
 const staffNames=[...new Set(allSelfBooked.map(item=>item.staff))].sort();
 const inPeriod=(date:string)=>date>=bounds.start && date<=bounds.end;
 // The public demo generates a new client ID on every booking; use a recorded
 // session number or an exact matching client ID/mobile for repeat appointments.
 const sameClient=(a:Booking,b:Booking)=>a.clientId===b.clientId ||
   (!!a.clientMobile && !!b.clientMobile && a.clientMobile.replace(/\D/g,"")===b.clientMobile.replace(/\D/g,""));
 const isRepeat=(item:Booking)=>item.sessionNumber!==undefined
   ? item.sessionNumber>1
   : allSelfBooked.some(other=>other.id!==item.id && sameClient(item,other) &&
       !!item.createdAt && !!other.createdAt && other.createdAt<item.createdAt);
 // A later appointment alone is not evidence of a completed rebooking.
 const hasRebook=(item:Booking)=>!!item.rebookReason ||
   (item.welfareHistory??[]).some(entry=>/^(Rebook|Rebook completed|Book next)/i.test(entry.action));
 const hasWelfare=(item:Booking)=>!!item.welfareFollowUp || (item.welfareHistory??[]).some(entry=>/welfare/i.test(entry.action));
 const hasSafety=(item:Booking)=>!!item.safetyConcern;
 const population=allSelfBooked.filter(item=>inPeriod(bookingDateKey(item.date)) && (staff==="All Staff"||item.staff===staff));
 const engagementDetailPopulation=population.filter(item=>
   (engagement==="All appointments"||(engagement==="Repeat appointment" ? isRepeat(item):!isRepeat(item))) &&
   (followUp==="All follow-ups"||(followUp==="Welfare"?hasWelfare(item):followUp==="Safety"?hasSafety(item):hasRebook(item)))
 );
 const engagementRows=engagementDetailPopulation.filter(item=>
   engagementView==="Overview"||engagementView==="Client Sessions" ? true
   :engagementView==="Attendance Outcomes" ? ["Attended","No Show","Cancelled"].includes(item.status)
   :engagementView==="No Show" ? ["No Show","Cancelled"].includes(item.status)
   :item.status===engagementView
 );
 const today=isoDate(new Date());
 // Reporting-only classification: the booking records remain untouched.
 const engagementOutcome=(item:Booking):"Attended"|"No Show"|null=>{
   if(item.status==="Attended")return "Attended";
   if(item.status==="No Show"||item.status==="Cancelled")return "No Show";
   if(bookingDateKey(item.date)>=today)return null;
   if(item.status==="Pending")return "No Show";
   if(item.status==="Confirmed")return "Attended";
   return null;
 };
 const completed=population.filter(item=>engagementOutcome(item)!==null);
 const attended=completed.filter(item=>engagementOutcome(item)==="Attended").length;
 const noShows=completed.filter(item=>engagementOutcome(item)==="No Show").length;
 const eligible=completed.length;
 const totalClients=new Set(population.map(item=>item.clientId)).size;
 const pendingOpen=population.filter(item=>engagementOutcome(item)===null&&item.status==="Pending").length;
 const confirmedOpen=population.filter(item=>engagementOutcome(item)===null&&item.status==="Confirmed").length;
 const welfareTotal=population.filter(hasWelfare).length;
 const safetyTotal=population.filter(hasSafety).length;
 const rebookTotal=population.filter(hasRebook).length;

 // A published release is a history EVENT, not a booking. Re-publishing the same
 // date/time creates another event; only one event can be associated with a booking.
 const released=settings.released;
 const retainedKeys=new Set(released.map(slot=>slotKey(slot.date,slot.time)));
 const history=readPublishedSlotHistory();
 const allReleases=history.map((slot,index)=>({...slot,releaseKey:slot.id+"-"+index}));
 const bookingAssociation=new Map<string,string>();
 for(const booking of allSelfBooked){
   const date=bookingDateKey(booking.date);
   const candidates=allReleases.filter(slot=>slotKey(slot.date,slot.time)===slotKey(date,booking.time)
     && (!booking.createdAt || slot.publishedAt.startsWith("Legacy") || slot.publishedAt<=booking.createdAt));
   const ordered=[...candidates].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
   const chosen=ordered.find(slot=>!Array.from(bookingAssociation.values()).includes(slot.releaseKey));
   if(chosen)bookingAssociation.set(booking.id,chosen.releaseKey);
 }
 const releasesInPeriod=allReleases.filter(slot=>inPeriod(slot.date));
 const slotPopulation=releasesInPeriod.map(slot=>{
   const booking=allSelfBooked.find(item=>bookingAssociation.get(item.id)===slot.releaseKey);
   const retained=retainedKeys.has(slotKey(slot.date,slot.time))&&!slot.withdrawnAt;
   const conflict=bookings.some(item=>bookingDateKey(item.date)===slot.date && ["Pending","Confirmed","Attended"].includes(item.status)
     && item.id!==booking?.id && (()=>{const start=Number(slot.time.slice(0,2))*60+Number(slot.time.slice(3));const other=Number(item.time.slice(0,2))*60+Number(item.time.slice(3));return start<other+(item.durationMinutes??60)&&other<start+90;})());
   const status=booking?"Self-booked":slot.withdrawnAt?"Withdrawn":conflict?"Unavailable":slot.date<today?"Expired / unbooked":"Open / unbooked";
   return {slot,booking,status,retained,verified:true};
 });
 // Pre-tracking self-booked appointments may not have an associated release history.
 // Show them for auditability, but never count them as verified published slots.
 const inferred=allSelfBooked.filter(item=>inPeriod(bookingDateKey(item.date))&&!bookingAssociation.has(item.id)).map(item=>({
   slot:{id:"unverified-"+item.id,date:bookingDateKey(item.date),time:item.time,publishedAt:"Unknown",releaseKey:"unverified-"+item.id},
   booking:item,status:"Unverified release",retained:false,verified:false
 }));
 const slotPopulationAll=[...slotPopulation,...inferred];
 const slotEntries=slotPopulationAll
   .filter(item=>slotView==="Overview"?true:
     slotView==="Withdrawn"?Boolean("withdrawnAt" in item.slot && item.slot.withdrawnAt):
     slotView==="Client-cancelled bookings"?Boolean(item.booking?.status==="Cancelled"&&item.booking.cancellationSource==="client"):
     item.status===slotView)
   .sort((a,b)=>(a.slot.date+a.slot.time).localeCompare(b.slot.date+b.slot.time));
 const countedSlotRows=slotPopulationAll.filter(item=>item.verified);
 const publishedCount=countedSlotRows.length;
 const bookedReleases=countedSlotRows.filter(item=>!!item.booking).length;
 const withdrawnReleases=countedSlotRows.filter(item=>"withdrawnAt" in item.slot && Boolean(item.slot.withdrawnAt)).length;
 const clientCancelled=population.filter(item=>item.status==="Cancelled"&&item.cancellationSource==="client").length;
 const portalClientNames=new Map(allSelfBooked.map(item=>[item.clientId,item.clientName] as const));
 const toReportAppointment=(item:Booking):ReportAppointment=>({
   id:item.id,clientId:item.clientId,date:bookingDateKey(item.date),time:item.time,
   staff:item.staff,site:item.site,session:item.sessionNumber??1,
   outcome:(item.status==="Cancelled"?(item.cancellationSource==="staff"?"Service Cancelled":"Client Cancelled"):item.status) as AppointmentOutcome,
   bookingSource:item.bookingSource,reason:item.noShowReason,comments:item.noShowComments
 });
 const portalAllRows=population.map(toReportAppointment);
 const portalClientIds=new Set(population.map(item=>item.clientId));
 const portalFeedback=getReportCommunications().filter(item=>
   item.clientId&&portalClientIds.has(item.clientId)&&item.category==="Feedback"&&inPeriod(item.timestamp.slice(0,10))
 );
 const comparisonAllRows=[...historicalAppointments,...bookings.map(toReportAppointment)].filter(item=>inPeriod(item.date)&&(staff==="All Staff"||item.staff===staff));
 const portalDetailedRows=engagementRows.map(toReportAppointment);
 const portalPrintExtras:AppointmentPrintOption[]=[
   ...(pdfSections.includes("feedback")?["Feedback" as const]:[]),
   ...(pdfSections.includes("safety")?["Safety" as const]:[]),
   ...(pdfSections.includes("journey")?["Client sessions" as const]:[])
 ];
 const engagementExport=engagementRows.map(item=>({
   Date:bookingDateKey(item.date),Time:item.time,Client:item.clientName,Staff:item.staff,Site:item.site,
   Outcome:item.status,Appointment:isRepeat(item)?"Repeat":"First",
   Welfare:hasWelfare(item)?"Yes":"No",Safety:hasSafety(item)?"Yes":"No",Rebooked:hasRebook(item)?"Yes":"No"
 }));
 const slotExport=slotEntries.map(({slot,status,booking,retained,verified})=>({
   Date:slot.date,Time:slot.time,"Release Status":status,
   "Client used slot":booking?"Yes":"No",
   "Published record verified":verified?"Yes":"No",
   "Published at":slot.publishedAt,"Withdrawn at":"withdrawnAt" in slot?(slot.withdrawnAt??""):"",
   "In current released list":retained?"Yes":"No"
 }));
 const boardSiteValues=[...new Set(bookings.filter(item=>item.bookingSource==="Client Self-Booking"&&item.date>=bounds.start&&item.date<=bounds.end&&(staff==="All Staff"||item.staff===staff)).map(item=>item.site).filter(Boolean))];
 const boardSite=boardSiteValues.length===1?boardSiteValues[0]:"All sites";
 const exportBoardPdf=()=>{
   const periodText=`${formatBookingDate(bounds.start)} – ${formatBookingDate(bounds.end)}`;
   const selection=kind==="engagement"
     ?`Details — View: ${engagementView}; engagement: ${engagement}; follow-up: ${followUp}`
     :`Slot register: ${slotView}`;
   if(kind==="engagement"){
     printSelfBookingBoardReport({
       title:"Self-Booking · Client Engagement",period:periodText,site:boardSite,staff,
       scope:`Self-booked appointments in the selected period · Staff: ${staff}. Detail filters do not change executive totals.`,
       headline:population.length
         ?`${population.length} portal bookings were recorded, of which ${attended} were classified as attended and ${noShows} as no shows.`
         :"No self-booked appointments were recorded for the selected period and staff.",
       // Match the five immutable Appointments & Attendance executive measures.
       // Only finalised self-bookings form appointment totals and attendance rate.
       metrics:[
         {label:"Total appointments",value:eligible,description:"Finalised self-booked appointments"},
         {label:"Total clients",value:new Set(completed.map(item=>item.clientId)).size,description:"Distinct client records with finalised bookings"},
         {label:"Attended",value:attended},
         {label:"No shows",value:noShows},
         {label:"Attendance rate",value:percent(attended,eligible),description:"Attended ÷ finalised appointments"}
       ],
       engagementOverview:true,
       breakdown:[
         {label:"Attended",count:attended},{label:"No Show",count:noShows},
         {label:"Awaiting outcome",count:pendingOpen+confirmedOpen}
       ],
       journey:[
         {label:"Portal bookings",count:population.length,note:"Evidence of self-booking channel use"},
         {label:"Finalised appointments",count:eligible,note:"Attended and no-show outcomes"},
         {label:"Attended",count:attended,note:"Includes elapsed confirmed bookings provisionally"},
         {label:"Welfare follow-ups",count:welfareTotal,note:"Follow-up indicators may overlap outcomes"},
         {label:"Rebookings",count:rebookTotal,note:"Explicitly recorded rebooking actions"}
       ],
       rows:engagementRows.map(item=>({
         date:bookingDateKey(item.date),
         outcome:item.status+(engagementOutcome(item)&&engagementOutcome(item)!==item.status?" (report: "+engagementOutcome(item)+")":""),
         session:isRepeat(item)?"Repeat":"First",
         welfare:hasWelfare(item)?"Yes":"No",rebooked:hasRebook(item)?"Yes":"No"
       })),
       insights:[
         `Attendance rate: ${percent(attended,eligible)} of ${eligible} finalised appointments; no comparison with staff-booked appointments is implied.`,
         `${pendingOpen+confirmedOpen} current or future bookings are awaiting outcomes; elapsed bookings are provisionally classified for reporting.`,
         `${welfareTotal} welfare and ${rebookTotal} rebooking indicators are recorded; these may overlap attendance outcomes.`
       ],
       method:"Scheduled appointment dates define the period. Elapsed confirmed bookings are provisionally attended; elapsed pending, cancelled and no-show bookings count as No Shows without altering operational records. Client records use stored IDs, which may overstate distinct people. This prototype does not demonstrate that self-booking caused an improvement in attendance.",
       selected:selection,mode:pdfMode,sections:pdfSections.filter((section): section is "breakdown"|"journey"|"register" => section === "breakdown" || section === "journey" || section === "register")
     });
   }else{
     const notUsed=publishedCount-bookedReleases;
     printSelfBookingBoardReport({
       title:"Self-Booking · Slot Availability & Usage",period:periodText,site:boardSite,staff,
       scope:"Current single-user prototype workspace: verified 90-minute portal slots in the selected dates. Production requires authenticated-user ownership.",
       headline:"Slot release capacity and client use; attendance outcomes are reported separately.",
       metrics:[
         {label:"FC availability offered",value:publishedCount,description:"Verified slot releases"},
         {label:"Slots used",value:bookedReleases,description:"Linked client self-bookings"},
         {label:"Slots not used",value:notUsed,description:"Releases without linked bookings"},
         {label:"Take-up rate",value:percent(bookedReleases,publishedCount),description:"Used ÷ released"}
       ],
       extras:[
         {label:"FC-withdrawn slots",value:withdrawnReleases,description:"Single-user demo; individual withdrawal actor not logged"},
         {label:"Client-cancelled portal bookings",value:clientCancelled,description:"Booking outcomes, not extra releases"}
       ],
       breakdown:[
         {label:"Used",count:bookedReleases},
         {label:"Not used",count:notUsed}
       ],
       journey:[],
       rows:slotEntries.map(({slot,status,booking})=>({
         date:slot.date+" · "+slot.time,
         outcome:booking?"Used":"Not used",
         session:status
       })),
       insights:[
         "Withdrawn and expired slots are not additional releases: they are states of released slots.",
         "Client cancellations are booking events, not additional release events.",
         "This one-user demo treats slot activity as the current FC's activity. The history does not yet record individual actor IDs; production must bind every release and withdrawal to the authenticated account."
       ],
       method:"This one-user prototype treats the workspace as the current financial counsellor's slot availability. It does not yet enforce individual data ownership or store actor IDs; production must use authenticated user IDs. Each publication is one release event; republishing creates a new event. Take-up is linked self-bookings divided by verified releases. Unverified historical releases are excluded.",
       selected:selection,mode:pdfMode,sections:pdfMode==="register"?["register"]:["breakdown","register"],slotUsage:true
     });
   }
 };
 return <section className="self-report">
   <p className="self-report-intro">{kind==="engagement"
     ?"Only appointments originally created through the Self-Booking Portal. Attendance rates exclude future and unresolved bookings."
      :"Measures how many 90-minute slots were made available through self-booking and how many were taken by clients. Earlier untracked releases are excluded."}</p>
   {kind==="slots"&&<div className="report-view-compact" role="group" aria-label="Self-booking slot usage views">
     <button type="button" className={slotView==="Overview"?"active":""} aria-pressed={slotView==="Overview"} onClick={()=>setSlotView("Overview")}>Overview</button>
     <label className={"report-view-more"+(slotView!=="Overview"?" active":"")}>
       <span>{slotView==="Overview"?"More ▾":slotView+" ▾"}</span>
       <select aria-label="More slot registers" value={slotView==="Overview"?"":slotView} onChange={event=>setSlotView(event.target.value as SlotView)}>
         <option value="" disabled>More registers</option>
         {slotViews.filter(view=>view!=="Overview").map(view=><option key={view} value={view}>{view}</option>)}
       </select>
     </label>
   </div>}
   {kind==="engagement"&&<div className="report-view-compact" role="group" aria-label="Self-booking engagement report views">
     <button type="button" className={engagementView==="Overview"&&!comparison?"active":""} aria-pressed={engagementView==="Overview"&&!comparison}
       onClick={()=>{setEngagementView("Overview");setComparison(false);}}>Overview</button>
     <button type="button" className={comparison?"active":""} aria-pressed={comparison}
       onClick={()=>{setEngagementView("Overview");setComparison(true);}}>Comparison</button>
     <label className={"report-view-more"+(engagementView!=="Overview"?" active":"")}>
       <span>{engagementView==="Overview"?"More ▾":engagementView+" ▾"}</span>
       <select aria-label="More self-booking registers" value={engagementView==="Overview"?"":engagementView}
         onChange={event=>{setEngagementView(event.target.value as EngagementView);setComparison(false);}}>
         <option value="" disabled>More registers</option>
         {engagementViews.filter(view=>view!=="Overview").map(view=><option key={view} value={view}>{view}</option>)}
       </select>
     </label>
   </div>}
   <div className="self-report-controls">
     <label>Period<select value={period} onChange={event=>setPeriod(event.target.value as ReportPeriod)}><option>Day</option><option>Week</option><option>Month</option>{kind==="engagement"&&<><option>3 Months</option><option>6 Months</option><option>Year</option><option>Custom</option></>}</select></label>
     {period==="Custom"?<><label>Start date<input type="date" value={customStart} onChange={event=>setCustomStart(event.target.value)}/></label><label>End date<input type="date" value={customEnd} onChange={event=>setCustomEnd(event.target.value)}/></label></>:<label>Reference date<input type="date" value={anchor} onChange={event=>setAnchor(event.target.value||isoDate(new Date()))}/></label>}
     {kind==="engagement"&&<label>Staff<select value={staff} onChange={event=>setStaff(event.target.value)}><option>All Staff</option>{staffNames.map(name=><option key={name}>{name}</option>)}</select></label>}
     {kind==="engagement"?<>
       <label>Engagement detail<select value={engagement} onChange={event=>setEngagement(event.target.value)}>{engagementFilters.map(value=><option key={value}>{value}</option>)}</select></label>
       <label>Follow-up detail<select value={followUp} onChange={event=>setFollowUp(event.target.value)}>{followUpFilters.map(value=><option key={value}>{value}</option>)}</select></label>
     </>:null}
   </div>
   <p className="self-report-range">{formatBookingDate(bounds.start)} – {formatBookingDate(bounds.end)} · Scheduled appointment dates · {kind==="engagement" ? engagementView : slotView}</p>
   <div className="self-report-export-bar">
     <span>{kind==="slots"?(slotView==="Overview"?"Executive overview: verified releases and client use.":"Detail register: "+slotView):engagementView!=="Overview"?"Print the selected self-booking register; recorded statuses remain unchanged.":"Executive summary covers the full selected period and staff; detail filters do not affect headline figures."}</span>
     {(kind==="slots"||engagementView==="Overview")&&<label>PDF format <select value={pdfMode} onChange={event=>setPdfMode(event.target.value as "register"|"visual"|"pictograph")}>
       <option value="register">Detailed Register (Tables)</option>
       <option value="visual">Visual Summary (Charts)</option>
       <option value="pictograph">Pictograph Summary</option>
     </select></label>}
     <button type="button" className="self-report-pdf" onClick={kind==="engagement"?()=>printReportPdf(comparison ? ".reporting-page .self-report .booking-comparison-print.appointments-print" : ".reporting-page .self-report-appointments-print > .appointments-print"):exportBoardPdf}> <span aria-hidden="true">▣</span> Print Selected Report · PDF</button>
   </div>
   {kind==="engagement"&&engagementView==="Overview"&&!comparison&&<details className="self-report-pdf-details" open={pdfOptionsExpanded} onToggle={event=>setPdfOptionsExpanded(event.currentTarget.open)}>
     <summary>{kind==="engagement"?"Additional PDF sections (choose any)":"Additional PDF sections (select multiple)"}</summary>
     <div className="self-report-pdf-options">
       {([["feedback","Feedback"],["safety","Safety"],["journey","Client sessions"]] as const).map(([value,label])=>(
         <label key={value}><input type="checkbox" checked={pdfSections.includes(value)}
           onChange={event=>setPdfSections(previous=>event.target.checked?[...previous,value]:previous.filter(item=>item!==value))}/>
           {label}</label>
       ))}
       <p>The executive summary is always included. Deselecting an option only removes that supporting section.</p>
     </div>
   </details>}
   {kind==="engagement"&&!comparison&&<div className="self-report-appointments-print"><AppointmentsPrintReports
     mode={pdfMode} view={engagementView} period={`${formatBookingDate(bounds.start)} – ${formatBookingDate(bounds.end)}`}
     site="Self-Booking Portal" staff={staff} sessionFilter="All Sessions"
     allRows={portalAllRows} displayedRows={portalDetailedRows}
     selectedOptions={portalPrintExtras} clientName={id=>portalClientNames.get(id)??"Unknown client"}
     feedbackSummary={{sent:portalFeedback.filter(item=>item.direction==="Sent").length,responses:portalFeedback.filter(item=>Boolean(item.starRating)).length}}
     safetySummary={{flagged:new Set(population.filter(hasSafety).map(item=>item.clientId)).size}}
     reportVariant="self-booking"/>
   </div>}
   {kind==="engagement"&&comparison&&<BookingSourceComparison rows={comparisonAllRows}
     period={`${formatBookingDate(bounds.start)} – ${formatBookingDate(bounds.end)}`} site="All Sites" staff={staff}
     mode={pdfMode} clientName={id=>bookings.find(item=>item.clientId===id)?.clientName??"Unknown client"}/>}
   {kind==="engagement"&&!comparison?<>
     {engagementView==="Overview"&&<>
     <div className="self-report-summary">
       <strong>{eligible} finalised self-booked appointments · {attended} attended · {noShows} no shows</strong>
       <span>Executive figures cover all self-booked appointments for the selected period and staff, regardless of the detailed filters. {eligible} finalised outcomes; {pendingOpen+confirmedOpen} bookings awaiting outcomes.</span>
     </div>
     <div className="self-report-stats self-report-executive-stats">
       <Stat label="Total appointments" value={eligible} detail="Finalised self-booked appointments"/>
       <Stat label="Total clients" value={new Set(completed.map(item=>item.clientId)).size} detail="Client records with finalised appointments"/>
       <Stat label="Attended" value={attended}/>
       <Stat label="No shows" value={noShows}/>
       <Stat label="Attendance rate" value={percent(attended,eligible)} detail="Attended ÷ finalised appointments"/>
     </div>
     <details className="self-report-engagement-extra">
       <summary>Additional self-booking engagement measures</summary>
       <div className="self-report-stats">
         <Stat label="Portal bookings recorded" value={population.length}/>
         <Stat label="Awaiting outcome" value={pendingOpen+confirmedOpen}/>
         <Stat label="Welfare follow-ups" value={welfareTotal}/>
         <Stat label="Safety flags" value={safetyTotal}/>
         <Stat label="Rebookings" value={rebookTotal}/>
         <Stat label="Client records (all bookings)" value={totalClients}/>
       </div>
     </details>
     <section className="self-report-chart" aria-label="Self-booking attendance outcomes">
       <h3>Appointment outcome breakdown</h3>
       <p>Counts by appointment status. Welfare and safety are separate follow-up flags and may overlap.</p>
       {outcomeFilters.map(status=>{
         const count=engagementRows.filter(item=>item.status===status).length;
         return <div className="self-report-chart-row" key={status}>
           <span>{status}</span><div className="track"><div className="fill" style={{width:`${engagementRows.length?count/engagementRows.length*100:0}%`}}/></div><strong>{count}</strong>
         </div>;
       })}
     </section>
     </>}
     {engagementView!=="Overview"&&<div className="self-report-summary"><strong>{engagementView}: {engagementRows.length} recorded appointment{engagementRows.length===1?"":"s"}</strong><span>This is a separate operational register. It shows recorded booking statuses; the Overview executive summary remains unaffected.</span></div>}
     {engagementView==="Client Sessions"&&<div className="self-report-stats">{[1,2,3].map(number=><Stat key={number} label={number===3?"Session 3+":"Session "+number} value={engagementRows.filter(item=>number===3?(item.sessionNumber??1)>=3:(item.sessionNumber??1)===number).length}/>)}</div>}
     {engagementView==="Attendance Outcomes"&&<div className="self-report-stats"><Stat label="Attended" value={engagementRows.filter(item=>item.status==="Attended").length}/><Stat label="No shows / cancellations" value={engagementRows.filter(item=>item.status==="No Show"||item.status==="Cancelled").length}/></div>}
     <div className="self-report-table-heading"><h3>{engagementView==="Overview"?"All self-booked appointment activity":engagementView+" — self-booked appointments"}</h3><button type="button" onClick={()=>exportCsv("self-booking-engagement.csv",engagementExport)} disabled={!engagementExport.length}>Export CSV</button></div>
     <div className="table-wrap"><table className="self-report-table"><thead><tr><th>Date</th><th>Time</th><th>Client</th><th>Staff</th><th>Site</th><th>Session</th><th>Booked Via</th><th>Status</th><th>Reason / comments</th></tr></thead>
       <tbody>{engagementRows.map(item=><tr key={item.id}><td>{formatBookingDate(item.date)}</td><td>{formatBookingTime(item.time)}</td><td>{item.clientName}</td><td>{item.staff}</td><td>{item.site}</td><td>Session {item.sessionNumber??1}</td><td>Self-Booking Portal</td><td>{item.status==="Cancelled"?"No Show (cancelled)":item.status}</td><td>{item.noShowComments??item.noShowReason??item.rebookComments??"—"}</td></tr>)}
       {!engagementRows.length&&<tr><td colSpan={9}>No self-booked appointments match this view and its detail filters.</td></tr>}</tbody></table></div>
     <p className="self-report-footnote">Each tab has its own separate register and PDF. Overview uses all self-booked appointments for the selected period and staff; detail filters apply to records only. Pending and Confirmed registers preserve recorded statuses.</p>
   </>:<>
     {slotView==="Overview"?<>
       <article className="self-slot-overview">
         <h3>Executive summary · Self-booking slot availability</h3>
         <p>Availability offered by the service and taken through the client portal. Counts reflect verified releases only.</p>
         <table className="self-slot-overview-table"><tbody>
           <tr><th>FC availability · slots released</th><td>{publishedCount}</td><th>Slots used</th><td>{bookedReleases}</td></tr>
           <tr><th>Slots not used</th><td>{publishedCount-bookedReleases}</td><th>Take-up rate</th><td>{percent(bookedReleases,publishedCount)}</td></tr>
         </tbody></table>
         <h4>Selected additional information</h4>
         <table className="self-slot-overview-table"><tbody>
           <tr><th>FC-withdrawn slots</th><td>{withdrawnReleases}</td><th>Client-cancelled portal bookings</th><td>{clientCancelled}</td></tr>
         </tbody></table>
         <p className="self-report-footnote">This single-user demo attributes slot activity to the current workspace. Production must lock slot history to the authenticated FC. Client cancellations are booking events; unused includes open and expired slots.</p>
       </article>
     </>:<>
       <div className="self-report-table-heading">
         <h3>{slotView} · Slot register</h3>
         <button type="button" onClick={()=>exportCsv("self-booking-slots-"+slotView.toLowerCase().replaceAll(/[^a-z0-9]+/g,"-")+".csv",slotExport)} disabled={!slotExport.length}>Export CSV</button>
       </div>
       <div className="table-wrap"><table className="self-report-table">
         <thead><tr><th>Date</th><th>Time</th><th>Used by client</th><th>Slot state</th><th>Verified</th></tr></thead>
         <tbody>{slotEntries.map(({slot,status,booking,verified})=><tr key={slot.releaseKey}>
           <td>{formatBookingDate(slot.date)}</td><td>{formatBookingTime(slot.time)}</td>
           <td>{booking?"Yes":"No"}</td><td>{status}</td><td>{verified?"Yes":"No"}</td>
         </tr>)}
         {!slotEntries.length&&<tr><td colSpan={5}>No slot release records match this register.</td></tr>}</tbody>
       </table></div>
       <p className="self-report-footnote">These are release-history details, not additional capacity. Withdrawn slots can also have a linked booking. Historical unverified bookings are excluded from headline take-up.</p>
     </>}
   </>}
 </section>;
}
