import { useState } from "react";
import "./OperationalRegisterPrint.css";

export type RegisterRow = Record<string, string | number>;
type Mode = "register" | "chart" | "pictograph";
export type PrintRegister = {title:string; description?:string; rows:RegisterRow[]};
export type WelfareCommentPage={clientId:string;clientName:string;entries:{date:string;activity:string;comment:string}[]};
export type PrintIndividualPage = {title:string;subtitle:string;rating?:number;comments:{date:string;text:string}[];attachments?:{name:string;addedAt:string}[]};
type Props = {
 title: string;
 period: string;
 site?:string;
 staff?:string;
 rows: RegisterRow[];
 breakdown: { label: string; value: number }[];
 description: string;
 disclaimer?: string;
 executive?: {label:string;value:string|number;note?:string;target?:string;tone?:"warning"|"success"}[];
 registers?: PrintRegister[];
 emphasis?:string;
 noShowExecutive?:{original:number;after:number;welfare:number;rebooked:number};
 safetyExecutive?:{flags:number;clients:number;active:number;restricted:number;approvals:number;linked:number;cleared:number};
 simpleSafety?:boolean;
 feedbackRating?:string;
 welfareCommentPages?:WelfareCommentPage[];
 individualPages?:PrintIndividualPage[];
};

const escapeHtml = (value: string | number) => String(value).replace(/[&<>"']/g,
  char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));

