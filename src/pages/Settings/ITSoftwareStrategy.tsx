import { useMemo, useState } from "react";
import { developmentHistoryCommits, developmentHistorySnapshotDate } from "../../data/developmentHistorySnapshot";
import PageHeader from "../../components/ui/PageHeader";
import "./ITSoftwareStrategy.css";

type StrategySection = {
  id: string;
  title: string;
  summary: string;
  current: string;
  direction: string;
  decision: string;
};

const sections: StrategySection[] = [
  {
    id: "purpose",
    title: "Purpose and software boundary",
    summary: "An engagement layer for financial counselling—not a replacement for CDS or case management.",
    current: "The prototype demonstrates appointments, client contact, no-shows, welfare follow-up, feedback and reporting with fictional data.",
    direction: "Retain the existing interface and refine workflows section by section. Integrate narrowly with existing Anglicare systems rather than duplicating case notes.",
    decision: "Confirm the system's service scope, data ownership and handover arrangements."
  },
  {
    id: "identity",
    title: "Microsoft Entra ID and staff access",
    summary: "Existing Microsoft 365 accounts are the preferred direction for production staff sign-in.",
    current: "The demo shows both direct login and Microsoft sign-in, but neither is real authentication. Staff roles and permissions are illustrative.",
    direction: "Assess Entra ID single sign-on, organisational MFA, authorised role/site access, logout and account deactivation. Any direct-password alternative would need separate approval.",
    decision: "IT to confirm identity architecture, account provisioning and role enforcement."
  },
  {
    id: "calendar",
    title: "Microsoft Graph and Outlook",
    summary: "Link approved calendar availability and appointment updates to the booking workflow.",
    current: "The calendar is a demonstration and the Outlook service is mocked. No Outlook events or mailbox messages are created.",
    direction: "Assess scoped Graph access for worker availability, appointment creation, rescheduling and cancellations, plus approved shared mailbox workflow where required.",
    decision: "Confirm calendar ownership, mailbox permissions, data fields and how conflicts and failures are handled."
  },
  {
    id: "sms",
    title: "SMS and client communications",
    summary: "Approved two-way SMS for confirmations, reminders, welfare follow-up and client responses.",
    current: "SMS sending is mocked. Templates and communication records demonstrate the intended workflow but do not prove delivery.",
    direction: "Select an approved SMS provider and manage incoming replies, delivery status, contact restrictions, message consent, costs and failure handling.",
    decision: "Approve supplier, communication policy, template governance, data retention and integration cost."
  },
  {
    id: "feedback",
    title: "Microsoft Forms and feedback",
    summary: "Send a link to an approved Microsoft Form by SMS after relevant client engagement.",
    current: "A configured Forms link can be used in the demo. There is no live Forms response synchronisation.",
    direction: "Keep form ownership with Anglicare and agree when feedback is offered, whether it is anonymous and how aggregate results enter reporting.",
    decision: "Confirm form design, privacy expectations, response handling and reporting rules."
  },
  {
    id: "hosting",
    title: "Azure and software platform",
    summary: "Evaluate an approved environment for hosting, backend services, data storage and support.",
    current: "The prototype is a React / TypeScript / Vite application developed in private GitHub, with some data saved in the browser.",
    direction: "Assess Azure-hosted application/API and database options alongside the earlier Power Apps/Power Platform concept. Choose only after cost, fit, licensing, security and support evaluation.",
    decision: "Approve final platform, hosting, environment separation, security, monitoring, backups and operating model."
  },
  {
    id: "data",
    title: "Data, permissions and case management",
    summary: "Protect client information and preserve CDS as the formal counselling record system.",
    current: "Demonstration records, preferences and reports are not shared production data; security rules are not currently enforced by a backend.",
    direction: "Agree the minimum engagement dataset, source-of-truth identifiers, access by team/site, sensitive welfare/safety handling, audit trails and retention.",
    decision: "Approve privacy, records, data integration and access-control design before any real client data is used."
  },
  {
    id: "delivery",
    title: "Delivery and adoption",
    summary: "Refine the demo, confirm requirements, build integrations, then pilot with approved staff.",
    current: "The core pages and detailed IT Notes have been created. Workflow and integration gaps remain.",
    direction: "Review one page at a time; consult staff and IT; confirm supplier and architecture decisions; integrate in a test environment; train staff and pilot before rollout.",
    decision: "Confirm owners, funding, timeline, success measures and production support."
  }
];

