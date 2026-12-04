import {useEffect,useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import {findCoi,makeCoi,readCoi,recordCoiDecision,saveCoi,subscribeCoi,type CoiEntry} from "../../services/coi/coiStore";
import CoiReport from "../../components/CoiReport";
import {useBookings} from "../../hooks/useBookings";
import "./CoiRegister.css";

const empty={clientName:"",mobile:"",dob:"",address:"",reason:""};
export default function CoiRegister(){
 const navigate=useNavigate();
 const existingBookings=useBookings();
 const knownClients=useMemo(()=>[...new Map(existingBookings.map(b=>[b.clientId,{id:b.clientId,name:b.clientName,mobile:b.clientMobile??"",dob:b.clientDob??"",address:b.clientAddress??""}])).values()].sort((a,b)=>a.name.localeCompare(b.name)),[existingBookings]);
 const [entries,setEntries]=useState<CoiEntry[]>(readCoi);
 const [form,setForm]=useState(empty);
 const [crmOpen,setCrmOpen]=useState(false);
 const [crm,setCrm]=useState("");
 const [search,setSearch]=useState("");
 const [message,setMessage]=useState("");
 useEffect(()=>subscribeCoi(()=>setEntries(readCoi())),[]);
 function importCrm(){
  const value=(label:string)=>{const match=crm.match(new RegExp("(?:^|\\n)\\s*"+label+"\\s*[:\\t]\\s*(.+)","im"));return match?.[1]?.trim()??"";};
  const name=value("(?:Client Name|Name|Full Name)");
  setForm(previous=>({...previous,clientName:name||previous.clientName,mobile:value("(?:Mobile|Mobile Number|Phone)")||previous.mobile,dob:value("(?:Date of Birth|DOB)")||previous.dob,address:value("(?:Address|Residential Address|Primary Address Street)")||previous.address}));
  setMessage("CRM fields imported where found. Review the details before saving.");
 }
 function create(event:React.FormEvent){event.preventDefault();
  if(!form.clientName.trim()||!form.mobile.trim()||!form.reason.trim()){setMessage("Client name, mobile and COI reason are required.");return;}
  const existing=findCoi({name:form.clientName,mobile:form.mobile,dob:form.dob,address:form.address});
  if(existing.length&&!window.confirm("A possible active COI already exists for this client. Add another entry?"))return;
  saveCoi([makeCoi({...form,clientName:form.clientName.trim(),mobile:form.mobile.trim(),reason:form.reason.trim()}),...entries]);
  setForm(empty);setCrm("");setMessage("COI recorded as Active. Matching bookings will be flagged.");
 }
 function changeStatus(entry:CoiEntry,action:"Set inactive"|"Reactivate"|"Remove"){
  const detail=window.prompt(action==="Reactivate"?"Reason for reactivation:":action==="Remove"?"Reason for removing this COI (retained as inactive for audit):":"Reason this COI is no longer active:");
  if(!detail?.trim())return;
  recordCoiDecision(entry.id,action,detail.trim());
  setMessage(action==="Remove"?"COI marked inactive; history preserved.":"COI updated with recorded reason.");
 }
 const shown=useMemo(()=>entries.filter(e=>(e.clientName+" "+e.mobile+" "+e.reason+" "+e.status).toLowerCase().includes(search.toLowerCase())),[entries,search]);
 return <section className="coi-page">
  <div className="page-header sms-page-header"><div><h2>Conflict of Interest (COI) Register</h2><p>Record exempt clients, review booking conflicts and retain override/inactivation history.</p></div><button type="button" className="secondary-button" onClick={()=>navigate("/bookings")}>← Bookings</button></div>
  <div className="panel coi-warning"><strong>Demo only:</strong> Use fictional client details. COI records are browser-local, not shared across users or devices. IT must implement secure central checks before any live use.</div>
  <article className="panel coi-form"><h3>Add a COI client</h3><form onSubmit={create}>
   <label className="coi-existing-label">Select an existing booking client (optional)
     <select defaultValue="" onChange={event=>{const chosen=knownClients.find(c=>c.id===event.target.value);if(chosen)setForm(old=>({...old,clientName:chosen.name,mobile:chosen.mobile,dob:chosen.dob,address:chosen.address}));}}>
       <option value="">New client / manual entry</option>
       {knownClients.map(client=><option key={client.id} value={client.id}>{client.name}</option>)}
     </select>
   </label>
   <div className="coi-fields">
    <label>Client name *<input required value={form.clientName} onChange={e=>setForm({...form,clientName:e.target.value})} placeholder="Client name"/></label>
    <label>Mobile number *<input required type="tel" value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})} placeholder="04..."/></label>
    <label>Date of birth (optional)<input type="date" value={form.dob} onChange={e=>setForm({...form,dob:e.target.value})}/></label>
    <label>Address (optional)<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})} placeholder="Manual Australian address"/></label>
   </div>
   <button type="button" className="secondary-button" aria-expanded={crmOpen} onClick={()=>setCrmOpen(!crmOpen)}>CRM Data {crmOpen?"⌃":"⌄"}</button>
   {crmOpen&&<div className="coi-crm"><textarea aria-label="Paste CRM Data" value={crm} onChange={e=>setCrm(e.target.value)} rows={4} placeholder="Paste Name, Mobile, DOB and Address"/><button type="button" className="secondary-button" onClick={importCrm}>Import CRM Data</button></div>}
   <label className="coi-reason">Reason for conflict of interest *<textarea required rows={3} value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})} placeholder="Describe the conflict and why the client must be exempted"/></label>
   <button type="submit" className="primary-button">Add Active COI</button>
  </form>{message&&<p role="status">{message}</p>}</article>
  <article className="panel"><div className="coi-heading"><h3>COI records ({entries.length})</h3><input aria-label="Search COI register" placeholder="Search client, mobile, reason or status" value={search} onChange={e=>setSearch(e.target.value)}/></div>
   {(["Active","Inactive"] as const).map(status=><section key={status} className="coi-list-section"><h4>{status} COI ({shown.filter(e=>e.status===status).length})</h4>
    <div className="coi-table-wrap"><table><thead><tr><th>Client</th><th>Mobile</th><th>DOB</th><th>Address</th><th>Reason</th><th>Updated</th><th>Actions</th></tr></thead><tbody>
     {shown.filter(e=>e.status===status).map(entry=><tr key={entry.id}><td>{entry.clientName}</td><td>{entry.mobile}</td><td>{entry.dob||"—"}</td><td>{entry.address||"—"}</td><td>{entry.reason}{entry.inactiveReason&&<p><strong>Inactive reason:</strong> {entry.inactiveReason}</p>}<details><summary>Decision history ({entry.actionHistory.length})</summary>{entry.actionHistory.map((h,i)=><p key={i}>{h.date.slice(0,10)} · {h.action} · {h.reason}</p>)}</details></td><td>{entry.updatedAt.slice(0,10)}</td><td><div className="coi-actions">{entry.status==="Active"?<><button type="button" onClick={()=>changeStatus(entry,"Set inactive")}>Set inactive</button><button type="button" onClick={()=>{const reason=window.prompt("Record reason for overriding and closing this COI:");if(!reason?.trim())return;recordCoiDecision(entry.id,"Override & inactivate",reason.trim());setMessage("COI overridden and moved to Inactive. Decision history preserved.");}}>Override & inactivate</button><button type="button" onClick={()=>changeStatus(entry,"Remove")}>Remove</button></>:<button type="button" onClick={()=>changeStatus(entry,"Reactivate")}>Reactivate</button>}</div></td></tr>)}
     {!shown.some(e=>e.status===status)&&<tr><td colSpan={7}>No {status.toLowerCase()} COI entries.</td></tr>}
    </tbody></table></div></section>)}
  </article>
  <CoiReport/>
 </section>;
}
