export type BoardMetric={label:string;value:string|number;description?:string};
export type BoardReport={
 title:string; period:string; scope:string; headline:string; site?:string; staff?:string;
 metrics:BoardMetric[]; breakdown:Array<{label:string;count:number}>;
 insights:string[]; method:string; selected:string;
 mode?:"register"|"visual"|"pictograph";
 sections?:Array<"breakdown"|"journey"|"register">;
 journey?:Array<{label:string;count:number;note?:string}>;
 rows?:Array<{date:string;outcome:string;session?:string;welfare?:string;rebooked?:string}>;
 slotUsage?:boolean;
 extras?:BoardMetric[];
 engagementOverview?:boolean;
};
const escapeHtml=(value:string|number)=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]??char));
/** Opens a board-facing A4 summary. Browser Print / Save as PDF creates the PDF without new dependencies.
 * Never include client names, case notes or contact information here.
 */
export function printSelfBookingBoardReport(report:BoardReport){
 const popup=window.open("","_blank");
 if(!popup){window.alert("Allow pop-ups to open the print-ready board report, then choose Save as PDF.");return;}
 const total=Math.max(1,...report.breakdown.map(item=>item.count));
 const slotUsage=report.slotUsage===true;
 const engagementOverview=report.engagementOverview===true;
 const mode=report.mode??"register";
 const sections=report.sections??["breakdown","journey","register"];
 const shown=(name:"breakdown"|"journey"|"register")=>sections.includes(name);
 const bars=report.breakdown.map(item=>`<div class="bar"><span>${escapeHtml(item.label)}</span><div class="track"><div class="fill" style="width:${Math.round(item.count/total*100)}%"></div></div><strong>${item.count}</strong></div>`).join("");
 const insights=report.insights.map(item=>`<li>${escapeHtml(item)}</li>`).join("");
 const metricLink=(label:string)=>{
   const target=shown("breakdown")?"breakdown":shown("journey")?"journey":shown("register")?"detail":null;
   return target?'<a href="#'+target+'">'+escapeHtml(label)+' ↗</a>':escapeHtml(label);
 };
 const extraRows=(report.extras??[]).map(item=>'<tr><th>'+escapeHtml(item.label)+'</th><td>'+escapeHtml(item.value)+'</td></tr>').join("");
 const figureTable=report.metrics.map(item=>'<div class="metric"><div class="label">'+metricLink(item.label)+'</div><div class="value">'+escapeHtml(item.value)+'</div><div class="detail">'+escapeHtml(item.description??"")+'</div></div>').join("");
 const summaryTable=report.metrics.reduce((rows:string[],item,index)=>{
   if(index%2===0)rows.push("<tr>");
   const details=item.description?'<small>'+escapeHtml(item.description)+'</small>':"";
   rows[rows.length-1]+='<th>'+escapeHtml(item.label)+'</th><td>'+escapeHtml(item.value)+details+'</td>';
   if(index%2===1||index===report.metrics.length-1){
     if(index%2===0)rows[rows.length-1]+='<th class="empty"></th><td class="empty"></td>';
     rows[rows.length-1]+="</tr>";
   }
   return rows;
 },[]).join("");

 const pictos=report.breakdown.map(item=>{
   const unit=item.count>60?Math.ceil(item.count/60):1;
   const filled=Math.ceil(item.count/unit);
   return '<div class="picto-row"><strong>'+escapeHtml(item.label)+' ('+item.count+')</strong><div>'+Array.from({length:Math.max(1,Math.ceil(filled/5)*5)},(_,i)=>'<span class="'+(i<filled?"on":"off")+'"></span>').join("")+'</div><small>1 square = '+unit+' slot'+(unit===1?"":"s")+'</small></div>';
 }).join("");
 const journey=(report.journey??[]).map((item,index)=>'<div class="stage"><span class="stage-number">'+(index+1)+'</span><div><strong>'+escapeHtml(item.label)+'</strong><small>'+escapeHtml(item.note??"")+'</small></div><b>'+item.count+'</b></div>').join("");
 const register=(report.rows??[]).map((row,index)=>'<tr><td>'+(index+1)+'</td><td>'+escapeHtml(row.date)+'</td><td>'+escapeHtml(row.outcome)+'</td><td>'+escapeHtml(row.session??"—")+'</td>'+(slotUsage?"":'<td>'+escapeHtml(row.welfare??"—")+'</td><td>'+escapeHtml(row.rebooked??"—")+'</td>')+'</tr>').join("");
 const tableHead=slotUsage?'<tr><th>#</th><th>Slot date / time</th><th>Usage</th><th>Slot state</th></tr>':'<tr><th>#</th><th>Date</th><th>Outcome</th><th>Session</th><th>Welfare</th><th>Rebooked</th></tr>';
 const detailHtml=mode==="register"
   ? (shown("breakdown")?'<section id="breakdown"><h2>'+(slotUsage?"Released slots: used vs not used":"Appointment outcomes")+'</h2>'+bars+'</section>':"")
     +(shown("journey")?'<section id="journey"><h2>'+(slotUsage?"Availability offered vs used":"Self-booking engagement pathway")+'</h2><p>'+(slotUsage?"Comparing slots released by staff with slots used for client self-booking.":"Descriptive activity stages, not a causal conversion funnel; follow-up can overlap with attendance outcomes.")+'</p>'+journey+'</section>':"")
     +(shown("register")?'<section id="detail"><h2>'+(slotUsage?"Released slot register":"Supporting appointment register")+'</h2><table class="register"><thead>'+tableHead+'</thead><tbody>'+register+'</tbody></table></section>':"")
   :mode==="visual"
     ?(shown("breakdown")?'<section id="breakdown"><h2>'+(slotUsage?"Released versus used slots · chart":"Outcome distribution · chart")+'</h2>'+bars+'</section>':"")
       +(shown("journey")?'<section id="journey"><h2>'+(slotUsage?"Availability offered vs used":"Self-booking engagement pathway")+'</h2><p>'+(slotUsage?"This compares slots released for clients with slots taken through the portal.":"Booking and follow-up are different events; this visual does not claim an improvement caused by the software.")+'</p>'+journey+'</section>':"")
     :(shown("breakdown")?'<section id="breakdown"><h2>'+(slotUsage?"Released versus used slots · pictograph":"Outcome distribution · pictograph")+'</h2><p>Each filled square represents one recorded appointment or release.</p>'+pictos+'</section>':"")
       +(shown("journey")?'<section id="journey"><h2>'+(slotUsage?"Slot access and uptake · pictograph":"Engagement pathway · pictograph")+'</h2>'+journey+'</section>':"");
 const extraRegister=mode!=="register"&&shown("register")?'<section id="detail"><h2>'+(slotUsage?"Released slot register":"Supporting appointment register")+'</h2><table class="register"><thead>'+tableHead+'</thead><tbody>'+register+'</tbody></table></section>':"";
 // For slot availability, show the selected visual directly below the four KPI
 // figures, not only on a later supporting-details page.
 const slotOverviewVisual=slotUsage&&mode!=="register"?
   '<section class="slot-overview-visual" id="breakdown"><h2>'+
   (mode==="visual"?"Released vs used · Chart":"Released vs used · Pictograph")+
   '</h2>'+ (mode==="visual"?bars:pictos)+'</section>':"";
 const supportingDetails=slotOverviewVisual?extraRegister:detailHtml+extraRegister;
 const detailSection=supportingDetails||'<p>No supporting details were selected. The executive summary remains complete.</p>';

 popup.document.open();
 popup.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(report.title)} | Executive Summary</title><style>
 @page{size:A4;margin:16mm 15mm}*{box-sizing:border-box}body{margin:0;background:#eef3f8;color:#22354a;font:13px/1.55 Arial,Helvetica,sans-serif}
 .sheet{max-width:850px;margin:20px auto;padding:36px;background:white;box-shadow:0 7px 30px #1c3a5420}
 .masthead{background:white;color:#153e5b;padding:0 0 10px;border-radius:0;border-bottom:2px solid #174765;margin-bottom:12px}
 .eyebrow{font-size:10px;letter-spacing:.7px;text-transform:uppercase;color:#3b6a85;font-weight:800}
 h1{font-size:25px;letter-spacing:-.5px;line-height:1.18;margin:10px 0 8px;color:inherit}
 .masthead p{margin:0;color:#435c70;font-size:12px}
 h2{font-size:15px;color:#173e60;margin:22px 0 9px;border-bottom:1px solid #d9e4ee;padding-bottom:7px}
 .lead{padding:15px 17px;border-left:4px solid #2a7eaa;background:#f0f7fc;font-size:14px;font-weight:600;margin-top:15px}
 .metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:9px 0}
 .metric{border:1px solid #d7e5f1;border-radius:11px;padding:9px 12px;background:#f6faff;min-height:69px;break-inside:avoid}
 .metric:nth-child(3n+2){background:#f1f9f5;border-color:#c9e8d7}.metric:nth-child(3n){background:#fbf6f0;border-color:#eddfce}
 .label{font-size:11px;color:#4c647b;font-weight:700}.value{font-size:22px;color:#163e60;font-weight:800;margin:4px 0}.detail{font-size:10px;color:#687d90}
 .bar{display:grid;grid-template-columns:135px 1fr 32px;align-items:center;gap:10px;padding:11px 9px;font-size:12px;background:#f7fbfd;border:1px solid #d9e7ee;border-radius:8px;margin:7px 0}
 .track{background:#e8eff5;border-radius:20px;height:13px;overflow:hidden}.fill{height:100%;background:#387fa4;border-radius:20px}.bar:nth-child(2n) .fill{background:#60a188}.bar:nth-child(3n) .fill{background:#c18a45}
 ul{margin:8px 0;padding-left:22px}li{margin:5px 0}.method{background:#f7f9fb;padding:12px 14px;border-radius:10px;color:#536a7c;font-size:11px}
 .foot{font-size:10px;color:#8192a1;border-top:1px solid #d9e4ee;padding-top:13px;margin-top:24px;display:flex;justify-content:space-between;gap:12px}
 .summary-page{break-after:page;page-break-after:always}
 .report-note{font-size:11px;color:#526b80;margin:10px 0}
 .picto-row{display:grid;grid-template-columns:150px 1fr;gap:8px 12px;align-items:center;margin:8px 0;border:1px solid #d8e5ed;border-radius:9px;padding:9px 11px;background:#f8fbfd}
 .picto-row small{grid-column:2;color:#697f90;font-size:10px}
 .picto-row>div{display:flex;gap:4px;flex-wrap:wrap}
 .picto-row span{display:inline-block;width:12px;height:12px;border:1px solid #9cb6c8;border-radius:2px}
 .slot-overview-visual{margin-top:12px}.slot-overview-visual h2{margin:9px 0 7px;font-size:13px}.slot-overview-visual .bar{margin:5px 0;padding:8px}.slot-overview-visual .picto-row{break-inside:avoid}
 .picto-row span.on{background:#327caa;border-color:#327caa}
 .picto-row:nth-child(2n) span.on{background:#60a188;border-color:#60a188}
 .picto-row:nth-child(3n) span.on{background:#c18a45;border-color:#c18a45}
 .stage{display:grid;grid-template-columns:28px 1fr 65px;align-items:center;gap:12px;margin:10px 0;padding:12px;border:1px solid #dce8f0;border-radius:9px;background:#f7fafc}
 .stage-number{display:grid;place-items:center;border-radius:50%;height:26px;width:26px;color:white;background:#225f83;font-weight:700}
 .stage small{display:block;color:#60768b}
 .stage b{text-align:right;font-size:21px;color:#194e72}
 .register{border-collapse:collapse;width:100%;font-size:11px}
 .register th,.register td{padding:8px;text-align:left;border:1px solid #d4e2e9;overflow-wrap:anywhere}.register tr:nth-child(even){background:#f9fbfc}
 .register th{background:#eaf2f8;color:#214c67;font-weight:750}
 .metric a{color:inherit;text-decoration:underline;text-decoration-color:#9cb4c5}
 .support-page{padding-top:5mm}
 .summary-kicker{font-weight:800;font-size:10px;letter-spacing:1.2px;color:#386884;margin-top:9px}
 .headline-table{border-collapse:collapse;width:100%;table-layout:fixed;margin:12px 0 20px}
 .headline-table th,.headline-table td{border:1px solid #becbd4;padding:8px 9px;text-align:left;vertical-align:middle}
 .slot-extra-table{width:100%;border-collapse:collapse;table-layout:fixed;margin:9px 0}
 .slot-extra-table th,.slot-extra-table td{border:1px solid #cbd9e2;padding:9px;text-align:left}
 .slot-extra-table th{width:70%;font-size:12px;background:#f3f7fa}.slot-extra-table td{font-size:18px;font-weight:800;color:#204f70}
 .headline-table th{width:29%;font-size:12px;background:#f4f8fa;color:#234b64}
 .headline-table td{width:21%;font-size:19px;font-weight:800;color:#183f5b}
 .headline-table td small{display:block;font-size:9px;font-weight:400;color:#687d8d;line-height:1.35}
 .headline-table .empty{border:0;background:white}


 .toolbar{display:flex;gap:10px;justify-content:center;padding:15px}
 button{padding:10px 18px;border:0;border-radius:8px;background:#225f83;color:white;font-weight:700;cursor:pointer}
 @media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{background:white}.sheet{margin:0;padding:0;box-shadow:none;min-height:0}.toolbar{display:none}h2,.metric,.bar,.method,.stage,.picto-row{break-inside:avoid}.summary-page{break-after:page;page-break-after:always}.support-page{break-before:auto}thead{display:table-header-group}tr{break-inside:avoid}.headline-table th,.headline-table td{border-color:#b7cbd8!important}}
 </style></head><body><div class="toolbar"><button onclick="window.print()">Print / Save as PDF</button></div><main class="sheet">
 <div class="summary-page">
 <header class="masthead"><div class="eyebrow">Client Engagement System · Service Reporting</div><h1>${escapeHtml(report.title)}</h1><p><strong>Reporting Period:</strong> ${escapeHtml(report.period)}</p><p>Site: ${escapeHtml(report.site??"All sites")} · Staff: ${escapeHtml(report.staff??"All staff")}</p></header>
 <h2>Executive summary</h2><p class="report-note">${engagementOverview?"Finalised client self-booked appointments for the selected period and staff. Total appointments = Attended + No Shows.":"Complete portal usage for the selected reporting period."} Detail and PDF section filters do not change these figures.</p>
 <p class="report-note">${escapeHtml(report.headline)}</p>
 ${engagementOverview||slotUsage?'<table class="headline-table"><tbody>'+summaryTable+'</tbody></table>':'<div class="metrics">'+figureTable+'</div>'}
 ${slotUsage&&extraRows?'<h2>Selected additional information</h2><table class="slot-extra-table"><tbody>'+extraRows+'</tbody></table>':""}
 ${slotOverviewVisual}
 <p class="report-note">${slotUsage?"This compares availability offered with client uptake, not appointment attendance.":"A self-booking establishes portal usage, not attendance or a proven improvement in outcomes."} Prototype data only.</p>
 </div>
 <div class="support-page">
 ${detailSection}
 <h2>Interpretation &amp; context</h2><ul>${insights}</ul>
 <h2>Definitions and limitations</h2><div class="method"><strong>Scope:</strong> ${escapeHtml(report.scope)}<p><strong>Supporting-detail filters:</strong> ${escapeHtml(report.selected)}</p><p>${escapeHtml(report.method)}</p><p>Prototype reporting: fictional, browser-local data; not verified live service outcomes.</p></div>
 <footer class="foot"><span>Client Engagement System · Service report</span><span>Generated ${escapeHtml(new Date().toLocaleDateString("en-AU"))}</span></footer>
 </div>
 </main></body></html>`);
 popup.document.close();popup.focus();
}
