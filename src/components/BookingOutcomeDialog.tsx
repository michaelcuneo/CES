import { useState } from "react";
export type BookingOutcome = "No Show" | "Rebook";
const reasons = ["Client rebooked appointment","No response / did not attend","Client cancelled","Client unwell","Transport issue","Client unavailable","Appointment rescheduled","Client requested another time","Other"];
export default function BookingOutcomeDialog({ mode, clientName, onClose, onSave }: {mode:BookingOutcome;clientName:string;onClose:()=>void;onSave:(reason:string,comments:string)=>void}) {
 const [reason,setReason]=useState(mode==="Rebook"?"Client rebooked appointment":"No response / did not attend");
 const [comments,setComments]=useState("");
 return <div className="booking-calendar-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}}>
 <section className="panel" role="dialog" aria-modal="true" aria-label={mode+" reason"} style={{width:"min(460px,94vw)",padding:22,margin:"auto",display:"grid",gap:14}}>
 <h3 style={{margin:0}}>{mode} — {clientName}</h3>
 <p style={{margin:0}}>Record why this action is being taken. Comments are optional and will be included in the client's welfare and reporting history.</p>
 <label style={{display:"grid",gap:5}}>Reason<select value={reason} onChange={event=>setReason(event.target.value)}>{reasons.map(r=><option key={r}>{r}</option>)}</select></label>
 <label style={{display:"grid",gap:5}}>Comments (optional)<textarea rows={4} value={comments} onChange={event=>setComments(event.target.value)} placeholder="Add relevant context..." /></label>
 <div style={{display:"flex",justifyContent:"flex-end",gap:8}}><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="button" className="primary-button" onClick={()=>onSave(reason,comments)}>Continue</button></div>
 </section></div>;
}