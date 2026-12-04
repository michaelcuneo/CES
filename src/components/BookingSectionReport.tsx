import type { Booking } from "../types";
import { bookingDateKey, formatBookingTime } from "../utils/bookingFormat";

type Section = "Bookings" | "Pending" | "Confirmed" | "Welfare";
type Props = { section:Section; bookings:Booking[]; onClose:()=>void; onFullReport:()=>void };
const activeStatuses = ["Pending","Confirmed","Attended","No Show","Cancelled"];

export default function BookingSectionReport({section,bookings,onClose,onFullReport}:Props) {
  const sorted=[...bookings].sort((a,b)=>(bookingDateKey(a.date)+a.time).localeCompare(bookingDateKey(b.date)+b.time));
  const count=(status:string)=>sorted.filter(booking=>booking.status===status).length;
  const summaries=section==="Pending"
    ? [["Pending",count("Pending")],["Client cancelled",sorted.filter(b=>b.status==="Cancelled"&&b.cancellationSource==="client").length],["Staff cancelled",sorted.filter(b=>b.status==="Cancelled"&&b.cancellationSource==="staff").length],["Reminder recorded",sorted.filter(b=>b.reminderSent).length]]
    : section==="Confirmed"
    ? [["Confirmed",count("Confirmed")],["Attended",count("Attended")],["Reminders recorded",sorted.filter(b=>b.reminderSent).length]]
    : section==="Welfare"
    ? [["No Shows",count("No Show")],["Welfare actions",sorted.filter(b=>b.welfareFollowUp).length],["Safety flags",sorted.filter(b=>b.safetyConcern).length]]
    : [["All records",sorted.length],["Pending",count("Pending")],["Confirmed",count("Confirmed")],["Attended",count("Attended")],["No Shows",count("No Show")],["Cancelled",count("Cancelled")]];
  return <section className="panel section-report-preview" aria-label={section+" report preview"}>
    <div className="panel-heading" style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}>
      <div><h3>{section} report preview</h3><p className="booking-demo-note">Fictional local records · {sorted.length} appointments shown. No information is sent to CDS.</p></div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        <button type="button" className="secondary-button" onClick={onFullReport}>Open full report</button>
        <button type="button" className="secondary-button" onClick={onClose}>Close</button>
      </div>
    </div>
    <div style={{display:"flex",flexWrap:"wrap",gap:10,margin:"12px 0"}}>
      {summaries.map(([label,value])=><div key={label} style={{padding:"9px 12px",border:"1px solid #d6e4ef",background:"#f5f9fc",borderRadius:10,minWidth:113}}>
        <div style={{fontSize:12,color:"#557086"}}>{label}</div><strong style={{fontSize:22}}>{value}</strong>
      </div>)}
    </div>
    <div className="table-wrap" style={{maxHeight:340,overflowY:"auto"}}>
      <table className="report-table">
        <thead><tr><th>Client</th><th>Date &amp; time</th><th>Status</th><th>Reminder</th></tr></thead>
        <tbody>
        {sorted.map(b=><tr key={b.id}><td>{b.clientName}</td><td>{bookingDateKey(b.date)} · {formatBookingTime(b.time)}</td><td>{b.status==="Cancelled"?(b.cancellationSource==="client"?"Client cancelled":"Staff cancelled"):b.status}</td><td>{b.reminderSent?"Recorded":"Not recorded"}</td></tr>)}
        {!sorted.length&&<tr><td colSpan={4}>No appointments for this view.</td></tr>}
        </tbody>
      </table>
    </div>
    <p className="booking-demo-note">Counts use the same appointment records as this page; cancelled appointments do not count as No Shows.</p>
  </section>;
}
