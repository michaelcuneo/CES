import { useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import { readWelfareAutomationRules, saveWelfareAutomationRules, defaultWelfareAutomationRules, type WelfareAutomationRules } from "../../services/bookings/welfareAutomationStore";

type WelfareTab = "No Show" | "Welfare" | "Safety";
type WelfareListRow = { id: number; name: string; active: boolean };
type WelfareSettingsState = {
  noShow: {
    threshold: number;
    requireApproval: boolean;
    reasons: WelfareListRow[];
    requireComments: boolean;
    overrideRoles: string[];
    unresolvedFor: string;
    keepHistory: boolean;
    reviewMissedAfter: string;
    cancellationRebooking: string;
    offerPortalOnlyIfAvailable: boolean;
  };
  welfare: {
    followUpStart: string;
    timeframe: string;
    allowSecondFollowUp: boolean;
    secondFollowUpAfter: string;
    outcomes: WelfareListRow[];
    requireClosingComments: boolean;
    allowRebooking: boolean;
    rebookingStatus: string;
    closureRoles: string[];
    autoFollowUpTiming: string;
    contactMethod: string;
    skipUnsafeContact: boolean;
  };
  safety: {
    flagTypes: WelfareListRow[];
    restrictRebooking: boolean;
    requireApproval: boolean;
    approvalRoles: string[];
    bookingConditions: string[];
    communication: Record<string, boolean>;
    addRoles: string[];
    removeRoles: string[];
    overrideRoles: string[];
    showOnOpen: boolean;
    showOnRebooking: boolean;
  };
};

const NO_SHOW_ROLES = ["Financial Counsellor", "Manager", "Admin"];
const SAFETY_ROLES = ["Manager", "Admin"];
const ALL_ROLES = ["Financial Counsellor", "Manager", "Admin"];
const BOOKING_CONDITIONS = ["Phone only", "Two staff required", "Site restriction", "No face-to-face", "Manager approval", "Other"];

function makeRows(names: string[]): WelfareListRow[] {
  return names.map((name, index) => ({ id: index + 1, name, active: true }));
}

function defaultWelfareSettings(): WelfareSettingsState {
  return {
    noShow: {
      threshold: 2,
      requireApproval: false,
      reasons: makeRows(["No response / did not attend", "Client cancelled", "Client unwell", "Transport issue", "Client unavailable", "Other"]),
      requireComments: false,
      overrideRoles: ["Manager", "Admin"],
      unresolvedFor: "14 days",
      keepHistory: true,
      reviewMissedAfter: "1 day after appointment",
      cancellationRebooking: "Suggest rebooking link (staff review)",
      offerPortalOnlyIfAvailable: true
    },
    welfare: {
      followUpStart: "Suggested after No Show",
      timeframe: "Within 1 day",
      allowSecondFollowUp: false,
      secondFollowUpAfter: "3 days",
      outcomes: makeRows(["Waiting for response", "Client responded", "Rebooked", "No response", "Referred", "Closed", "No further action"]),
      requireClosingComments: true,
      allowRebooking: true,
      rebookingStatus: "Pending",
      closureRoles: [...ALL_ROLES],
      autoFollowUpTiming: "1 day after No Show",
      contactMethod: "Create staff follow-up task",
      skipUnsafeContact: true
    },
    safety: {
      flagTypes: makeRows(["Aggression / abuse", "Threats", "Incident report linked", "Inappropriate contact", "Special conditions", "Other"]),
      restrictRebooking: true,
      requireApproval: true,
      approvalRoles: [...SAFETY_ROLES],
      bookingConditions: [],
      communication: {
        "Block selected SMS": false,
        "Block selected phone contact": false,
        "Block email": false,
        "Allow welfare-only contact": false
      },
      addRoles: [...ALL_ROLES],
      removeRoles: [...SAFETY_ROLES],
      overrideRoles: [...SAFETY_ROLES],
      showOnOpen: true,
      showOnRebooking: true
    }
  };
}

function WelfareSwitch({ label, checked, onChange, locked = false }: { label: string; checked: boolean; onChange?: (enabled: boolean) => void; locked?: boolean }) {
  return (
    <div className="welfare-setting-switch">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        aria-disabled={locked}
        disabled={locked}
        className={`people-access-switch ${checked ? "is-on" : ""}`}
        onClick={() => onChange?.(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

function RoleChoices({ label, options, selected, onChange }: { label: string; options: string[]; selected: string[]; onChange: (next: string[]) => void }) {
  return (
    <fieldset className="welfare-role-choices">
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <label key={option}>
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={(event) => onChange(event.target.checked ? [...selected, option] : selected.filter((item) => item !== option))}
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function EditableList({ title, rows, onChange }: { title: string; rows: WelfareListRow[]; onChange: (rows: WelfareListRow[]) => void }) {
  function addRow() {
    const nextId = Math.max(0, ...rows.map((row) => row.id)) + 1;
    onChange([...rows, { id: nextId, name: "New item", active: true }]);
  }

  return (
    <div className="welfare-editable-list">
      <div className="welfare-list-heading">
        <h4>{title}</h4>
        <button type="button" className="secondary-button" onClick={addRow}>Add {title === "Reasons" ? "reason" : title === "Outcomes" ? "outcome" : "type"}</button>
      </div>
      <div className="welfare-list-table">
        {rows.map((row) => (
          <div className={`welfare-list-row ${row.active ? "" : "is-inactive"}`} key={row.id}>
            <input
              aria-label={`Edit ${title.toLowerCase()} item`}
              value={row.name}
              onChange={(event) => onChange(rows.map((item) => item.id === row.id ? { ...item, name: event.target.value } : item))}
            />
            <span className={`people-access-status ${row.active ? "active" : "inactive"}`}>{row.active ? "Active" : "Inactive"}</span>
            <button
              type="button"
              aria-label={`${row.active ? "Disable" : "Enable"} ${row.name}`}
              onClick={() => onChange(rows.map((item) => item.id === row.id ? { ...item, active: !item.active } : item))}
            >
              {row.active ? "Disable" : "Enable"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingSelect({ label, value, options, onChange }: { label: string; value: string | number; options: (string | number)[]; onChange: (value: string) => void }) {
  return (
    <label className="welfare-setting-select">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

export default function WelfareSettings({ onBack, active }: { onBack: () => void; active: boolean }) {
  const [activeTab, setActiveTab] = useState<WelfareTab>("No Show");
  const [timedRules,setTimedRules]=useState<WelfareAutomationRules>(readWelfareAutomationRules);
  const [automationNotice,setAutomationNotice]=useState("");
  const [settings, setSettings] = useState<WelfareSettingsState>(defaultWelfareSettings);
  const [savedSettings, setSavedSettings] = useState<WelfareSettingsState>(defaultWelfareSettings);
  const hasUnsavedChanges = JSON.stringify(settings) !== JSON.stringify(savedSettings);

  function updateNoShow(update: Partial<WelfareSettingsState["noShow"]>) {
    setSettings((current) => ({ ...current, noShow: { ...current.noShow, ...update } }));
  }

  function updateWelfare(update: Partial<WelfareSettingsState["welfare"]>) {
    setSettings((current) => ({ ...current, welfare: { ...current.welfare, ...update } }));
  }

  function updateSafety(update: Partial<WelfareSettingsState["safety"]>) {
    setSettings((current) => ({ ...current, safety: { ...current.safety, ...update } }));
  }

  function resetToDefault() {
    const resetRules: WelfareAutomationRules={ ...defaultWelfareAutomationRules };
    setTimedRules(resetRules);saveWelfareAutomationRules(resetRules);
    const defaults = defaultWelfareSettings();
    setSettings(defaults);
    setSavedSettings(defaults);
  }

  const noShow = settings.noShow;
  const welfare = settings.welfare;
  const safety = settings.safety;

  return (
    <section className="welfare-settings-page" hidden={!active}>
      <PageHeader
        title="Welfare Settings"
        description="Manage No Show, Welfare and Safety rules."
        action={<button type="button" className="secondary-button" onClick={onBack}>Back to Settings</button>}
      />

      <div className="workflow-display-tabs" role="tablist" aria-label="Welfare settings sections">
        {(["No Show", "Welfare", "Safety"] as WelfareTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            className={`workflow-tab ${activeTab === tab ? "is-active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "No Show" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>No Show</h2><p>Set how missed appointments are managed.</p></div>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">RULES</p>
            <h3>No Show threshold</h3>
            <div className="welfare-setting-grid">
              <SettingSelect label="No Show Warning Threshold" value={noShow.threshold} options={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} onChange={(value) => updateNoShow({ threshold: Number(value) })} />
              <p className="welfare-helper">Show a warning after this number of No Shows.</p>
            </div>
            <WelfareSwitch label="Require approval before rebooking after threshold" checked={noShow.requireApproval} onChange={(enabled) => updateNoShow({ requireApproval: enabled })} />
            <WelfareSwitch label="Require comments for No Show" checked={noShow.requireComments} onChange={(enabled) => updateNoShow({ requireComments: enabled })} />
            <p className="welfare-helper">Require staff to enter a comment when recording a No Show.</p>
            <WelfareSwitch label="Keep original No Show record when client is rebooked" checked={noShow.keepHistory} locked />
            <p className="welfare-helper">Rebooking should not remove the original No Show from history.</p>
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">FUTURE AUTOMATION · CONFIGURATION PREVIEW</p>
            <h3>Missed appointment &amp; cancellation rules</h3>
            <SettingSelect label="Flag overdue appointments for staff review" value={noShow.reviewMissedAfter} options={["Off","1 hour after appointment","Same day after appointment","1 day after appointment","2 days after appointment"]} onChange={value=>updateNoShow({reviewMissedAfter:value})}/>
            <p className="welfare-helper">Recommended: one day after the appointment. Never automatically classify a client as a No Show without checking their attendance, cancellation and rescheduling history.</p>
            <SettingSelect label="When a client cancels" value={noShow.cancellationRebooking} options={["No automatic action","Suggest rebooking link (staff review)","Offer approved self-booking link automatically"]} onChange={value=>updateNoShow({cancellationRebooking:value})}/>
            <WelfareSwitch label="Only offer the link when a published Self-Booking slot is available" checked={noShow.offerPortalOnlyIfAvailable} onChange={value=>updateNoShow({offerPortalOnlyIfAvailable:value})}/>
            <p className="welfare-helper">Do not automatically allocate a new appointment. Check contact consent, communication safety restrictions and available appointment slots first. No automatic link or message is sent by this prototype.</p>
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">TIMED RULES · DEMO</p>
            <h3>Pending to No Show</h3>
            <SettingSelect label="Move unresolved Pending after scheduled appointment" value={timedRules.pendingNoShowAfter} options={["Off","End of day","24 hours","48 hours"]} onChange={value=>setTimedRules(current=>({...current,pendingNoShowAfter:value as WelfareAutomationRules["pendingNoShowAfter"]}))}/>
            <SettingSelect label="Queue welfare follow-up for unresolved No Shows" value={timedRules.noShowWelfareAfter} options={["Off","3 days","7 days"]} onChange={value=>setTimedRules(current=>({...current,noShowWelfareAfter:value as WelfareAutomationRules["noShowWelfareAfter"]}))}/>
            <SettingSelect label="Close unresolved active Welfare queue after" value={timedRules.welfareCloseAfter} options={["Off","3 days","7 days","14 days"]} onChange={value=>setTimedRules(current=>({...current,welfareCloseAfter:value as WelfareAutomationRules["welfareCloseAfter"]}))}/>
            <SettingSelect label="Welfare SMS action (demo; never sends automatically)" value={timedRules.welfareSmsAction} options={["Off","Prepare SMS for staff review"]} onChange={value=>setTimedRules(current=>({...current,welfareSmsAction:value as WelfareAutomationRules["welfareSmsAction"]}))}/>
            <WelfareSwitch label="Record a rebooked No Show as a No Show outcome in reporting" checked={timedRules.rebookingCountsAsNoShow} onChange={value=>setTimedRules(current=>({...current,rebookingCountsAsNoShow:value}))}/>
            <p className="welfare-helper">End of day means the following calendar day. No Show to Welfare is measured from the original appointment; closure is measured from the Welfare queue start. Closed cases remain in history. These demo rules run when the app opens—not continuously—and never send actual SMS. Staff must review attendance, consent and safety before contacting clients. Production requires a secure scheduler.</p>
            <button type="button" className="primary-button" onClick={()=>{saveWelfareAutomationRules(timedRules);setAutomationNotice("Timed workflow defaults saved for the demo.");}}>Save Timed Rules</button>
            <p role="status">{automationNotice}</p>
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">REASONS</p>
            <h3>Available No Show reasons</h3>
            <EditableList title="Reasons" rows={noShow.reasons} onChange={(reasons) => updateNoShow({ reasons })} />
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">PERMISSIONS & FOLLOW-UP</p>
            <h3>Warning and unresolved activity</h3>
            <RoleChoices label="Who can override a No Show warning?" options={NO_SHOW_ROLES} selected={noShow.overrideRoles} onChange={(overrideRoles) => updateNoShow({ overrideRoles })} />
            <SettingSelect label="Keep unresolved No Shows active for" value={noShow.unresolvedFor} options={["7 days", "14 days", "30 days", "Until manually closed"]} onChange={(unresolvedFor) => updateNoShow({ unresolvedFor })} />
          </article>
        </div>
      )}

      {activeTab === "Welfare" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>Welfare</h2><p>Set how welfare follow-up is managed.</p></div>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">FOLLOW-UP</p>
            <h3>Follow-up rules</h3>
            <div className="welfare-setting-grid">
              <SettingSelect label="How should Welfare follow-up start?" value={welfare.followUpStart} options={["Manual only", "Suggested after No Show", "Automatic after No Show"]} onChange={(followUpStart) => updateWelfare({ followUpStart })} />
              <SettingSelect label="Suggested follow-up timeframe" value={welfare.timeframe} options={["Same day", "Within 1 day", "Within 2 days", "Within 3 days", "Custom"]} onChange={(timeframe) => updateWelfare({ timeframe })} />
            </div>
            <WelfareSwitch label="Allow second follow-up" checked={welfare.allowSecondFollowUp} onChange={(enabled) => updateWelfare({ allowSecondFollowUp: enabled })} />
            {welfare.allowSecondFollowUp && (
              <SettingSelect label="Second follow-up after" value={welfare.secondFollowUpAfter} options={["1 day", "2 days", "3 days", "5 days", "7 days"]} onChange={(secondFollowUpAfter) => updateWelfare({ secondFollowUpAfter })} />
            )}
            <p className="welfare-helper">This is a prototype rule only. It does not send messages automatically.</p>
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">FUTURE AUTOMATION · CONFIGURATION PREVIEW</p>
            <h3>Welfare follow-up automation</h3>
            <SettingSelect label="Schedule follow-up after a recorded No Show" value={welfare.autoFollowUpTiming} options={["Off","Same day","1 day after No Show","2 days after No Show","3 days after No Show"]} onChange={value=>updateWelfare({autoFollowUpTiming:value})}/>
            <SettingSelect label="Automatic follow-up action" value={welfare.contactMethod} options={["Create staff follow-up task","Prepare SMS draft for approval","Prepare email draft for approval"]} onChange={value=>updateWelfare({contactMethod:value})}/>
            <WelfareSwitch label="Require staff review if safe contact preferences are unknown or restricted" checked={welfare.skipUnsafeContact} onChange={value=>updateWelfare({skipUnsafeContact:value})}/>
            <p className="welfare-helper">Recommended: create a staff task one day after a recorded No Show. Contact must only be sent through approved channels after consent and safety checks. These selectors are design-only; no scheduler, SMS or background automation is running.</p>
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">OUTCOMES</p>
            <h3>Welfare outcomes</h3>
            <EditableList title="Outcomes" rows={welfare.outcomes} onChange={(outcomes) => updateWelfare({ outcomes })} />
            <WelfareSwitch label="Require comments when closing Welfare" checked={welfare.requireClosingComments} onChange={(enabled) => updateWelfare({ requireClosingComments: enabled })} />
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">REBOOKING & PERMISSIONS</p>
            <h3>Rebooking from Welfare</h3>
            <SettingSelect label="Rebook within (days)" value={timedRules.welfareRebookWithinDays} options={[3,7,14,21,30,60]} onChange={value=>setTimedRules(current=>({...current,welfareRebookWithinDays:Number(value)}))}/>
            <p className="welfare-helper">Default is 14 days from when you start rebooking. This limits available slots for a Welfare rebooking; the original No Show remains in history.</p>
            <button type="button" className="secondary-button" onClick={()=>{saveWelfareAutomationRules(timedRules);setAutomationNotice("Welfare rebooking window saved.");}}>Save Rebooking Window</button>
            <p role="status">{automationNotice}</p>
            <WelfareSwitch label="Allow rebooking directly from Welfare" checked={welfare.allowRebooking} onChange={(enabled) => updateWelfare({ allowRebooking: enabled })} />
            {welfare.allowRebooking && (
              <SettingSelect label="Default rebooking status" value={welfare.rebookingStatus} options={["Pending", "Confirmed"]} onChange={(rebookingStatus) => updateWelfare({ rebookingStatus })} />
            )}
            <RoleChoices label="Who can close Welfare activity?" options={ALL_ROLES} selected={welfare.closureRoles} onChange={(closureRoles) => updateWelfare({ closureRoles })} />
          </article>
        </div>
      )}

      {activeTab === "Safety" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>Safety</h2><p>Set how client safety concerns affect future contact and bookings.</p><span>Safety is client-level, not appointment-level.</span></div>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">SAFETY FLAGS</p>
            <h3>Safety flag types</h3>
            <EditableList title="Types" rows={safety.flagTypes} onChange={(flagTypes) => updateSafety({ flagTypes })} />
            <WelfareSwitch label="Restrict rebooking when a Safety flag is active" checked={safety.restrictRebooking} onChange={(enabled) => updateSafety({ restrictRebooking: enabled })} />
            <WelfareSwitch label="Require approval before booking a client with an active Safety flag" checked={safety.requireApproval} onChange={(enabled) => updateSafety({ requireApproval: enabled })} />
            <RoleChoices label="Who can approve restricted bookings?" options={ALL_ROLES} selected={safety.approvalRoles} onChange={(approvalRoles) => updateSafety({ approvalRoles })} />
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">BOOKING CONDITIONS</p>
            <h3>Special booking conditions</h3>
            <RoleChoices label="Select conditions to apply" options={BOOKING_CONDITIONS} selected={safety.bookingConditions} onChange={(bookingConditions) => updateSafety({ bookingConditions })} />
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">CONTACT</p>
            <h3>Communication Restrictions</h3>
            {Object.entries(safety.communication).map(([label, checked]) => (
              <WelfareSwitch key={label} label={label} checked={checked} onChange={(enabled) => updateSafety({ communication: { ...safety.communication, [label]: enabled } })} />
            ))}
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">PERMISSIONS</p>
            <h3>Safety flag permissions</h3>
            <RoleChoices label="Who can add a Safety flag?" options={ALL_ROLES} selected={safety.addRoles} onChange={(addRoles) => updateSafety({ addRoles })} />
            <RoleChoices label="Who can remove a Safety flag?" options={ALL_ROLES} selected={safety.removeRoles} onChange={(removeRoles) => updateSafety({ removeRoles })} />
            <RoleChoices label="Who can override a Safety restriction?" options={ALL_ROLES} selected={safety.overrideRoles} onChange={(overrideRoles) => updateSafety({ overrideRoles })} />
          </article>
          <article className="panel welfare-settings-card">
            <p className="eyebrow">SAFETY WARNINGS</p>
            <h3>Record display</h3>
            <WelfareSwitch label="Show Safety warning whenever client record is opened" checked={safety.showOnOpen} onChange={(enabled) => updateSafety({ showOnOpen: enabled })} />
            <WelfareSwitch label="Show Safety warning during rebooking" checked={safety.showOnRebooking} onChange={(enabled) => updateSafety({ showOnRebooking: enabled })} />
            <p className="welfare-helper">Safety warnings should remain visible across Bookings, Pending, Confirmed and Welfare.</p>
          </article>
        </div>
      )}

      <article className="panel welfare-settings-card welfare-defaults-summary">
        <p className="eyebrow">DEFAULTS & PERMISSIONS</p>
        <h3>Defaults & Permissions</h3>
        <dl>
          <div><dt>Default No Show threshold</dt><dd>{noShow.threshold}</dd></div>
          <div><dt>Default Welfare follow-up timeframe</dt><dd>{welfare.timeframe}</dd></div>
          <div><dt>Default Safety approval requirement</dt><dd>{safety.requireApproval ? "Required" : "Not required"}</dd></div>
          <div><dt>Who can clear restrictions</dt><dd>{safety.removeRoles.join(", ") || "No roles selected"}</dd></div>
          <div><dt>Who can approve restricted bookings</dt><dd>{safety.approvalRoles.join(", ") || "No roles selected"}</dd></div>
        </dl>
      </article>

      <div className="welfare-settings-actions">
        <span role="status" aria-live="polite">{hasUnsavedChanges ? "Unsaved changes." : "Changes saved in this prototype."}</span>
        <button type="button" className="secondary-button" onClick={resetToDefault}>Reset to Default</button>
        <button type="button" className="primary-button" onClick={() => setSavedSettings(settings)}>Save Changes</button>
      </div>
    </section>
  );
}
