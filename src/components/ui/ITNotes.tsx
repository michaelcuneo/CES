import { useId, useState } from "react";
import { createPortal } from "react-dom";
import { itNotesByPage, type ITNotesPageKey } from "../../data/itNotes";
import "./ITNotes.css";

type Props = {
  pageKey: ITNotesPageKey;
};

export default function ITNotes({ pageKey }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const pdfPath = pageKey === "settings" ? "/docs/Settings-IT-Functional-Notes.pdf" : pageKey === "reporting" ? "/docs/Reporting-IT-Functional-Notes.pdf" : null;
  const historyPdf = "/docs/Client-Engagement-Development-History.pdf";
  const panelId = useId();
  const notes = itNotesByPage[pageKey];

  if (!notes) {
    return null;
  }

  return (
    <div className="it-notes-wrap">
      <button
        type="button"
        className="it-notes-toggle"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => {
          setIsOpen((current) => !current);
          if (isMinimized) {
            setIsMinimized(false);
          }
        }}
      >
        IT Notes
      </button>
      {pageKey === "settings" && (
        <button type="button" className="it-notes-toggle it-history-toggle" aria-expanded={showHistory} onClick={() => setShowHistory(open => !open)}>
          Development History
        </button>
      )}
      {pageKey === "settings" && showHistory && createPortal(
        <div className="it-history-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setShowHistory(false); }}>
          <section className="it-history-dialog" role="dialog" aria-modal="true" aria-label="Development History">
            <header className="it-history-dialog-header">
              <div><strong>Client Engagement System — Development History</strong><p>GitHub development record, updated through the latest published snapshot</p></div>
              <button type="button" aria-label="Close Development History" onClick={() => setShowHistory(false)}>Close ×</button>
            </header>
            <div className="it-history-dialog-actions">
              <a href={historyPdf} target="_blank" rel="noopener noreferrer">View PDF</a>
              <a href={historyPdf} download="Client-Engagement-Development-History.pdf">Download PDF</a>
            </div>
            <iframe className="it-history-pdf-preview" title="Development History PDF" src={historyPdf + "#toolbar=1&view=FitH"} />
          </section>
        </div>,
        document.body
      )}
      {pageKey === "login-access" && (
        <button type="button" className="it-notes-about-trigger" onClick={() => window.dispatchEvent(new Event("open-login-about"))}>
          About Ozzy Mate
        </button>
      )}

      {isOpen && (
        <aside
          id={panelId}
          className={`it-notes-panel ${pdfPath ? "has-pdf" : ""} ${isMinimized ? "is-minimized" : ""}`}
          role="dialog"
          aria-label={`${notes.title} IT notes`}
        >
          <div className="it-notes-header">
            <strong>IT Notes — {notes.title}</strong>
            <div className="it-notes-actions">
              <button
                type="button"
                className="it-notes-icon-button"
                aria-label="Minimise IT Notes"
                onClick={() => setIsMinimized(true)}
              >
                −
              </button>
              <button
                type="button"
                className="it-notes-icon-button"
                aria-label="Close IT Notes"
                onClick={() => {
                  setIsOpen(false);
                  setIsMinimized(false);
                }}
              >
                ×
              </button>
            </div>
          </div>

          {isMinimized ? (
            <div className="it-notes-minimized">
              <span>{notes.summary}</span>
              <button
                type="button"
                className="it-notes-expand-button"
                onClick={() => {
                  setIsMinimized(false);
                  setIsOpen(true);
                }}
              >
                Open
              </button>
            </div>
          ) : pageKey === "self-booking" ? (
            <div className="it-self-booking-pdf">
              <p><strong>Self-Booking Portal — IT Functional Handover</strong></p>
              <p>Complete functional requirements, staff/client workflows, every setting, business rules, security, reporting and acceptance tests.</p>
              <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:10}}>
                <a href="/docs/Self-Booking-Portal-IT-Functional-Handover.pdf" target="_blank" rel="noreferrer">Open full PDF</a>
                <a href="/docs/Self-Booking-Portal-IT-Functional-Handover.pdf" download="Self-Booking-Portal-IT-Functional-Handover.pdf">Download PDF</a>
              </div>
              <iframe title="Self-Booking Portal IT handover PDF" src="/docs/Self-Booking-Portal-IT-Functional-Handover.pdf" style={{width:"100%",height:"min(68vh,760px)",border:"1px solid #d5e1e9",borderRadius:8}} />
            </div>
          ) : pageKey === "bookings" || pageKey === "pending-bookings" ? (
            <div className="it-booking-pdf" style={{overflowY:"auto",maxHeight:"72vh",lineHeight:1.55}}>
              <p><strong>{pageKey === "bookings" ? "Bookings" : "Pending Bookings"} — IT Functional Notes</strong></p>
              <p>Functional handover for IT assessment · Ron Sharma · 18 November 2026</p>
              <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:10}}>
                <a href={pageKey === "bookings" ? "/docs/Bookings-IT-Functional-Notes.pdf" : "/docs/Pending-Bookings-IT-Functional-Notes.pdf"} target="_blank" rel="noreferrer">View PDF</a>
                <a href={pageKey === "bookings" ? "/docs/Bookings-IT-Functional-Notes.pdf" : "/docs/Pending-Bookings-IT-Functional-Notes.pdf"} download={pageKey === "bookings" ? "Bookings-IT-Functional-Notes.pdf" : "Pending-Bookings-IT-Functional-Notes.pdf"}>Download PDF</a>
              </div>
              <iframe title={pageKey === "bookings" ? "Bookings IT functional notes PDF" : "Pending Bookings IT functional notes PDF"} src={pageKey === "bookings" ? "/docs/Bookings-IT-Functional-Notes.pdf" : "/docs/Pending-Bookings-IT-Functional-Notes.pdf"} style={{width:"100%",height:"min(68vh,760px)",border:"1px solid #d5e1e9",borderRadius:8}} />
            </div>
          ) : pageKey === "confirmed-bookings" ? (
            <div className="it-confirmed-pdf" style={{overflowY:"auto",maxHeight:"72vh",lineHeight:1.55}}>
              <p><strong>Confirmed Bookings — IT Functional Notes</strong></p>
              <p>Reviewed Confirmed Bookings handover · Ron Sharma · 18 November 2026</p>
              <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:10}}>
                <a href="/docs/Confirmed-Bookings-IT-Functional-Notes.pdf" target="_blank" rel="noreferrer">View PDF</a>
                <a href="/docs/Confirmed-Bookings-IT-Functional-Notes.pdf" download="Confirmed-Bookings-IT-Functional-Notes.pdf">Download PDF</a>
              </div>
              <iframe title="Confirmed Bookings IT functional notes PDF" src="/docs/Confirmed-Bookings-IT-Functional-Notes.pdf" style={{width:"100%",height:"min(68vh,760px)",border:"1px solid #d5e1e9",borderRadius:8}} />
            </div>
          ) : pageKey === "welfare" ? (
            <div className="it-welfare-pdf" style={{overflowY:"auto",maxHeight:"72vh",lineHeight:1.55}}>
              <p><strong>Welfare — IT Functional Notes</strong></p>
              <p>Reviewed Welfare handover · Ron Sharma · 18 November 2026</p>
              <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:10}}>
                <a href="/docs/Welfare-IT-Functional-Notes.pdf" target="_blank" rel="noreferrer">View PDF</a>
                <a href="/docs/Welfare-IT-Functional-Notes.pdf" download="Welfare-IT-Functional-Notes.pdf">Download PDF</a>
              </div>
              <iframe title="Welfare IT functional notes PDF" src="/docs/Welfare-IT-Functional-Notes.pdf" style={{width:"100%",height:"min(68vh,760px)",border:"1px solid #d5e1e9",borderRadius:8}} />
            </div>
          ) : pageKey === "settings" ? (
            <div className="it-settings-pdf" style={{overflowY:"auto",maxHeight:"72vh",lineHeight:1.55}}>
              <p><strong>Settings — IT Functional Notes</strong></p>
              <p>Reviewed handover · Ron Sharma · 18 November 2026</p>
              <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:10}}>
                <a href="/docs/Settings-IT-Functional-Notes.pdf" target="_blank" rel="noreferrer">View PDF</a>
                <a href="/docs/Settings-IT-Functional-Notes.pdf" download="Settings-IT-Functional-Notes.pdf">Download PDF</a>
              </div>
              <iframe title="Settings IT functional notes PDF" src="/docs/Settings-IT-Functional-Notes.pdf" style={{width:"100%",height:"min(68vh,760px)",border:"1px solid #d5e1e9",borderRadius:8}} />
            </div>
          ) : pageKey === "reporting" ? (
            <div className="it-reporting-pdf" style={{overflowY:"auto",maxHeight:"72vh",lineHeight:1.55}}>
              <p><strong>Reporting — IT Functional Notes</strong></p>
              <p>Reviewed handover · Ron Sharma · 18 November 2026</p>
              <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:10}}>
                <a href="/docs/Reporting-IT-Functional-Notes.pdf" target="_blank" rel="noreferrer">View PDF</a>
                <a href="/docs/Reporting-IT-Functional-Notes.pdf" download="Reporting-IT-Functional-Notes.pdf">Download PDF</a>
              </div>
              <iframe title="Reporting IT functional notes PDF" src="/docs/Reporting-IT-Functional-Notes.pdf" style={{width:"100%",height:"min(68vh,760px)",border:"1px solid #d5e1e9",borderRadius:8}} />
            </div>
          ) : pageKey === "dashboard" ? (
            <div className="it-dashboard-functional-notes" style={{overflowY:"auto",maxHeight:"72vh",lineHeight:1.55}}>
              <div className="it-notes-pdf-first" style={{marginBottom:16}}>
                <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:10}}>
                  <a href="/docs/Dashboard-IT-Functional-Handover.pdf" target="_blank" rel="noreferrer">View PDF</a>
                  <a href="/docs/Dashboard-IT-Functional-Handover.pdf" download="Dashboard-IT-Functional-Handover.pdf">Download PDF</a>
                </div>
                <iframe title="Dashboard IT functional handover PDF" src="/docs/Dashboard-IT-Functional-Handover.pdf" style={{width:"100%",height:"min(62vh,700px)",border:"1px solid #d5e1e9",borderRadius:8}} />
              </div>
              <p><strong>Dashboard — IT Functional Notes</strong></p>
              <p>Prototype design, rules and linked Settings</p>
              <section><h3>1. What the Dashboard is</h3><p>The Dashboard is the financial counsellor’s daily starting screen. It shows appointment activity, work requiring attention and shortcuts into the relevant Client Engagement System tabs. It is a navigational overview</p><p>The screen has four summary cards (Pending, Confirmed, No Shows and Welfare), a date-period selector, a filterable Appointments section and a hideable SMS &amp; Alerts section. Book Now and Create SMS are shortcuts only; detailed requirements belong in their own IT Notes.</p></section><section><h3>2. Appointment table versus action controls</h3><p>The appointment filter (All / Pending / Confirmed / No Show / Welfare) only chooses which records are visible. “Favourite appointment actions” are different: they are per-row operational buttons. Staff can also open the booking’s own tab, so these extra Dashboard buttons must remain optional.</p><p>Action settings currently list Attended, Confirm, Feedback, No Show, Rebook, Welfare, Safety and Cancel. “Show” determines whether an eligible button is displayed; “Favourite” visually highlights it; up/down changes its position. Status eligibility must come from the shared action rule rather than the setting alone. Feedback generally opens the booking’s detailed workflow. Do not implement separate business rules in the Dashboard.</p><p>Recommended simplification for IT review: one on/off switch for “Show appointment Quick Actions” and one compact “Choose and order actions” control; avoid duplicating independent action settings in Dashboard and Pending. This is a proposed refinement, not yet a completed code change.</p></section>
              <section>
                <h3>3. Settings → Dashboard Preferences (screen order)</h3>
                <div style={{overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
                    <thead><tr><th scope="col" style={{textAlign:"left"}}>Settings group</th><th scope="col" style={{textAlign:"left"}}>Controls and expected effect</th></tr></thead>
                    <tbody><tr><th scope="row">Dashboard Tables / action display</th><td>Show appointment Quick Actions: on/off for the Appointments table; Favourite action choices: Show, Favourite, ordering. Actions change records; filters do not.</td></tr>
<tr><th scope="row">Activity lists</th><td>Show/hide and arrange Appointments and SMS &amp; Alerts panels; set 3 / 5 / 10 rows per appointment table; refresh choice Manual / 5 / 10 / 15 minutes (live timed refresh requires validation).</td></tr>
<tr><th scope="row">Client rows</th><td>Client Contact Display: Name Only / Telephone Below / Telephone Beside; client prefix Financial Counselling / FC / None; switches for phone, email and additional title. Apply access restrictions; avoid exposing contacts to unauthorised staff.</td></tr>
<tr><th scope="row">Summary cards</th><td>Preview, hide, rearrange and Reset Summary Cards. Card count visibility and descriptions are separate preferences.</td></tr>
<tr><th scope="row">Default View</th><td>Reset to Default restores the Dashboard preferences/card layout. Confirm the reset scope and do not erase client records.</td></tr>
<tr><th scope="row">Personalisation: display</th><td>Comfortable/Compact spacing; Standard/Compact card size; show descriptions; status colours; show numerical card counts.</td></tr>
<tr><th scope="row">Personalisation: alerts</th><td>Show unread SMS, Welfare alerts and Safety alerts are three independent switches within the hideable SMS &amp; Alerts panel. If all are off, show an explanatory empty state.</td></tr>
<tr><th scope="row">Theme &amp; Appearance</th><td>Theme gallery and live preview; advanced font, text size, density, corners, card style and background. Accessibility controls should be applied consistently and meet contrast/keyboard requirements.</td></tr>
<tr><th scope="row">Branding &amp; Profile</th><td>Visual branding and profile preferences are separate from clinical/booking rules. Use per-user storage and authorised asset controls in production.</td></tr></tbody>
                  </table>
                </div>
              </section>
              <section>
                <h3>4. Ownership and scope boundaries</h3>
                <p>Dashboard owns presentation, personalisation, filtering, notification summaries and navigation. Bookings, Pending, Confirmed, SMS, Welfare, Safety and Reporting own their respective workflow validation and record history. Book Now and Create SMS remain one-line shortcuts here; detailed delivery instructions are intentionally left to those separate tab IT Notes.</p>
              </section>
              <p style={{fontSize:12,opacity:.7}}>Ron Sharma · 18 November 2026 · FCIF Client Engagement System</p>
            </div>
          ) : pageKey === "sms-email" ? (
            <div className="it-sms-functional-notes" style={{overflowY:"auto",maxHeight:"72vh",lineHeight:1.55}}>
              <div className="it-notes-pdf-first" style={{marginBottom:16}}>
                <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:10}}>
                  <a href="/docs/SMS-IT-Functional-Notes.pdf" target="_blank" rel="noreferrer">View PDF</a>
                  <a href="/docs/SMS-IT-Functional-Notes.pdf" download="SMS-IT-Functional-Notes.pdf">Download PDF</a>
                </div>
                <iframe title="SMS IT functional notes PDF" src="/docs/SMS-IT-Functional-Notes.pdf" style={{width:"100%",height:"min(62vh,700px)",border:"1px solid #d5e1e9",borderRadius:8}} />
              </div>
              <p><strong>SMS — IT Functional Notes</strong></p>
              <p>Prototype page, rules and linked Settings</p>
              <h3>1. What the SMS page is</h3>
              <p>The SMS page is the financial counsellor’s client messaging workspace. Staff use it to prepare messages, review communication history, identify unread replies and open client records. It is not a separate client database.</p>
              <p>The page contains Create SMS, Message Viewer, three SMS summary cards, Communication Record and SMS Reports. Pending and Confirmed Bookings can provide shortcuts into the relevant client conversation.</p>
              <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
                <thead><tr><th scope="col">Screen area</th><th scope="col">What it does / expected behaviour</th></tr></thead>
                <tbody>
                  <tr><th scope="row">Create SMS</th><td>Search for a saved client or manually enter a mobile and optional name. Choose a reusable template or write a message. Create/edit templates as authorised. Feedback requests have their own detailed IT Notes.</td></tr>
                  <tr><th scope="row">Message Viewer</th><td>Read messages for the current client or selected View filter. Show name, sent/received direction, date/time, message and status. Subtle colours distinguish outgoing and incoming messages. Clear view blanks the pane; selecting the client again restores messages.</td></tr>
                  <tr><th scope="row">Hide / Show viewer</th><td>Hide Message Viewer without erasing its messages. When hidden, open Communication Record automatically and display its conversation history. A Show Message Viewer control restores the panel; save the visibility preference. This is now in the prototype.</td></tr>
                  <tr><th scope="row">SMS summary cards</th><td>SMS Sent, SMS Received and Unread / Action Required show counts. Clicking a card applies the corresponding view. Staff can rearrange, hide and restore cards.</td></tr>
                  <tr><th scope="row">Communication Record</th><td>Shows a summary of all client communications and helps with reporting</td></tr>
                  <tr><th scope="row">SMS Reports</th><td></td></tr>
                </tbody>
              </table></div>
              <h3>4. Settings and production connections</h3>
              <p>Communication Settings controls availability, approved templates and feedback-related messaging. Page-specific display controls handle the View filter, summary card arrangement, and visibility of Message Viewer, Communication Record and SMS Reports. Hiding a section must not affect records or delivery rules.</p>
              <p>For production, IT must connect an approved two-way SMS provider, inbound replies, delivery/failure updates, role-based access and centrally secured records. Provider setup, consent and policy approval must occur before actual messages are sent.</p>
              <p>Call function is being considered but may need to await scale grant due to scope</p>
              <p style={{fontSize:12,opacity:.7}}>Ron Sharma · 18 November 2026 · FCIF Client Engagement System</p>
            </div>
          ) : (
            <>
              <p className="it-notes-section-label">Demo functionality</p>
              <p>{notes.demo}</p>

              <p className="it-notes-section-label">Future IT requirements</p>
              <p>{notes.future}</p>

              <><p className="it-notes-section-label">Status</p><p className="it-notes-status">{notes.status}</p></>
            </>
          )}
        </aside>
      )}
    </div>
  );
}
