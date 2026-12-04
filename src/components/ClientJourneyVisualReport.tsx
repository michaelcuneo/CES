export type JourneyVisualEvent = {
  id: string;
  date: string;
  title: string;
  detail: string;
  category: "Appointments" | "Rebook" | "Communication" | "No Show" | "Welfare" | "Safety" | "Feedback";
};

type Activity = JourneyVisualEvent["category"];
type VisualProps = {
  clientName: string;
  periodLabel: string;
  scopeSite?:string;
  scopeStaff?:string;
  includedCategories?: Activity[];
  events: JourneyVisualEvent[];
  appointmentCounts: { attended: number; missed: number; rebook: number };
  welfareCases: number;
  safety: { active: boolean; recorded: number };
  feedback: { latestRating?: number; responses: number; positive: number; sessions: number };
};

const palette: Record<Activity,string> = {
  Appointments:"#338168", Rebook:"#7856af", Communication:"#367ca9",
  "No Show":"#d28a2c", Welfare:"#55927b", Safety:"#c34e50", Feedback:"#bd913e"
};
const dateLabel=(s:string)=>new Date(s+"T12:00:00").toLocaleDateString("en-AU",{month:"short",year:"numeric"});

export default function ClientJourneyVisualReport({clientName,periodLabel,events,appointmentCounts,welfareCases,safety,feedback,includedCategories,scopeSite,scopeStaff}:VisualProps) {
  const includes=(category:Activity)=>!includedCategories||includedCategories.includes(category);
  // Retain the complete filtered client/period data for executive totals.
  // PDF category checkboxes only control the charts and detailed activity below.
  const omittedCategories=(Object.keys(palette) as Activity[]).filter(category=>!includes(category));
  const details=events.filter(e=>includes(e.category));
  const attended=details.filter(e=>e.category==="Appointments"&&e.title==="Session Attended");
  const missed=details.filter(e=>e.category==="No Show");
  const rebook=details.filter(e=>e.category==="Rebook");
  const timeEvents=[...attended,...missed,...rebook];
  const completedAppointments=appointmentCounts.attended+appointmentCounts.missed;
  const percentage=(value:number,total:number)=>total>0?Math.round(value/total*100):0;
  // All these activity rates use the same denominator: completed appointment outcomes.
  // Welfare is a follow-up case count, never the number of generated timeline events.
  const breakdown=[
    {category:"Appointments" as const,label:"Attended",count:appointmentCounts.attended,rate:percentage(appointmentCounts.attended,completedAppointments)},
    {category:"No Show" as const,label:"No shows",count:appointmentCounts.missed,rate:percentage(appointmentCounts.missed,completedAppointments)},
    {category:"Rebook" as const,label:"Rebookings",count:appointmentCounts.rebook,rate:percentage(appointmentCounts.rebook,completedAppointments)},
    {category:"Welfare" as const,label:"Welfare follow-ups",count:welfareCases,rate:percentage(welfareCases,completedAppointments)}
  ].filter(item=>item.count>0&&includes(item.category));
  const feedbackCoverage=percentage(feedback.positive,feedback.sessions);
  const monthKeys=[...new Set(timeEvents.map(e=>e.date.slice(0,7)))].sort();
  const firstMonth=monthKeys[0],lastMonth=monthKeys[monthKeys.length-1];
  const monthsBetween=firstMonth&&lastMonth?
    (Number(lastMonth.slice(0,4))-Number(firstMonth.slice(0,4)))*12+Number(lastMonth.slice(5,7))-Number(firstMonth.slice(5,7)):0;
  const bucketType: "month"|"quarter"|"year"=monthsBetween>36?"year":monthsBetween>12?"quarter":"month";
  const keyFor=(date:string)=>{
    const year=date.slice(0,4);
    const month=Number(date.slice(5,7));
    return bucketType==="year"?year:bucketType==="quarter"?`${year}-Q${Math.ceil(month/3)}`:date.slice(0,7);
  };
  const bucketNames=(key:string)=>bucketType==="month"?dateLabel(key+"-01"):bucketType==="quarter"?key.replace("-"," "):key;
  const grouped=new Map<string,Record<"Appointments"|"No Show"|"Rebook",number>>();
  timeEvents.forEach(e=>{
    const key=keyFor(e.date);
    const value=grouped.get(key)??{Appointments:0,"No Show":0,Rebook:0};
    const metric = e.category as "Appointments" | "No Show" | "Rebook";
    value[metric] = value[metric] + 1;
    grouped.set(key,value);
  });
  const buckets=[...grouped.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
  const maxBucket=Math.max(1,...buckets.map(([,value])=>value.Appointments+value["No Show"]+value.Rebook));
  const latest=details.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  const hasData=events.length>0;
  return <section className="cjv-report" aria-label="Client Journey Visual Summary">
    <header className="cjv-header">
      <div className="cjv-kicker">CLIENT ENGAGEMENT SYSTEM / VISUAL REPORT</div>
      <h1>Client Journey Visual Summary</h1>
      <div className="cjv-meta"><strong>{clientName}</strong><span><strong>Reporting Period:</strong> {periodLabel}</span><span>Site: {scopeSite??"All sites"} · Staff: {scopeStaff??"All staff"}</span><span>{events.length} recorded activities</span></div>
      <p>At-a-glance overview of recorded contact and appointment engagement. This report describes activity, not clinical or financial outcomes.</p>
    </header>
    {!hasData?<div className="cjv-empty">No recorded activity matches the selected period.</div>:<>
      <section className="cjv-summary" aria-labelledby="cjv-summary-title">
        <h2 id="cjv-summary-title">Executive summary</h2>
        <p>All figures reflect the selected client and period, regardless of which supporting PDF categories are included.</p>
        {omittedCategories.length>0&&<p>Supporting detail excluded from this PDF: {omittedCategories.join(", ")}. Executive figures remain unchanged.</p>}
        <div className="cjv-quick-stats">
          <div><span>Attended</span><strong>{appointmentCounts.attended}</strong></div>
          <div><span>No shows</span><strong>{appointmentCounts.missed}</strong></div>
          <div><span>Rebooking events</span><strong>{appointmentCounts.rebook}</strong></div>
          <div><span>Welfare follow-ups</span><strong>{welfareCases}</strong></div>
          <div className="cjv-safety-stat"><span>Safety concerns</span><strong>{safety.recorded}</strong><small>{safety.recorded?(safety.active?"Open":"Closed"):"None recorded"}</small></div>
          <div><span>Feedback</span><strong>{feedback.latestRating===undefined?"None recorded":`${feedback.latestRating}/5`}</strong></div>
          <div><span>Communication events</span><strong>{events.filter(e=>e.category==="Communication").length}</strong></div>
        </div>
        <p className="cjv-chart-note">{completedAppointments} completed appointment outcome{completedAppointments===1?"":"s"} in the period. Messages are excluded from appointment measures.</p>
      </section>
      {timeEvents.length>0&&<section className="cjv-main-chart" aria-labelledby="cjv-trend-title">
        <div className="cjv-section-head"><div><h2 id="cjv-trend-title">Appointment engagement over time</h2><p>Recorded attended sessions, missed appointments and rebooking actions by {bucketType}. These are different activities, not a conversion rate.</p></div></div>
        <div className="cjv-legend"><span><i style={{background:palette.Appointments}}/> Attended</span><span><i style={{background:palette["No Show"]}}/> Missed</span><span><i style={{background:palette.Rebook}}/> Rebooked</span></div>
        <div className="cjv-trend" role="img" aria-label={`Engagement over time: ${buckets.map(([key,v])=>`${bucketNames(key)}: ${v.Appointments} attended, ${v["No Show"]} missed, ${v.Rebook} rebooked`).join("; ")}`}>
          {buckets.map(([key,v])=><div className="cjv-trend-column" key={key}>
            <div className="cjv-trend-total">{v.Appointments+v["No Show"]+v.Rebook}</div>
            <div className="cjv-trend-track" title={`${bucketNames(key)}: ${v.Appointments} attended; ${v["No Show"]} missed; ${v.Rebook} rebooked`}>
              {(["Appointments","No Show","Rebook"] as const).map(category=>v[category]>0?<span key={category} style={{height:`${v[category]/maxBucket*100}%`,background:palette[category]}}/>:null)}
            </div>
            <span className="cjv-trend-label">{bucketNames(key)}</span>
          </div>)}
        </div>
        <p className="cjv-chart-note">Each segment represents a separately recorded activity. A missed appointment and a later rebooking can both appear.</p>
      </section>}
      {(includes("Appointments")||includes("No Show")||includes("Rebook")||includes("Welfare")||includes("Feedback")||includes("Safety"))&&<div className="cjv-details">
        {completedAppointments>0&&<section className="cjv-chart-small" aria-labelledby="cjv-mix-title">
          <h2 id="cjv-mix-title">Activity breakdown</h2>
          <p>Rates compared with {completedAppointments} attended or missed appointments. Rebooking and welfare can overlap with these outcomes.</p>
          <div className="cjv-bars">{breakdown.map(item=><div className="cjv-bar-row" key={item.category}>
            <span>{item.label}</span>
            <div className="cjv-bar-rail"><div style={{width:`${Math.min(100,item.rate)}%`,background:palette[item.category]}}/></div>
            <strong>{item.rate}%</strong>
            <small>{item.count} of {completedAppointments}</small>
          </div>)}</div>
        </section>}
        {(includes("Feedback")||includes("Safety"))&&<section className="cjv-context" aria-labelledby="cjv-context-title">
          <h2 id="cjv-context-title">Feedback & safety</h2>
          {includes("Feedback")&&<div className="cjv-context-row">
            <strong>Positive feedback relative to sessions</strong>
            <span>{feedback.positive} positive rated response{feedback.positive===1?"":"s"} / {feedback.sessions} attended session{feedback.sessions===1?"":"s"}</span>
            <small>{feedback.sessions? `${feedbackCoverage}% response-to-session ratio · ${feedback.responses} rated response${feedback.responses===1?"":"s"}`:"No attended sessions in the period"}{feedback.latestRating!==undefined?` · latest rating ${feedback.latestRating}/5`:" · no feedback noted"}</small>
          </div>}
          {includes("Safety")&&<div className="cjv-context-row">
            <strong>Safety</strong>
            <span>{safety.recorded===0?"No safety concerns noted":`${safety.recorded} recorded safety concern${safety.recorded===1?"":"s"} — ${safety.active?"Open":"Closed"}`}</span>
            {safety.recorded>0&&<small>Safety status reflects recorded flags and attended sessions after flag dates; check operational safety records.</small>}
          </div>}
        </section>}
      </div>}
      {latest.length>0&&<section className="cjv-latest" aria-labelledby="cjv-latest-title"><h2 id="cjv-latest-title">Recent recorded activity</h2>
        <div className="cjv-latest-rows">{latest.map(item=><div key={item.id} className="cjv-latest-row">
          <time>{new Date(item.date+"T12:00:00").toLocaleDateString("en-AU",{day:"numeric",month:"short",year:"numeric"})}</time>
          <span className="cjv-dot" style={{background:palette[item.category]}}/>
          <strong>{item.title}</strong><span>{item.category}</span>
        </div>)}</div>
      </section>}
    </>}
    <footer className="cjv-footer">Prototype / fictional data only · Feedback ratios compare positive rated responses with all attended sessions; unrated sessions are not counted as positive. A response is not verified as belonging to a distinct session. These percentages are descriptive, not clinical outcomes. Rebooking and welfare rates can overlap. No counselling notes or financial records.</footer>
  </section>;
}
