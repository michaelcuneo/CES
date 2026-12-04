import { Fragment } from "react";
import type { ReportAppointment } from "../pages/Reporting/reportingData";

export type AppointmentPrintOption = "Feedback" | "Safety" | "Client sessions";
export const defaultAppointmentPrintOptions: AppointmentPrintOption[] = ["Feedback", "Safety", "Client sessions"];
export const appointmentPrintOptions: AppointmentPrintOption[] = ["Feedback", "Safety", "Client sessions"];
export type AppointmentPrintMode = "register" | "visual" | "pictograph";

type Props = {
  mode: AppointmentPrintMode;
  view: string;
  period: string;
  site: string;
  staff: string;
  sessionFilter: string;
  allRows: ReportAppointment[];
  displayedRows: ReportAppointment[];
  selectedOptions: AppointmentPrintOption[];
  clientName: (id: string) => string;
  reportVariant?: "appointments" | "self-booking";
  feedbackSummary?: {sent:number;responses:number};
  safetySummary?: {flagged:number};
};

type Outcome = "Attended" | "No Show";
const outcomeOrder: Outcome[] = ["Attended", "No Show"];
const outcomeName: Record<Outcome,string> = {"Attended":"Attended","No Show":"No shows"};
const colour: Record<Outcome,string> = {"Attended":"#287a53","No Show":"#b77929"};
const todayKey=()=>{const today=new Date();return `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;};
// This is a reporting-only projection: it never alters an appointment's stored status.
// Dates before today are treated as elapsed; same-day and upcoming bookings remain open.
export function finalisedReportOutcome(row:ReportAppointment,asOf:string):Outcome|null {
  if(row.outcome==="Attended")return "Attended";
  if(row.outcome==="No Show"||row.outcome==="Client Cancelled"||row.outcome==="Service Cancelled")return "No Show";
  if(row.date>=asOf)return null;
  if(row.outcome==="Pending")return "No Show";
  if(row.outcome==="Confirmed")return "Attended";
  return null;
}
export const isReportNoShow=(row:ReportAppointment)=>row.outcome==="No Show"||row.outcome==="Client Cancelled"||row.outcome==="Service Cancelled";
const formatDate=(value:string)=>new Date(value+"T12:00:00").toLocaleDateString("en-AU",{day:"numeric",month:"short",year:"numeric"});
const formatMonth=(value:string)=>new Date(value+"-01T12:00:00").toLocaleDateString("en-AU",{month:"short",year:"numeric"});
const pct=(number:number,total:number)=>total?Math.round(number/total*100)+"%":"—";
const cancellationNote=(row:ReportAppointment)=>row.comments||row.reason||(row.outcome==="Client Cancelled"?"Client cancelled (notice not specified)":row.outcome==="Service Cancelled"?"Service cancelled (reason not specified)":"—");

export default function AppointmentsPrintReports({mode,view,period,site,staff,sessionFilter,allRows,displayedRows,selectedOptions,clientName,reportVariant="appointments",feedbackSummary,safetySummary}:Props){
  const portalOnly=reportVariant==="self-booking";
  const reportName=portalOnly?"Self-Booking Client Engagement":"Appointments & Attendance";
  const selected=(option:AppointmentPrintOption)=>selectedOptions.includes(option);
  const asOf=todayKey();
  const finalised=allRows.filter(row=>finalisedReportOutcome(row,asOf)!==null);
  const awaiting=allRows.filter(row=>finalisedReportOutcome(row,asOf)===null);
  const attended=finalised.filter(row=>finalisedReportOutcome(row,asOf)==="Attended").length;
  const missed=finalised.filter(row=>finalisedReportOutcome(row,asOf)==="No Show").length;
  const eligible=attended+missed;
  const totalClients=new Set(finalised.map(row=>row.clientId)).size;
  const headline=[
    {label:"Total appointments",value:eligible,id:"all",tone:""},
    {label:"Total clients",value:totalClients,id:"all",tone:""},
    {label:"Attended",value:attended,id:"attended",tone:"attended"},
    {label:"No shows",value:missed,id:"no-shows",tone:"no-show"},
    {label:"Attendance rate",value:pct(attended,eligible),id:"attendance",tone:"attended"}
  ];
  const extras=[
    {option:"Feedback" as const,label:"Feedback responses",value:feedbackSummary?.responses??0,id:"feedback"},
    {option:"Safety" as const,label:"Clients with safety flags",value:safetySummary?.flagged??0,id:"safety"},
    {option:"Client sessions" as const,label:"Client sessions",value:"See below",id:"sessions"}
  ].filter(item=>selected(item.option));
  const list=[...displayedRows].filter(row=>finalisedReportOutcome(row,asOf)!==null).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
  const groups=outcomeOrder.map(outcome=>({
    outcome, rows:list.filter(row=>finalisedReportOutcome(row,asOf)===outcome)
  })).filter(group=>group.rows.length>0);
  const monthly=new Map<string,{attended:number;missed:number}>();
  finalised.forEach(row=>{
    const month=row.date.slice(0,7);
    const counts=monthly.get(month)??{attended:0,missed:0};
    if(finalisedReportOutcome(row,asOf)==="Attended")counts.attended++;
    else counts.missed++;
    monthly.set(month,counts);
  });
  const months=[...monthly].sort((a,b)=>a[0].localeCompare(b[0]));
  const maxMonth=Math.max(1,...months.map(([,n])=>n.attended+n.missed));
  const counts:Record<Outcome,number>={Attended:attended,"No Show":missed};
  const maxOutcome=Math.max(1,...outcomeOrder.map(status=>counts[status]));
  const showSite=site==="All Sites";
  const showStaff=staff==="All Staff";
  const scope=`Reporting Period: ${period} · Site: ${site} · Staff: ${staff} · ${sessionFilter}${portalOnly?" · Booking source: Client Self-Booking":""}`;

  const renderSummary=()=> <section className="appointments-print-summary" id="ap-summary">
    <h2>Executive summary</h2>
    <p>Finalised appointment outcomes for the selected filters; optional sections do not affect these totals.</p>
    {mode==="register"?
      <table className="appointments-print-summary-table appointments-print-headline-table"><tbody>
        {Array.from({length:Math.ceil(headline.length/2)},(_,index)=><tr key={index}>
          {headline.slice(index*2,index*2+2).map(item=><Fragment key={item.label}>
            <th className={item.tone}><a href={`#ap-${item.id}`}>{item.label} ↗</a></th>
            <td className="appointments-summary-value">{item.value}</td>
          </Fragment>)}
          {index*2+1>=headline.length&&<><th className="appointments-summary-empty"/><td className="appointments-summary-empty"/></>}
        </tr>)}
      </tbody></table>
      :<div className="appointments-print-metrics">
        {headline.map(item=><a className={`appointments-print-metric ${item.tone}`} key={item.label} href={`#ap-${item.id}`}><span>{item.label} ↗</span><strong>{item.value}</strong></a>)}
      </div>}
    {extras.length>0&&<div className="appointments-print-extra">
      <h3>Selected additional information</h3>
      <table className="appointments-print-summary-table appointments-print-extras-table"><tbody>
        {Array.from({length:Math.ceil(extras.length/2)},(_,index)=><tr key={index}>
          {extras.slice(index*2,index*2+2).map(item=><Fragment key={item.option}>
            <th><a href={`#ap-${item.id}`}>{item.label} ↗</a></th>
            <td className="appointments-summary-value"><a href={`#ap-${item.id}`}>{item.value}</a></td>
          </Fragment>)}
          {index*2+1>=extras.length&&<><th className="appointments-summary-empty"/><td className="appointments-summary-empty"/></>}
        </tr>)}
      </tbody></table>
    </div>}
    <p className="appointments-print-note" id="ap-attendance">Attendance rate = attended ÷ total finalised appointments. No Shows include cancellations and elapsed Pending bookings. Elapsed Confirmed bookings are provisionally counted as Attended. {awaiting.length>0?`${awaiting.length} current or future booking(s) excluded.`:""}</p>
  </section>;

  const renderRows=(rows:ReportAppointment[],includeComments:boolean)=><table className="appointments-print-register-table">
    <thead><tr><th>Date</th><th>Time</th><th>Client</th><th>Session</th><th>Booked via</th>{showStaff&&<th>Staff</th>}{showSite&&<th>Site</th>}<th>Outcome</th>{includeComments&&<th>Reason / comments</th>}</tr></thead>
    <tbody>{rows.map(row=><tr key={row.id}>
      <td>{formatDate(row.date)}</td><td>{row.time}</td><td>{clientName(row.clientId)}</td>
      <td>Session {row.session>=3?"3+":row.session}</td>
      <td>{row.bookingSource==="Client Self-Booking"?"Self-booking":row.bookingSource??"Staff / not recorded"}</td>
      {showStaff&&<td>{row.staff}</td>}{showSite&&<td>{row.site}</td>}<td>{finalisedReportOutcome(row,asOf)??row.outcome}{row.outcome==="Client Cancelled"?" (client cancelled)":row.outcome==="Service Cancelled"?" (service cancelled)":row.outcome==="Pending"?" (elapsed pending)":row.outcome==="Confirmed"?" (assumed attended)":""}</td>
      {includeComments&&<td>{cancellationNote(row)}</td>}
    </tr>)}</tbody>
  </table>;

  const renderOptional=()=> <section className="appointments-print-optional">
    {selected("Feedback")&&<section id="ap-feedback">
      <h2>Client feedback</h2>
      <p>{feedbackSummary?.sent??0} feedback requests recorded, with {feedbackSummary?.responses??0} responses in the selected reporting scope.</p>
      <p>See the separate Communication & Feedback report for the detailed feedback register.</p>
    </section>}
    {selected("Client sessions")&&<section id="ap-sessions">
      <h2>Client sessions</h2>
      <p>Counts reflect finalised appointments by recorded session number, not distinct clients.</p>
      {[
        {label:"Session 1",count:finalised.filter(row=>row.session===1).length},
        {label:"Session 2",count:finalised.filter(row=>row.session===2).length},
        {label:"Session 3+",count:finalised.filter(row=>row.session>=3).length}
      ].map(item=><div className="appointments-print-bar-row" key={item.label}>
        <span>{item.label}</span><div className="appointments-print-rail"><div style={{width:`${item.count/Math.max(1,...[1,2,3].map(n=>finalised.filter(row=>n===3?row.session>=3:row.session===n).length))*100}%`,background:"#447eaa"}}/></div><strong>{item.count}</strong>
      </div>)}
    </section>}
    {selected("Safety")&&<section id="ap-safety">
      <h2>Safety flags</h2>
      <p>{safetySummary?.flagged??0} client records with safety flags in the selected reporting scope.</p>
      <p>See the separate Safety Report for flag reasons, restrictions and recorded incident-report indicators. Sensitive notes are excluded.</p>
    </section>}
  </section>;

  // Each non-Overview tab prints its own operational register, not the board summary.
  if(view!=="Overview"){
    const rows=[...displayedRows].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
    const uniqueClients=new Set(rows.map(row=>row.clientId)).size;
    return <div className="appointments-print appointments-print-individual" aria-label={view+" individual appointment register"}>
      <header className="appointments-print-header">
        <p>CLIENT ENGAGEMENT SYSTEM / {reportName.toUpperCase()}</p>
        <h1>{view} — Detailed Register</h1>
        <div className="appointments-print-meta"><span><strong>Appointments:</strong> {rows.length}</span><span><strong>Total clients:</strong> {uniqueClients}</span></div>
        <p className="appointments-print-scope">{scope}</p>
        <p className="appointments-print-explain">This register lists appointments for the selected {view.toLowerCase()} view. It reflects their recorded booking statuses, not the automatic outcome assumptions used by the monthly Overview. Counselling notes, financial information and case plans are excluded.</p>
      </header>
      {view==="Client Sessions"&&<section className="appointments-print-individual-sessions">
        <h2>Client sessions by appointment number</h2>
        {[
          {label:"Session 1",count:rows.filter(row=>row.session===1).length},
          {label:"Session 2",count:rows.filter(row=>row.session===2).length},
          {label:"Session 3+",count:rows.filter(row=>row.session>=3).length}
        ].map(item=><p key={item.label}><strong>{item.label}:</strong> {item.count} appointments</p>)}
      </section>}
      <section className="appointments-print-individual-table">
        <h2>{view} records</h2>
        <table className="appointments-print-register-table">
          <thead><tr><th>Date</th><th>Time</th><th>Client</th><th>Session</th><th>Booked via</th>{showStaff&&<th>Staff</th>}{showSite&&<th>Site</th>}<th>Recorded status</th><th>Reason / comments</th></tr></thead>
          <tbody>{rows.map(row=><tr key={row.id}>
            <td>{formatDate(row.date)}</td><td>{row.time}</td><td>{clientName(row.clientId)}</td><td>Session {row.session}</td>
            <td>{row.bookingSource==="Client Self-Booking"?"Self-booking":row.bookingSource??"Staff / not recorded"}</td>
            {showStaff&&<td>{row.staff}</td>}{showSite&&<td>{row.site}</td>}<td>{row.outcome}</td><td>{cancellationNote(row)}</td>
          </tr>)}</tbody>
        </table>
        {!rows.length&&<p>No appointment records match the selected filters.</p>}
      </section>
      <footer>Prototype report · Recorded booking statuses shown without automatic classification · No counselling notes or financial records.</footer>
    </div>;
  }

  return <div className={`appointments-print appointments-print-${mode}`} aria-label={`Appointments and attendance ${mode} report`}>
    <div className="appointments-print-first-page">
    <header className="appointments-print-header">
      <p>CLIENT ENGAGEMENT SYSTEM / {reportName.toUpperCase()}</p>
      <h1>{reportName} — {mode==="register"?"Detailed Register":mode==="visual"?"Visual Summary":"Pictograph Summary"}</h1>
      <div className="appointments-print-meta"><span><strong>View:</strong> {view}</span><span><strong>Finalised appointments:</strong> {eligible}</span><span><strong>Total clients (finalised):</strong> {totalClients}</span></div>
      <p className="appointments-print-scope">{scope}</p>
      <p className="appointments-print-explain">{portalOnly?"This report summarises financial counselling appointments booked through the client self-booking portal, including attendance and no-shows for the selected period.":"This report summarises financial counselling appointments, client attendance and no-shows for the selected period."}</p>
    </header>
    {renderSummary()}
    <div className="appointments-print-page-note">Executive summary · Finalised appointments = Attended + No Shows · Additional pages contain the supporting detail.</div>
    </div>
    {mode==="register"?
      <section className="appointments-print-register">
        <h2 id="ap-all">{view==="Overview"?"Appointment register by outcome":view+" — appointment register"}</h2>
        <p>Records are grouped by the report outcome; earlier appointment dates appear first. Automatically classified outcomes are labelled in the register.</p>
        {groups.map(({outcome,rows})=><section className={`appointments-print-group appointments-print-group-${outcome.toLowerCase().replaceAll(" ","-")}`} key={outcome}
          id={outcome==="Attended"?"ap-attended":outcome==="No Show"?"ap-no-shows":undefined}>
          <h3>{outcomeName[outcome]} ({rows.length})</h3>
          {renderRows(rows,true)}
        </section>)}
        {list.length===0&&<p>No appointments match these filters.</p>}
        {renderOptional()}
      </section>
      :mode==="visual"?
      <>
        <section id="ap-all" className="appointments-print-chart">
          <h2>Attendance outcomes over time</h2>
          <p>Attended appointments and no shows (including client and service cancellations), by month.</p>
          <div className="appointments-print-legend"><span><i style={{background:colour.Attended}}/> Attended</span><span><i style={{background:colour["No Show"]}}/> No shows</span></div>
          {months.length?<div className="appointments-print-trend">
            {months.map(([month,n])=><div className="appointments-print-trend-item" key={month}>
              <strong>{n.attended+n.missed}</strong>
              <div className="appointments-print-trend-stack">{n.attended>0&&<span style={{height:`${n.attended/maxMonth*100}%`,background:colour.Attended}}/>}{n.missed>0&&<span style={{height:`${n.missed/maxMonth*100}%`,background:colour["No Show"]}}/>}</div>
              <small>{formatMonth(month)}</small>
            </div>)}
          </div>:<p>No completed attendance outcomes.</p>}
        </section>
        <section className="appointments-print-chart" id="ap-attended">
          <h2>Appointment status breakdown</h2>
          {outcomeOrder.filter(outcome=>counts[outcome]>0).map(outcome=><div key={outcome} className="appointments-print-bar-row" id={outcome==="No Show"?"ap-no-shows":undefined}>
            <span>{outcomeName[outcome]}</span>
            <div className="appointments-print-rail"><div style={{width:`${counts[outcome]/maxOutcome*100}%`,background:colour[outcome]}}/></div><strong>{counts[outcome]}</strong>
          </div>)}
        </section>
        {renderOptional()}
      </>
      :<>
        <section className="appointments-print-pictograph" id="ap-all">
          <h2>Appointment outcomes at a glance</h2>
          <p>Each filled square represents one appointment. Outlined squares complete each row of five.</p>
          {outcomeOrder.filter(outcome=>counts[outcome]>0).map(outcome=><div className="appointments-print-picto-row" key={outcome} id={outcome==="No Show"?"ap-no-shows":outcome==="Attended"?"ap-attended":undefined}>
            <div className="appointments-print-picto-title"><strong>{outcomeName[outcome]}</strong><span>{counts[outcome]}</span></div>
            <div className="appointments-print-picto-icons">{Array.from({length:Math.ceil(counts[outcome]/5)*5},(_,i)=><i key={i} className={i<counts[outcome]?"filled":""} style={i<counts[outcome]?{background:colour[outcome]}:undefined}/>)}</div>
          </div>)}
        </section>
        <section className="appointments-print-pictograph">
          <h2>Attendance proportion</h2>
          <p>Of the {eligible} finalised appointments, {attended} were attended and {missed} were no shows (including cancellations).</p>
          <div className="appointments-print-picto-proportion">{Array.from({length:eligible},(_,i)=><i key={i} style={{background:i<attended?colour.Attended:colour["No Show"]}}/>)}</div>
        </section>
        {renderOptional()}
      </>}
    <footer>Prototype report · Total clients counts each individual once · Client and service cancellations are counted within no shows in this report only; original booking statuses are retained · Reporting excludes case notes, financial information and case plans.</footer>
  </div>;
}