export default function OperationalRegisterPrint({ title, period, site, staff, rows, breakdown, description, disclaimer, executive, registers, emphasis, noShowExecutive, safetyExecutive, simpleSafety, feedbackRating, welfareCommentPages, individualPages }: Props) {
 const [mode, setMode] = useState<Mode>("register");
 const [showRegister, setShowRegister] = useState(true);
 const [showBreakdown, setShowBreakdown] = useState(true);
 const structured=Boolean(executive||registers);
 const print = () => {
   const popup = window.open("", "_blank");
   if (!popup) { window.alert("Please allow pop-ups to print the report."); return; }
   const makeRegister = (heading:string, records:RegisterRow[], detail?:string) => {
     const columns=(records.length?Object.keys(records[0]):[]).filter(column=>column!=="Comment reference").filter(column=>!((site&&site!=="All Sites"&&/^site$/i.test(column))||(staff&&staff!=="All Staff"&&/^staff$/i.test(column))));
     const headers=columns.map(column=>'<th'+(column==="Comments"?' class="comment-col"':"")+'>'+escapeHtml(column)+'</th>').join("");
     const cells=records.map(row=>"<tr>"+columns.map(column=>{
       const value=row[column]??"—";
       const positive=/^(Yes|Rebooked|Re-engaged|Sent|Received|Attended)$/i.test(String(value));
       const commentPage=column==="Comments"?welfareCommentPages?.find(page=>page.clientId===row["Comment reference"]):undefined;
       const commentLink=commentPage&&commentPage.entries.length?'<a class="comment-link" href="#welfare-comments-'+escapeHtml(commentPage.clientId)+'">See comments</a>':"";
       return '<td class="'+(positive?"positive ":"")+(column==="Comments"?"comment-col":"")+'">'+escapeHtml(value)+(commentLink?'<span class="comment-link-wrap">'+commentLink+'</span>':"")+"</td>";
     }).join("")+"</tr>").join("");
     return '<section class="register-block" id="'+sectionId(heading)+'"><h2>'+escapeHtml(heading)+'</h2>'+(detail?'<p>'+escapeHtml(detail)+'</p>':"")+
       '<table class="register"><thead><tr>'+headers+'</tr></thead><tbody>'+
       (records.length?cells:'<tr><td colspan="'+Math.max(columns.length,1)+'">No records in this selected reporting scope.</td></tr>')+
       '</tbody></table></section>';
   };
   const sectionId=(heading:string)=>"register-"+heading.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
   const noShowNarrative=()=>{
     if(!noShowExecutive)return "";
     const {original,after,welfare,rebooked}=noShowExecutive;
     if(!original)return "No missed appointments were recorded during this reporting period.";
     const rate=Math.round(rebooked/original*100);
     return [
       original+" no-show "+(original===1?"appointment was":"appointments were")+" recorded during this period.",
       welfare>0?welfare+" welfare "+(welfare===1?"SMS was":"SMS messages were")+" recorded for these missed appointments.":"No welfare SMS was recorded for these missed appointments.",
       rebooked>0?rebooked+" "+(rebooked===1?"no-show record shows":"no-show records show")+" client re-engagement through rebooking ("+rate+"%). The adjusted no-show figure is "+after+".":"No client re-engagement through rebooking was recorded. The adjusted no-show figure remains "+after+"."
     ].join(" ");
   };
   const noShowVisual=()=>{
     if(!noShowExecutive) return "";
     const {original,after}=noShowExecutive;
     const percent=original?Math.round(after/original*100):0;
     const chartMode=mode==="pictograph";
     const pictureUnit=Math.max(1,Math.ceil(original/25));
     const visual=chartMode
       ? '<div class="no-show-visual-pictos">'+[
           ["Original no-shows",original,"orange"],
           ["After welfare / rebooking",after,"green"]
         ].map(([label,count,tone])=>'<div class="visual-picto-row"><strong>'+label+' · '+count+'</strong><div class="visual-picto-symbols '+tone+'">'+Array.from({length:Math.ceil(Number(count)/pictureUnit)},()=>'<i></i>').join("")+'</div></div>').join("")+'<small>Each square represents '+pictureUnit+' no-show '+(pictureUnit===1?"record":"records")+'.</small></div>'
       : '<div class="no-show-visual-bars"><div class="visual-bar-label"><span>Original no-shows</span><strong>'+original+'</strong></div><div class="visual-track"><i class="orange" style="width:'+(original?100:0)+'%"></i></div><div class="visual-bar-label"><span>After welfare / rebooking</span><strong>'+after+'</strong></div><div class="visual-track"><i class="green" style="width:'+percent+'%"></i></div></div>';
     return '<div class="no-show-visual"><h2>No-show comparison</h2>'+visual+'</div>';
   };
   const safetyNarrative=()=>{
     if(!safetyExecutive)return "";
     const {flags,clients,active,restricted,approvals,linked,cleared}=safetyExecutive;
     if(!flags)return "No safety flags were recorded in the selected period. No restrictions or approvals are shown in the selected records.";
     return [
       flags+" safety "+(flags===1?"flag was":"flags were")+" recorded across "+clients+" "+(clients===1?"client":"clients")+".",
       restricted>0?restricted+" "+(restricted===1?"client has":"clients have")+" a recorded restricted status.":"No clients have a recorded restricted status.",
       approvals>0?approvals+" "+(approvals===1?"record requires":"records require")+" approval.":"No approvals are recorded as required.",
       active>0?active+" "+(active===1?"flag remains":"flags remain")+" active.":"No active flags are recorded.",
       cleared>0?cleared+" "+(cleared===1?"flag is":"flags are")+" marked cleared.":"",
       linked>0?linked+" "+(linked===1?"flag refers":"flags refer")+" to an incident-report link, not verified incident documents.":""
     ].filter(Boolean).join(" ");
   };
   const safetyVisual=()=>{
     if(!safetyExecutive)return "";
     const measures=[
       {name:"Active flags",count:safetyExecutive.active,tone:"orange"},
       {name:"Restricted clients",count:safetyExecutive.restricted,tone:"red"},
       {name:"Approvals required",count:safetyExecutive.approvals,tone:"purple"},
       {name:"Cleared flags",count:safetyExecutive.cleared,tone:"green"}
     ];
     const peak=Math.max(1,safetyExecutive.flags,...measures.map(item=>item.count));
     if(mode==="pictograph"){
       const unit=Math.max(1,Math.ceil(peak/24));
       return '<div class="safety-visual"><h2>Safety status snapshot</h2>'+measures.map(item=>'<div class="safety-picto"><strong>'+escapeHtml(item.name)+' · '+item.count+'</strong><div class="safety-symbols '+item.tone+'">'+Array.from({length:Math.ceil(item.count/unit)},()=>'<i></i>').join("")+'</div></div>').join("")+'<small>Each square represents '+unit+' recorded '+(unit===1?"item":"items")+'. Categories can overlap.</small></div>';
     }
     return '<div class="safety-visual"><h2>Safety status snapshot</h2>'+measures.map(item=>'<div class="visual-bar-label"><span>'+escapeHtml(item.name)+'</span><strong>'+item.count+'</strong></div><div class="visual-track"><i class="'+item.tone+'" style="width:'+Math.round(item.count/peak*100)+'%"></i></div>').join("")+'<small>These are recorded statuses, not additional cases. Categories may overlap.</small></div>';
   };
   const summary=executive?.length?'<section class="executive'+(simpleSafety?' compact-safety':'')+'"><h2>Executive summary</h2><table class="summary"><tbody>'+
     Array.from({length:Math.ceil(executive.length/2)},(_,i)=>{
       const pair=executive.slice(i*2,i*2+2);
       return '<tr>'+pair.map(item=>{
         const inner=escapeHtml(item.label)+(item.note?'<small>'+escapeHtml(item.note)+'</small>':"");
         const linked=item.target?'<a href="#'+sectionId(item.target)+'">'+inner+'</a>':inner;
         const tone=item.tone==="warning"?" summary-warning":item.tone==="success"?" summary-success":"";
         return '<th class="'+tone.trim()+'">'+linked+'</th><td class="'+tone.trim()+'">'+escapeHtml(item.value)+'</td>';
       }).join("")+(pair.length===1?'<th class="empty"></th><td class="empty"></td>':"")+'</tr>';
     }).join("")+'</tbody></table>'+(feedbackRating!==undefined?'<div class="feedback-rating-hero"><p class="feedback-rating-caption">AVERAGE STAR RATING</p><strong class="feedback-rating-score">'+escapeHtml(feedbackRating==="—"?"Not rated":feedbackRating+" / 5")+'</strong><div class="feedback-rating-stars">'+(feedbackRating==="—"?"☆☆☆☆☆":"★".repeat(Math.max(0,Math.min(5,Math.round(Number(feedbackRating)))))+"☆".repeat(5-Math.max(0,Math.min(5,Math.round(Number(feedbackRating))))))+'</div><p class="feedback-rating-note">Calculated from received ratings only</p></div>':"")+(noShowExecutive?noShowVisual()+'<div class="executive-interpretation"><h2>What the figures mean</h2><p>'+escapeHtml(noShowNarrative())+'</p></div><div class="report-navigation"><h2>Detailed records</h2>'+((registers??[]).map(group=>'<a href="#'+sectionId(group.title)+'">'+escapeHtml(group.title)+'</a>').join(""))+'</div>':safetyExecutive&&!simpleSafety?safetyVisual()+'<div class="executive-interpretation"><h2>What the figures mean</h2><p>'+escapeHtml(safetyNarrative())+'</p></div><div class="report-navigation"><h2>Detailed records</h2>'+((registers??[]).map(group=>'<a href="#'+sectionId(group.title)+'">'+escapeHtml(group.title)+'</a>').join(""))+'</div>':(emphasis?'<p class="key-finding">'+escapeHtml(emphasis)+'</p>':""))+'</section>':"";
   const allRegisters=registers?.length?registers:[{title:"Activity register",rows}];
   const peak = Math.max(1, ...breakdown.map(item => item.value));
   const chart = breakdown.map(item => '<div class="bar"><span>' + escapeHtml(item.label) + '</span><div class="rail"><i style="width:' +
     Math.max(0, Math.min(100, item.value / peak * 100)) + '%"></i></div><b>' + item.value + '</b></div>').join("");
   const pictureUnit=Math.max(1,Math.ceil(peak/50));
   const pictograph = breakdown.map(item => '<div class="picto"><strong>' + escapeHtml(item.label) + " · " + item.value +
     '</strong><div>' + Array.from({ length: Math.ceil(item.value/pictureUnit) }, () => '<i></i>').join("") +
     '</div><small>Each square represents '+pictureUnit+' recorded '+(pictureUnit===1?"item":"items")+'.</small></div>').join("");
   const register=(structured||showRegister)?allRegisters.map(group=>makeRegister(group.title,group.rows,group.description)).join(""):"";
   const breakdownBlock = (structured||showBreakdown) ? '<section><h2>' +
     (mode === "pictograph" ? "Pictograph" : "Activity breakdown") + "</h2>" +
     (mode === "pictograph" ? pictograph : chart) + '</section>' : "";
   const individualHtml=(individualPages??[]).map(page=>
     '<section class="individual-page"><p class="eyebrow">INDIVIDUAL FEEDBACK RECORD</p><h2>'+escapeHtml(page.title)+'</h2><p>'+escapeHtml(page.subtitle)+'</p>'+
     (page.rating?'<div class="large-stars">'+ "★".repeat(Math.round(page.rating))+"☆".repeat(5-Math.round(page.rating))+' <span>'+page.rating.toFixed(1)+' / 5</span></div>':'<p>Rating not recorded.</p>')+
     '<h3>Feedback comments</h3>'+(page.comments.length?page.comments.map(comment=>'<blockquote><small>'+escapeHtml(comment.date)+'</small><p>'+escapeHtml(comment.text)+'</p></blockquote>').join(""):'<p>No recorded comments for this client.</p>')+
     '<h3>Client-linked supporting PDFs</h3>'+(page.attachments?.length?'<ul>'+page.attachments.map(attachment=>'<li>'+escapeHtml(attachment.name)+' · '+escapeHtml(attachment.addedAt)+'</li>').join("")+'</ul>':'<p>No documents attached.</p>')+
     '<p class="attachment-note">Supporting PDF files are stored separately and are not embedded in this browser-generated printout.</p></section>'
   ).join("");
   const welfareCommentHtml=(welfareCommentPages?.length?'<section class="welfare-comment-detail"><h2>Welfare &amp; Re-engagement — Full Client Comments</h2><p>Complete recorded comments for the selected reporting period. Return to the register using the PDF navigation links.</p>'+welfareCommentPages.map(page=>
     '<section class="welfare-comment-client" id="welfare-comments-'+escapeHtml(page.clientId)+'"><h3>'+escapeHtml(page.clientName)+'</h3>'+
     '<table class="welfare-comment-table"><thead><tr><th>Date</th><th>Activity</th><th>Full comment</th></tr></thead><tbody>'+
     (page.entries.length?page.entries.map(entry=>'<tr><td>'+escapeHtml(entry.date)+'</td><td>'+escapeHtml(entry.activity)+'</td><td>'+escapeHtml(entry.comment)+'</td></tr>').join(""):'<tr><td colspan="3">No comments recorded for this client.</td></tr>')+
     '</tbody></table></section>'
   ).join("")+'</section>':"");
   const body = ((noShowExecutive||safetyExecutive||simpleSafety) ? summary+register : structured ? summary+(mode==="register"?register:breakdownBlock+register) : mode === "register" ? register + breakdownBlock : breakdownBlock + register)+welfareCommentHtml+individualHtml;
   const landscape=false; // All board-ready reports are A4 portrait.
   popup.document.open();
   popup.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)} · Register</title>
