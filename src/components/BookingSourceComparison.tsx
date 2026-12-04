import type { ReportAppointment } from "../pages/Reporting/reportingData";
import { finalisedReportOutcome, type AppointmentPrintMode } from "./AppointmentsPrintReports";
import "./BookingSourceComparison.css";

type Props = {
 rows: ReportAppointment[];
 period: string;
 site: string;
 staff: string;
 mode: AppointmentPrintMode;
 clientName: (clientId:string)=>string;
};
type Summary = {label:string;records:ReportAppointment[];finalised:ReportAppointment[];attended:number;missed:number;clients:number;rate:number|null};
const formatDate=(date:string)=>new Date(date+"T12:00:00").toLocaleDateString("en-AU",{day:"numeric",month:"short",year:"numeric"});
const percentage=(value:number|null)=>value===null?"—":Math.round(value*100)+"%";
const sourceLabel=(row:ReportAppointment)=>row.bookingSource==="Client Self-Booking"?"Self-booked":"Other / source not recorded";

export default function BookingSourceComparison({rows,period,site,staff,mode,clientName}:Props){
 const today=new Date();
 const asOf=[today.getFullYear(),String(today.getMonth()+1).padStart(2,"0"),String(today.getDate()).padStart(2,"0")].join("-");
 const group=(label:string,records:ReportAppointment[]):Summary=>{
   const finalised=records.filter(row=>finalisedReportOutcome(row,asOf)!==null);
   const attended=finalised.filter(row=>finalisedReportOutcome(row,asOf)==="Attended").length;
   const missed=finalised.length-attended;
   return {label,records,finalised,attended,missed,clients:new Set(finalised.map(row=>row.clientId)).size,
     rate:finalised.length?attended/finalised.length:null};
 };
 const portal=group("Self-booked",rows.filter(row=>row.bookingSource==="Client Self-Booking"));
 const other=group("Other / source not recorded",rows.filter(row=>row.bookingSource!=="Client Self-Booking"));
 const groups=[portal,other];
 const total=group("All appointments",rows);
 const delta=portal.rate===null||other.rate===null?null:(portal.rate-other.rate)*100;
 const portalShare=total.finalised.length?Math.round(portal.finalised.length/total.finalised.length*100):null;
 const comparisons=[
   {label:"Total appointments",values:groups.map(g=>g.finalised.length)},
   {label:"Total clients",values:groups.map(g=>g.clients)},
   {label:"Attended",values:groups.map(g=>g.attended)},
   {label:"No shows",values:groups.map(g=>g.missed)},
   {label:"Attendance rate",values:groups.map(g=>percentage(g.rate))}
 ];
 const outcomes=[
   {label:"Attended",key:"attended" as const},
   {label:"No shows",key:"missed" as const}
 ];
 const printRegister=(group:Summary)=><section className="booking-comparison-register" key={group.label}>
   <h3>{group.label} — {group.finalised.length} appointments</h3>
   <table className="booking-comparison-compact-table"><thead><tr><th>Date</th><th>Client</th><th>Outcome</th></tr></thead>
     <tbody>{group.finalised.map(row=><tr key={row.id}>
       <td>{formatDate(row.date)}</td><td>{clientName(row.clientId)}</td>
       <td>{finalisedReportOutcome(row,asOf)}{row.outcome==="Confirmed"?" (assumed)":row.outcome==="Pending"?" (elapsed)":row.outcome==="Client Cancelled"||row.outcome==="Service Cancelled"?" (cancelled)":""}</td>
     </tr>)}</tbody>
   </table>
   {!group.finalised.length&&<p>No finalised appointments.</p>}
 </section>;
 return <div className={`booking-comparison booking-comparison-${mode}`}>
   <div className="booking-comparison-screen">
     <h3>Booking source comparison</h3>
     <p>The same period and outcome rules are applied to both groups. This compares recorded self-bookings with all other appointments (including appointments with no recorded booking source).</p>
     <div className="booking-comparison-screen-metrics">
       {groups.map(g=><div key={g.label}><strong>{g.label}</strong><span>{g.finalised.length} finalised appointments</span><b>{percentage(g.rate)} attendance</b><small>{g.attended} attended · {g.missed} no shows</small></div>)}
     </div>
     <p>{delta===null?"Attendance-rate difference unavailable until both groups have finalised appointments.":`Self-booking attendance is ${Math.abs(Math.round(delta))} percentage points ${delta>0?"higher":delta<0?"lower":"different by 0 points"} than the other group.`} These are descriptive results, not evidence that booking method caused a change in attendance.</p>
   </div>
   <div className="booking-comparison-print appointments-print">
     <div className="appointments-print-first-page">
       <header className="appointments-print-header">
         <p>CLIENT ENGAGEMENT SYSTEM / BOOKING SOURCE COMPARISON</p>
         <h1>Booking Source Comparison — {mode==="register"?"Detailed Register":mode==="visual"?"Visual Summary":"Pictograph Summary"}</h1>
         <div className="appointments-print-meta"><span><strong>View:</strong> Comparison</span><span><strong>Finalised appointments:</strong> {total.finalised.length}</span><span><strong>Total clients:</strong> {total.clients}</span></div>
         <p className="appointments-print-scope">Reporting Period: {period} · Site: {site} · Staff: {staff}</p>
         <p className="appointments-print-explain">This report compares self-booked appointments with other appointments using the same reporting period and finalised-outcome rules.</p>
       </header>
       <section className="appointments-print-summary">
         <h2>Comparison overview</h2>
         <p>Each column uses the same five measurements as Appointments &amp; Attendance. Figures cover the complete selected period and scope.</p>
         <table className="appointments-print-summary-table booking-comparison-headline"><thead><tr><th>Measure</th><th>Self-booked</th><th>Other / source not recorded</th></tr></thead>
           <tbody>{comparisons.map(item=><tr key={item.label}><th>{item.label}</th><td>{item.values[0]}</td><td>{item.values[1]}</td></tr>)}</tbody>
         </table>
         <p className="appointments-print-note"><strong>Portal share:</strong> {portalShare===null?"—":portalShare+"%"} of all finalised appointments in this reporting scope were self-booked.</p>
         <p className="appointments-print-note">Attendance-rate difference: {delta===null?"not available":`${Math.abs(Math.round(delta))} percentage points ${delta>0?"higher for self-booked":delta<0?"lower for self-booked":"(equal)"}`}. A difference does not establish that the portal caused it.</p>
         <p className="appointments-print-note">Total appointments means finalised appointments (attended + no shows). Elapsed Confirmed bookings are provisionally attended; elapsed Pending and cancellations count as no shows. Unfinalised bookings are excluded.</p>
       </section>
       <div className="appointments-print-page-note">Comparison overview · Same measurement definitions for both groups · Supporting detail follows.</div>
     </div>
     {mode==="register"? <section className="appointments-print-register">
       <h2>Appointment register by booking source</h2>
       <p>These records preserve booking sources and distinguish provisional reporting outcomes.</p>
       <div className="booking-comparison-side-by-side">{groups.map(printRegister)}</div>
     </section>:mode==="visual"?<section className="appointments-print-chart">
       <h2>Attendance outcomes by booking source</h2>
       <p>Compare counts and attendance rates. Different group sizes should be considered when interpreting results.</p>
       {outcomes.map(o=><div className="booking-comparison-visual-row" key={o.label}><h3>{o.label}</h3>
         <div className="booking-comparison-visual-pair">{groups.map(g=><div className="appointments-print-bar-row" key={g.label}><span>{g.label}</span><div className="appointments-print-rail"><div style={{width:`${g[o.key]/Math.max(1,portal.finalised.length,other.finalised.length)*100}%`,background:g.label==="Self-booked"?"#176e9b":"#b66b39"}}/></div><strong>{g[o.key]}</strong></div>)}</div>
       </div>)}
       <h2>Attendance rates</h2>
       <div className="booking-comparison-visual-pair">{groups.map(g=><div className="appointments-print-bar-row" key={g.label}><span>{g.label}</span><div className="appointments-print-rail"><div style={{width:`${(g.rate??0)*100}%`,background:g.label==="Self-booked"?"#176e9b":"#b66b39"}}/></div><strong>{percentage(g.rate)}</strong></div>)}</div>
     </section>:<section className="appointments-print-pictograph">
       <h2>Attendance comparison at a glance</h2>
       <p>Each filled square represents one finalised appointment. Blue = self-booked; orange = other appointments. Outlined squares complete each row of five.</p>
       <div className="booking-comparison-picto-pair">{groups.map(g=><div key={g.label} className="booking-comparison-picto-group"><h3>{g.label} ({g.finalised.length})</h3>
         {outcomes.map(o=><div className="appointments-print-picto-row" key={o.label}>
           <div className="appointments-print-picto-title"><strong>{o.label}</strong><span>{g[o.key]}</span></div>
           <div className="appointments-print-picto-icons">{Array.from({length:Math.ceil(g[o.key]/5)*5},(_,i)=><i key={i} className={i<g[o.key]?"filled":""} style={i<g[o.key]?{background:g.label==="Self-booked"?"#176e9b":"#b66b39"}:undefined}/>)}</div>
         </div>)}
       </div>)}</div>
     </section>}
     <footer>Prototype reporting · Booking source attribution may be incomplete · Client populations can overlap across sources · This comparison shows association, not causation. No case notes or financial information are included.</footer>
   </div>
 </div>;
}