export default function ITSoftwareStrategy({ onBack }: { onBack: () => void }) {
  const [expanded, setExpanded] = useState<string[]>(sections.map((section) => section.id));
  const [historyOpen,setHistoryOpen] = useState(false);
  const [commitSearch,setCommitSearch] = useState("");
  const [historyMonth,setHistoryMonth] = useState("All months");
  const [commitLimit,setCommitLimit] = useState(80);
  const historyMonths = useMemo(()=>[...new Set(developmentHistoryCommits.map(commit=>commit.date.slice(0,7)))],[]);
  const historyCommits = useMemo(()=>developmentHistoryCommits.filter(commit=>
    (historyMonth==="All months"||commit.date.startsWith(historyMonth))&&
    (!commitSearch.trim()||(commit.date+" "+commit.sha+" "+commit.message).toLowerCase().includes(commitSearch.trim().toLowerCase()))
  ),[historyMonth,commitSearch]);


  function toggle(id: string) {
    setExpanded((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  return (
    <section className="it-strategy-page">
      <PageHeader
        title="IT Software Strategy"
        description="The planned technology direction, service workflows and future integration decisions for the Client Engagement System."
        action={<button type="button" className="secondary-button" onClick={onBack}>Back to Settings</button>}
      />

      <article className="panel">
        <p className="eyebrow">STRATEGY OVERVIEW</p>
        <h3>Purpose and working approach</h3>
        <p>The Client Engagement System is being designed as a financial counselling engagement tool for bookings, communications, missed appointments, welfare follow-up, feedback and reporting. It does not replace CDS or the organisation's case-management systems.</p>
        <p>The current application is a demonstration using fictional data. Microsoft 365, SMS and hosting integrations remain proposals for review by Anglicare IT. The intention is to preserve and progressively upgrade the existing prototype.</p>
      </article>

      <div className="it-strategy-sections">
        {sections.map((section) => {
          const open = expanded.includes(section.id);
          return (
            <article className="panel" key={section.id}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`it-strategy-${section.id}`}
                onClick={() => toggle(section.id)}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", padding: 0, background: "transparent", border: 0, width: "100%", color: "inherit", textAlign: "left", cursor: "pointer", font: "inherit" }}
              >
                <span><strong>{section.title}</strong><span style={{ display: "block", marginTop: "0.4rem", color: "var(--text-secondary)" }}>{section.summary}</span></span>
                <span aria-hidden="true">{open ? "−" : "+"}</span>
              </button>
              {open && (
                <div id={`it-strategy-${section.id}`} style={{ marginTop: "1rem", display: "grid", gap: "0.8rem" }}>
                  <div><strong>Current demonstration</strong><p>{section.current}</p></div>
                  <div><strong>Proposed direction</strong><p>{section.direction}</p></div>
                  <div><strong>Decision / IT review</strong><p>{section.decision}</p></div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <article className="panel">
        <p className="eyebrow">PROJECT DEVELOPMENT RECORD</p>
        <h3>Development History (GitHub)</h3>
        <p>The project's dated development record, including the work on 13 and 16 November 2026, is available directly here in Settings. The Git history is a repository snapshot, not evidence of production deployment.</p>
        <button type="button" className="primary-button" onClick={()=>setHistoryOpen(value=>!value)} aria-expanded={historyOpen} aria-controls="it-development-history">
          {historyOpen?"Close Development History":"View Development History"}
        </button>
        <p style={{fontSize:12,color:"var(--text-secondary)",marginTop:10}}>Snapshot through {developmentHistorySnapshotDate}. The retired PDF showed an older snapshot; the dated commit record below is the in-app source for this view.</p>
      </article>

      {historyOpen && <section id="it-development-history" className="panel it-development-history" aria-label="Client Engagement System development history">
        <header className="it-development-history-header">
          <p className="eyebrow">CLIENT ENGAGEMENT SYSTEM / PROJECT DEVELOPMENT RECORD</p>
          <h2>Development History</h2>
          <p><strong>Updated:</strong> {developmentHistorySnapshotDate} · <strong>Project stage:</strong> Prototype development and review</p>
        </header>
        <div className="it-history-metrics" aria-label="Git development totals">
          <div><strong>{developmentHistoryCommits.length}</strong><span>Recorded Git commits</span></div>
          <div><strong>{historyMonths.length}</strong><span>Active Git months</span></div>
          <div><strong>{developmentHistoryCommits[0]?.date??"—"}</strong><span>Latest recorded Git commit</span></div>
        </div>
        <h3>November 2026 development milestones</h3>
        <div className="it-history-milestones">
          <section><h4>16 November 2026</h4>
            <p>Board-ready A4 reporting updates for No-Show, Welfare & Re-engagement, Safety, Communication and Feedback. Consolidated reporting-period, site and staff headings, linked registers, client comment detail pages, simplified Safety metrics and a large average feedback star rating. Self-Booking chart and pictograph output and client-journey reporting were refined.</p>
            <p>Settings cards were refreshed with coloured designs and right-click Hide/Unhide controls. The six-dot handles and three-dot menus were removed.</p>
          </section>
          <section><h4>13 November 2026</h4>
            <p>Refined Appointments and Self-Booking navigation into Overview, Comparison and More. Restored optional Feedback, Safety and Client Sessions sections; improved slot reporting measures, withdrawal and client-cancellation details, and clarified that staff slot ownership in the demonstration is single-user until authenticated staff scoping is implemented.</p>
          </section>
          <section><h4>11–12 November 2026</h4>
            <p>Improved Appointments & Attendance board reporting, first-page executive summaries, PDF register/chart/pictograph variants, outcome reconciliation and separate supporting registers.</p>
          </section>
          <section><h4>September–October 2026</h4>
            <p>Established the GitHub/Codespaces prototype and developed appointment, dashboard, self-booking, welfare, SMS, safety and reporting workflows alongside the IT integration and handover notes.</p>
          </section>
        </div>
        <h3>Repository commit history</h3>
        <p>This view shows dated, saved Git changes only. It does not include uncommitted work or confirm that production integrations and independent PDF testing are complete.</p>
        <div className="it-history-controls">
          <label>Month
            <select value={historyMonth} onChange={event=>{setHistoryMonth(event.target.value);setCommitLimit(80);}}>
              <option>All months</option>
              {historyMonths.map(month=><option key={month} value={month}>{new Date(month+"-01T12:00:00").toLocaleDateString("en-AU",{month:"long",year:"numeric"})}</option>)}
            </select>
          </label>
          <label>Search commits
            <input type="search" value={commitSearch} onChange={event=>{setCommitSearch(event.target.value);setCommitLimit(80);}} placeholder="Search date, commit ID or change"/>
          </label>
          <button type="button" className="secondary-button" onClick={()=>window.print()}>Print Development History / Save as PDF</button>
        </div>
        <p className="it-history-count">Showing {Math.min(commitLimit,historyCommits.length)} of {historyCommits.length} matching commits</p>
        <div className="it-history-table-wrap">
          <table className="it-history-table">
            <thead><tr><th>Date</th><th>Git commit</th><th>Main change</th></tr></thead>
            <tbody>
              {historyCommits.slice(0,commitLimit).map(commit=><tr key={commit.sha}>
                <td>{commit.date}</td>
                <td><a href={`https://github.com/ronstarrrrr/Client-Engagement-System-/commit/${commit.sha}`} target="_blank" rel="noopener noreferrer">{commit.sha}</a></td>
                <td>{commit.message}</td>
              </tr>)}
              {historyCommits.length===0&&<tr><td colSpan={3}>No commits match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        {commitLimit<historyCommits.length&&<button type="button" className="secondary-button" onClick={()=>setCommitLimit(n=>Math.min(n+100,historyCommits.length))}>Show more commits</button>}
        <p className="it-history-footnote">Information captured from the private GitHub repository through {developmentHistorySnapshotDate}. Newer commits require refreshing the development history snapshot. Production SMS, Outlook/Graph, Entra ID and secure shared records are still future integrations.</p>
      </section>}

      <article className="panel">
        <p className="eyebrow">TECHNICAL HANDOVER DOCUMENTATION</p>
        <h3>Detailed implementation plan</h3>
        <p>The complete working strategy is maintained in the private GitHub repository under <code>docs/IT-Software-Strategy/</code>. It includes architecture, Microsoft 365 integration, financial counselling workflows, rollout stages, responsibilities and an outstanding decisions register.</p>
        <p><strong>Project author:</strong> Ron Sharma</p>
        <p><strong>Status:</strong> Proposed approach for discussion; no production integration or supplier approval is implied.</p>
      </article>
    </section>
  );
}