<style>
@page{size:A4 ${landscape?"landscape":"portrait"};margin:13mm}*{box-sizing:border-box}
body{font:12px/1.45 Arial,sans-serif;color:#233e52;margin:0;background:#eef3f7}
main{max-width:${landscape?"1080px":"850px"};margin:15px auto;padding:32px;background:#fff;box-shadow:0 4px 20px #16375112}
header{border-bottom:3px solid #285f81;padding:0 0 14px;margin:0 0 16px}
header small{font-weight:750;color:#48718b;letter-spacing:1.4px}
.eyebrow{font-size:10px;font-weight:800;letter-spacing:1.1px;color:#376885}.individual-page{break-before:page;page-break-before:always;padding-top:10px}.individual-page h2{font-size:21px}.individual-page h3{font-size:13px;color:#244d68;margin:25px 0 8px}.large-stars{font-size:27px;color:#b98329;letter-spacing:2px;padding:12px;background:#faf7ef;border:1px solid #eadfc6}.large-stars span{letter-spacing:0;font-size:17px;color:#425e70;font-weight:700}.individual-page blockquote{border-left:3px solid #39789a;background:#f5f9fc;margin:10px 0;padding:12px 15px}.individual-page blockquote p{margin:6px 0 0;color:#2a4559}.individual-page blockquote small{color:#547289}.attachment-note{font-size:10px}
h1{font-size:23px;margin:7px 0}h2{font-size:15px;margin:19px 0 8px;color:#1d4f71;border-bottom:1px solid #cbdce7;padding-bottom:6px}
p{color:#536c80}.context{font-size:11px}
.meta{font-weight:700;color:#305d7b}.report-scope{font-size:11px;font-weight:750;color:#3b647e;margin:4px 0 8px}
table{width:100%;border-collapse:collapse;font-size:9px;table-layout:fixed}.register-block .register th,.register-block .register td{overflow-wrap:break-word;word-break:normal;white-space:normal}.register-block .register .comment-col{width:29%;white-space:normal;overflow-wrap:break-word}.comment-link-wrap{display:block;margin-top:5px}.comment-link{font-weight:750;color:#23688d;text-decoration:underline}.welfare-comment-detail{break-before:page;page-break-before:always}.welfare-comment-client{margin-top:18px}.welfare-comment-client h3{font-size:13px;color:#285c7b;break-after:avoid}.welfare-comment-table th:first-child{width:18%}.welfare-comment-table th:nth-child(2){width:23%}.welfare-comment-table td{overflow-wrap:break-word;white-space:normal;font-size:10px;line-height:1.5}
th,td{border:1px solid #d5e1ea;text-align:left;padding:6px 5px;overflow-wrap:anywhere}
th{background:#eaf2f8;color:#225271}tr{break-inside:avoid}
td.positive{font-weight:750;color:#16764d;background:#e9f6ed}
.executive{break-after:page;page-break-after:always;padding-bottom:5px}.executive.compact-safety{break-after:auto;page-break-after:auto;margin-bottom:18px}.summary{table-layout:fixed;margin:10px 0}.summary th{background:#f1f6f9;width:30%;font-size:10px;color:#315570}.summary td{font-size:16px;font-weight:800;width:20%;color:#173c58}.summary small{display:block;font-size:8px;font-weight:400;color:#657a89}.summary .empty{border:0;background:#fff}.summary a{color:inherit;text-decoration:underline;text-decoration-color:#8aa8bc;text-underline-offset:3px}.summary-warning{background:#fff0e4!important;color:#9b481a!important}.summary-success{background:#e9f6ed!important;color:#17653d!important}
.feedback-rating-hero{text-align:center;margin:24px auto 12px;padding:25px 12px;border:1px solid #dfdfcf;background:#fcfbf6;border-radius:10px;break-inside:avoid}.feedback-rating-caption{font-size:11px;font-weight:800;letter-spacing:1.7px;color:#536b79;margin:0 0 8px}.feedback-rating-score{font-size:43px;line-height:1.2;color:#244e69;display:block}.feedback-rating-stars{font-size:29px;letter-spacing:4px;color:#b4852d;margin-top:8px}.feedback-rating-note{font-size:10px;margin:6px 0 0}
.key-finding{padding:9px 12px;background:#f0f7fb;border-left:3px solid #2b719b;font-size:11px;font-weight:650}
.no-show-visual{margin:20px 0 16px;break-inside:avoid}.no-show-visual h2,.executive-interpretation h2,.report-navigation h2{font-size:13px}
.no-show-visual-bars{padding:13px 15px;background:#f7fafc;border:1px solid #dce8f0;border-radius:7px}
.visual-bar-label{display:flex;justify-content:space-between;font-weight:700;font-size:11px;margin:9px 0 5px}
.visual-track{height:17px;background:#e7edf2;border-radius:4px;overflow:hidden}.visual-track i{display:block;height:100%}.visual-track .orange{background:#d88142}.visual-track .green{background:#329775}
.no-show-visual-pictos{padding:12px;background:#f7fafc;border:1px solid #dce8f0}.visual-picto-row{margin:9px 0}.visual-picto-symbols{display:flex;flex-wrap:wrap;gap:4px;margin:5px 0}.visual-picto-symbols i{width:13px;height:13px;border-radius:2px;background:#d88142}.visual-picto-symbols.green i{background:#329775}
.executive-interpretation{margin-top:17px;padding:10px 14px;background:#f2f7fb;border-left:3px solid #39799f;break-inside:avoid}.executive-interpretation h2{margin-top:0}.executive-interpretation p{font-size:11px;line-height:1.7;margin:6px 0;color:#2c5067}
.safety-visual{margin:18px 0;padding:12px 16px;background:#f6f9fc;border:1px solid #d8e5ed;break-inside:avoid}.safety-visual h2{margin-top:0;font-size:13px}.safety-visual .visual-track{margin-bottom:9px}.visual-track .red{background:#bf5358}.visual-track .purple{background:#8062ae}.safety-visual small{color:#647d8c;font-size:9px}.safety-picto{margin:12px 0}.safety-symbols{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.safety-symbols i{height:12px;width:12px;background:#d88142;border-radius:2px}.safety-symbols.red i{background:#bf5358}.safety-symbols.purple i{background:#8062ae}.safety-symbols.green i{background:#329775}
.report-navigation{margin-top:20px}.report-navigation a{display:block;font-size:11px;margin:7px 0;color:#245d81;text-decoration:underline}
.register-block{break-before:auto;margin-top:17px}.register-block .register{font-size:9px}.register-block p{font-size:10px}
.bar{display:grid;grid-template-columns:155px 1fr 42px;gap:12px;align-items:center;margin:9px 0}
.rail{height:15px;background:#e9eff3}.rail i{height:100%;display:block;background:#3a7f9f}.bar:nth-child(2n) .rail i{background:#5e9e86}.bar:nth-child(3n) .rail i{background:#c18b47}
.picto{margin:13px 0;padding:12px;border:1px solid #d8e5ed;border-radius:8px;background:#f6fafc;break-inside:avoid}.picto>div{display:flex;gap:3px;flex-wrap:wrap;margin:7px 0}.picto small{font-size:9px;color:#607589}
.picto i{display:inline-block;width:12px;height:12px;background:#3c86a8;border-radius:2px}.picto:nth-child(2n) i{background:#5e9e86}.picto:nth-child(3n) i{background:#c18b47}
section{break-inside:auto;margin-bottom:14px}
.toolbar{padding:10px 0}button{border:0;border-radius:7px;background:#245d81;color:white;padding:9px 14px;cursor:pointer}
footer{margin-top:24px;border-top:1px solid #cfdce7;padding-top:9px;color:#667b8c;font-size:10px}
@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{background:#fff}main{padding:0;margin:0;box-shadow:none}.toolbar{display:none}h2,.executive,.picto,.bar{break-inside:avoid}thead{display:table-header-group}}
</style></head><body><main><div class="toolbar"><button onclick="window.print()">Print / Save as PDF</button></div>
<header><small>CLIENT ENGAGEMENT SYSTEM / OPERATIONAL REGISTER</small><h1>${escapeHtml(title)}</h1>
<div class="meta">Reporting Period: ${escapeHtml(period)}</div><div class="report-scope">Site: ${escapeHtml(site&&site!=="All Sites"?site:"All sites")} · Staff: ${escapeHtml(staff&&staff!=="All Staff"?staff:"All staff")}</div><p>${escapeHtml(description)}</p></header>
${body}
<footer>${escapeHtml(disclaimer ?? "Operational activity only; prototype data. Records reflect the selected filters and do not establish causal outcomes.")}</footer>
</main></body></html>`);
   popup.document.close(); popup.focus();
 };
 return <div className="operational-print">
   <label>PDF format <select value={mode} onChange={event => setMode(event.target.value as Mode)}>
     <option value="register">Detailed Register (Tables)</option>
     <option value="chart">Visual Summary (Charts)</option>
     <option value="pictograph">Pictograph Summary</option>
   </select></label>
   {!structured&&<><label><input type="checkbox" checked={showRegister} onChange={event => setShowRegister(event.target.checked)}/> Activity register</label>
   <label><input type="checkbox" checked={showBreakdown} onChange={event => setShowBreakdown(event.target.checked)}/> Activity breakdown</label></>}
   <button type="button" onClick={print}>Print Selected Report · PDF</button>
 </div>;
}
