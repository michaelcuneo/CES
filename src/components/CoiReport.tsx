import {useEffect,useMemo,useState} from "react";
import {readCoi,subscribeCoi,type CoiEntry} from "../services/coi/coiStore";
import OperationalRegisterPrint from "./OperationalRegisterPrint";
import "../pages/Bookings/CoiRegister.css";
type Props={embed?:boolean;periodStart?:string;periodEnd?:string;periodLabel?:string};
const today=()=>new Date().toISOString().slice(0,10);
const asRow=(entry:CoiEntry)=>({
 "Client name":entry.clientName,
 "Mobile":entry.mobile,
 "Date of birth":entry.dob||"—",
 "Address":entry.address||"—",
 "COI Reason":entry.reason,
 "Recorded":entry.createdAt.slice(0,10),
 "Updated":entry.updatedAt.slice(0,10),
 "Status":entry.status,
 "Inactive reason":entry.inactiveReason||"—",
 "Override count":entry.actionHistory.filter(h=>h.action==="Override for booking").length
});
export default function CoiReport({embed=false,periodStart,periodEnd,periodLabel}:Props){
 const [entries,setEntries]=useState(readCoi);
 const [from,setFrom]=useState(()=>today().slice(0,7)+"-01");
 const [to,setTo]=useState(today);
 const [query,setQuery]=useState("");
 useEffect(()=>subscribeCoi(()=>setEntries(readCoi())),[]);
 const start=periodStart||from,end=periodEnd||to;
 const scoped=useMemo(()=>entries.filter(entry=>{
  // Activity in period includes creation, status changes and documented booking overrides.
  const inPeriod=(date:string)=>date.slice(0,10)>=start&&date.slice(0,10)<=end;
  return (inPeriod(entry.createdAt)||entry.actionHistory.some(h=>inPeriod(h.date)))&&
   (!query.trim()||(entry.clientName+" "+entry.mobile+" "+entry.reason+" "+entry.status).toLowerCase().includes(query.toLowerCase()));
 }),[entries,start,end,query]);
 const active=scoped.filter(e=>e.status==="Active"),inactive=scoped.filter(e=>e.status==="Inactive");
 const rows=scoped.map(asRow);
 const registers=[
  {title:"Active COI Register",description:"Active conflicts that require booking review.",rows:active.map(asRow)},
  {title:"Inactive COI Register",description:"Includes reason for override, closure or removal. Previous decisions are preserved in the source register.",rows:inactive.map(asRow)}
 ];
 return <article className="panel coi-report-area">
  <h3>Conflict of Interest (COI) Report</h3>
  <p>Active and inactive COI records created or changed within the reporting period. Status is current at the time of reporting; the audit register retains every decision.</p>
  {!embed&&<div className="coi-report-filters"><label>From <input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To <input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label></div>}
  <label className="coi-search">Search client <input placeholder="Client, mobile or reason" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <div className="coi-report-kpis"><div><strong>{scoped.length}</strong><span>Total COI</span></div><div><strong>{active.length}</strong><span>Active COI</span></div><div><strong>{inactive.length}</strong><span>Inactive COI</span></div></div>
  <OperationalRegisterPrint
   title="Conflict of Interest Register" period={periodLabel||`${start} – ${end}`}
   description="Client conflicts recorded or updated in the period, split into Active and Inactive client registers. All overrides require a reason and are retained in the COI audit record."
   disclaimer="Prototype-only browser-local records. No production access control, cross-device matching or secure audit storage has been implemented."
   rows={rows} breakdown={[{label:"Active COI",value:active.length},{label:"Inactive COI",value:inactive.length}]}
   executive={[
    {label:"COI Records",value:scoped.length,target:"Active COI Register"},
    {label:"Active COI",value:active.length,target:"Active COI Register",tone:"warning"},
    {label:"Inactive COI",value:inactive.length,target:"Inactive COI Register",tone:"success"}
   ]}
   registers={registers}
  />
  <div className="coi-table-wrap"><table><thead><tr><th>Client</th><th>Reason</th><th>Status</th><th>Inactive reason</th></tr></thead><tbody>{scoped.map(entry=><tr key={entry.id}><td>{entry.clientName}</td><td>{entry.reason}</td><td>{entry.status}</td><td>{entry.inactiveReason||"—"}</td></tr>)}{!scoped.length&&<tr><td colSpan={4}>No COI activity in this reporting period.</td></tr>}</tbody></table></div>
 </article>;
}
