import { useEffect, useRef, useState, type Dispatch, type SetStateAction, type MouseEvent as ReactMouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { confirmedControls, readConfirmedControls, saveConfirmedControls, type ConfirmedControl } from "../../services/bookings/confirmedViewPreferences";
import { confirmedActionLabels, readConfirmedActionDefaults, saveConfirmedActionDefaults, readConfirmedRules, saveConfirmedRules, type ConfirmedAction } from "../../services/bookings/confirmedActionPreferences";
import PageHeader from "../../components/ui/PageHeader";
import CommunicationSettings from "./CommunicationSettings";
import DashboardPreferences from "./DashboardPreferences";
import ReportingControls from "./ReportingControls";
import WelfareSettings from "./WelfareSettings";
import { readBookingQuickActionDefaults, saveBookingQuickActionDefaults, resetBookingQuickActionDefaults, type BookingQuickActionDefaults } from "../../services/bookings/bookingQuickActionPreferences";
import ITSoftwareStrategy from "./ITSoftwareStrategy";
import SelfBookingSettings from "./SelfBookingSettings";
import SidebarPreferences from "./SidebarPreferences";
import {readPendingLayout,savePendingLayout,pendingColumnKeys} from "../../services/bookings/pendingLayoutPreferences";
import "./PeopleAccess.css";

const settingsGroups = [
  ["People & Access", "Manage staff, roles, sites and permissions."],
  ["Workflow & Display", "Control how booking screens look and which fields and actions are available."],
  ["Self-Booking Portal", "Choose the 90-minute appointment slots clients may book, booking notice and window, and portal access."],
  ["Sidebar Preferences", "Hide, show, reorder and restore the sidebar navigation tabs."],
  ["Welfare Settings", "Manage No Show, Welfare and Safety rules."],
  ["Communication", "Manage SMS, email, templates and communication settings."],
  ["Dashboard Preferences", "Choose shortcuts, default views and dashboard preferences."],
  ["Reporting Controls", "Manage reporting periods, filters and reporting settings."],
  ["IT Software Strategy", "Review the project approach, Microsoft 365 integrations and future implementation plan."]
] as const;

type SettingsCardId = typeof settingsGroups[number][0];
const settingsCardStorageKey = "ozzy-settings-card-layout-v1";
function readSettingsCardLayout(): { order: SettingsCardId[]; hidden: SettingsCardId[] } {
  const defaults = settingsGroups.map(([id]) => id);
  try {
    const saved = JSON.parse(window.localStorage.getItem(settingsCardStorageKey) || "{}") as {order?: unknown; hidden?: unknown};
    const order = [...new Set([...(Array.isArray(saved.order) ? saved.order.filter((id): id is SettingsCardId => defaults.includes(id)) : []), ...defaults])];
    const hidden = Array.isArray(saved.hidden) ? saved.hidden.filter((id): id is SettingsCardId => defaults.includes(id)) : [];
    return { order, hidden };
  } catch { return { order: defaults, hidden: [] }; }
}

const permissionNames = [
  "Create bookings",
  "Rebook clients",
  "Send SMS",
  "View Pending Bookings",
  "View Confirmed Bookings",
  "Access Welfare",
  "Add / remove Safety flags",
  "Override booking restrictions",
  "View Reporting",
  "Change Settings"
] as const;

const receptionPermissionNames = [
  "Create bookings",
  "Search existing clients",
  "Send confirmations",
  "Send reminders",
  "Rebook appointments",
  "View appointment status"
] as const;

const sites = ["Goulburn", "Yass", "Wagga", "Albury"] as const;
const roles = ["Reception", "Financial Counsellor", "Manager", "Admin"] as const;
type StaffRole = typeof roles[number];
type PermissionName = typeof permissionNames[number];
type StaffMember = {
  id: number;
  name: string;
  role: StaffRole;
  sites: string[];
  active: boolean;
  permissions: Record<PermissionName, boolean>;
};

const rolePermissions: Record<StaffRole, PermissionName[]> = {
  Reception: ["Create bookings", "Rebook clients", "View Confirmed Bookings"],
  "Financial Counsellor": ["Create bookings", "Rebook clients", "Send SMS", "View Pending Bookings", "View Confirmed Bookings", "Access Welfare"],
  Manager: [...permissionNames.filter((permission) => permission !== "Change Settings")],
  Admin: [...permissionNames]
};

const staffSeed: Omit<StaffMember, "permissions">[] = [
  { id: 1, name: "Ron Sharma", role: "Financial Counsellor", sites: ["Goulburn"], active: true },
  { id: 2, name: "Bettina King", role: "Financial Counsellor", sites: ["Albury"], active: true },
  { id: 3, name: "Marisol Kroiter", role: "Financial Counsellor", sites: ["Wagga"], active: true },
  { id: 4, name: "Robyn Shepherd", role: "Financial Counsellor", sites: ["Wagga"], active: true },
  { id: 5, name: "Margie Tickner", role: "Financial Counsellor", sites: ["Wagga"], active: true },
  { id: 6, name: "Chris Heckenberg", role: "Manager", sites: ["Goulburn"], active: true }
];

const initialStaff: StaffMember[] = staffSeed.map((member) => ({
  ...member,
  permissions: Object.fromEntries(permissionNames.map((permission) => [
    permission,
    rolePermissions[member.role].includes(permission)
  ])) as Record<PermissionName, boolean>
}));

function PermissionSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="people-access-switch-row">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`people-access-switch ${checked ? "is-on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </label>
  );
}

function PeopleAccess({ onBack }: { onBack: () => void }) {
  const [staff, setStaff] = useState(initialStaff);
  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null);
  const [draft, setDraft] = useState<StaffMember | null>(null);
  const [receptionAccess, setReceptionAccess] = useState<Record<typeof receptionPermissionNames[number], boolean>>(
    Object.fromEntries(receptionPermissionNames.map((permission) => [permission, true])) as Record<typeof receptionPermissionNames[number], boolean>
  );
  const selectedStaff = staff.find((member) => member.id === selectedStaffId);

  function openEditor(member?: StaffMember) {
    setDraft(member ? { ...member, sites: [...member.sites], permissions: { ...member.permissions } } : {
      id: Date.now(),
      name: "",
      role: "Reception",
      sites: [],
      active: true,
      permissions: Object.fromEntries(permissionNames.map((permission) => [
        permission,
        rolePermissions.Reception.includes(permission)
      ])) as Record<PermissionName, boolean>
    });
  }

  function saveDraft() {
    if (!draft || !draft.name.trim() || draft.sites.length === 0) return;
    setStaff((current) => {
      const exists = current.some((member) => member.id === draft.id);
      return exists
        ? current.map((member) => member.id === draft.id ? { ...draft, name: draft.name.trim() } : member)
        : [...current, { ...draft, name: draft.name.trim() }];
    });
    setSelectedStaffId(draft.id);
    setDraft(null);
  }

  function togglePermission(permission: PermissionName, enabled: boolean) {
    if (!selectedStaff) return;
    setStaff((current) => current.map((member) => member.id === selectedStaff.id
      ? { ...member, permissions: { ...member.permissions, [permission]: enabled } }
      : member));
  }

  return (
    <section className="people-access-page">
      <PageHeader
        title="People & Access"
        description="Manage who can use the Client Engagement System and what they are allowed to do."
        action={<button type="button" className="secondary-button" onClick={onBack}>Back to Settings</button>}
      />

      <div className="people-access-grid">
        <article className="panel people-access-staff-card">
          <div className="people-access-section-heading">
            <div><p className="eyebrow">STAFF LIST</p><h3>Staff members</h3></div>
            <button type="button" className="primary-button" onClick={() => openEditor()}>+ Add Staff Member</button>
          </div>
          <div className="table-wrap">
            <table className="people-access-table">
              <thead><tr><th>Name</th><th>Role</th><th>Site / Team</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {staff.map((member) => (
                  <tr key={member.id} className={selectedStaffId === member.id ? "selected" : ""}>
                    <td>{member.name}</td>
                    <td>{member.role}</td>
                    <td>{member.sites.join(", ") || "—"}</td>
                    <td><span className={`people-access-status ${member.active ? "active" : "inactive"}`}>{member.active ? "Active" : "Inactive"}</span></td>
                    <td className="people-access-actions">
                      <button type="button" onClick={() => { setSelectedStaffId(member.id); openEditor(member); }}>Edit</button>
                      <button type="button" onClick={() => setStaff((current) => current.map((item) => item.id === member.id ? { ...item, active: !item.active } : item))}>
                        {member.active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selectedStaff && (
            <section className="people-access-permissions">
              <div className="people-access-section-heading">
                <div><p className="eyebrow">PERMISSIONS</p><h3>{selectedStaff.name}</h3></div>
                <span>{selectedStaff.role}</span>
              </div>
              <div className="people-access-switch-grid">
                {permissionNames.map((permission) => (
                  <PermissionSwitch
                    key={permission}
                    label={permission}
                    checked={selectedStaff.permissions[permission]}
                    onChange={(enabled) => togglePermission(permission, enabled)}
                  />
                ))}
              </div>
            </section>
          )}
        </article>

        <div className="people-access-side-column">
          <article className="panel people-access-panel">
            <p className="eyebrow">ROLE DEFAULTS</p>
            <h3>Typical access</h3>
            <div className="people-access-role-grid">
              <div><strong>Reception</strong><span>Bookings · client search · confirmations · reminders · rebooking</span></div>
              <div><strong>Financial Counsellor</strong><span>Bookings · SMS · Pending · Confirmed · Welfare · client activity</span></div>
              <div><strong>Manager</strong><span>Financial Counsellor access · reporting · approvals · overrides</span></div>
              <div><strong>Admin</strong><span>Full system · staff access · settings</span></div>
            </div>
          </article>

          <article className="panel people-access-panel">
            <p className="eyebrow">RECEPTION ACCESS</p>
            <h3>Reception permissions</h3>
            <div className="people-access-switch-grid single-column">
              {receptionPermissionNames.map((permission) => (
                <PermissionSwitch
                  key={permission}
                  label={permission}
                  checked={receptionAccess[permission]}
                  onChange={(enabled) => setReceptionAccess((current) => ({ ...current, [permission]: enabled }))}
                />
              ))}
            </div>
            <p className="people-access-note">Welfare, safety overrides, reporting and settings are not included by default.</p>
          </article>

          <article className="panel people-access-panel">
            <p className="eyebrow">MANAGER / ADMIN</p>
            <h3>Controls</h3>
            <ul className="people-access-controls">
              <li>Approve restricted bookings</li>
              <li>Clear / override safety restrictions</li>
              <li>Manage staff access</li>
              <li>Change agency settings</li>
              <li>View broader reporting</li>
            </ul>
          </article>
        </div>
      </div>

      {draft && (
        <div className="people-access-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDraft(null); }}>
          <section className="people-access-editor" role="dialog" aria-modal="true" aria-labelledby="people-access-editor-title">
            <div className="people-access-section-heading">
              <div><p className="eyebrow">STAFF DETAILS</p><h3 id="people-access-editor-title">{staff.some((member) => member.id === draft.id) ? "Edit staff member" : "Add staff member"}</h3></div>
              <button type="button" aria-label="Close staff details" onClick={() => setDraft(null)}>×</button>
            </div>
            <label>Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} autoFocus /></label>
            <label>Role
              <select value={draft.role} onChange={(event) => {
                const role = roles.find((item) => item === event.target.value);
                if (role) {
                  setDraft({
                    ...draft,
                    role,
                    permissions: Object.fromEntries(permissionNames.map((permission) => [
                      permission,
                      rolePermissions[role].includes(permission)
                    ])) as Record<PermissionName, boolean>
                  });
                }
              }}>
                {roles.map((role) => <option key={role}>{role}</option>)}
              </select>
            </label>
            <fieldset className="people-access-sites">
              <legend>Site / Team</legend>
              <div>{sites.map((site) => (
                <label key={site}>
                  <input type="checkbox" checked={draft.sites.includes(site)} onChange={(event) => setDraft({
                    ...draft,
                    sites: event.target.checked ? [...draft.sites, site] : draft.sites.filter((item) => item !== site)
                  })} />
                  {site}
                </label>
              ))}</div>
            </fieldset>
            <label>Status
              <select value={draft.active ? "Active" : "Inactive"} onChange={(event) => setDraft({ ...draft, active: event.target.value === "Active" })}>
                <option>Active</option><option>Inactive</option>
              </select>
            </label>
            <div className="people-access-editor-actions">
              <button type="button" onClick={() => setDraft(null)}>Cancel</button>
              <button type="button" className="primary-button" disabled={!draft.name.trim() || draft.sites.length === 0} onClick={saveDraft}>Save staff member</button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

type WorkflowTab = "Bookings" | "Pending Bookings" | "Confirmed Bookings";

type BookingField = {
  label: string;
  show: boolean;
  required: boolean;
  readOnly: boolean;
  canRequire: boolean;
  canReadOnly: boolean;
  lockedShown?: boolean;
};

type ToggleRow = {
  label: string;
  enabled: boolean;
};

const defaultBookingFields: BookingField[] = [
  { label: "Client Name", show: true, required: true, readOnly: false, canRequire: false, canReadOnly: false, lockedShown: true },
  { label: "Date of Birth", show: true, required: false, readOnly: false, canRequire: true, canReadOnly: false },
  { label: "Mobile", show: true, required: true, readOnly: false, canRequire: false, canReadOnly: false, lockedShown: true },
  { label: "Email", show: true, required: false, readOnly: false, canRequire: true, canReadOnly: false },
  { label: "Address", show: true, required: false, readOnly: false, canRequire: true, canReadOnly: false }
];

const defaultBookingActionRows: ToggleRow[] = [
  { label: "Send Confirmation", enabled: true },
  { label: "Send Reminder", enabled: true },
  { label: "Send Consent", enabled: true },
  { label: "Check Existing Client", enabled: true },
  { label: "Save as Pending", enabled: true },
  { label: "Save as Confirmed", enabled: true },
  { label: "Mark Attended", enabled: true }
];

const defaultPendingColumns: ToggleRow[] = [
  { label: "Client", enabled: true },
  { label: "Mobile", enabled: true },
  { label: "Date & Time", enabled: true },
  { label: "Communication", enabled: true },
  { label: "Follow-up", enabled: true },
  { label: "Safety", enabled: true },
  { label: "No Show Count", enabled: true },
  { label: "CDS Link", enabled: true }
];

const defaultPendingActions: ToggleRow[] = [
  { label: "Confirm", enabled: true },
  { label: "Rebook", enabled: true },
  { label: "Cancel", enabled: true },
  { label: "No Show", enabled: true },
  { label: "Welfare", enabled: true },
  { label: "View Client", enabled: true },
  { label: "Open CDS", enabled: true }
];

const defaultPendingPanel: ToggleRow[] = [
  { label: "Client Details", enabled: true },
  { label: "Current Appointment", enabled: true },
  { label: "Previous Sessions", enabled: true },
  { label: "Previous No Shows", enabled: true },
  { label: "Welfare History", enabled: true },
  { label: "Safety Status", enabled: true },
  { label: "CDS Link", enabled: true }
];

const defaultConfirmedColumns: ToggleRow[] = [
  { label: "Client", enabled: true },
  { label: "Mobile", enabled: true },
  { label: "Date & Time", enabled: true },
  { label: "Session Number", enabled: true },
  { label: "Reminder Status", enabled: true },
  { label: "Attendance Status", enabled: true },
  { label: "Safety", enabled: true },
  { label: "CDS Link", enabled: true }
];

const defaultConfirmedActions: ToggleRow[] = [
  { label: "Mark Attended", enabled: true },
  { label: "Send Feedback Request", enabled: true },
  { label: "No Show", enabled: true },
  { label: "Rebook", enabled: true },
  { label: "Welfare Check", enabled: true },
  { label: "Book Next FC Session", enabled: true },
  { label: "Cancel Appointment", enabled: true },
  { label: "Safety", enabled: true }
];

const defaultConfirmedPanel: ToggleRow[] = [
  { label: "Client Details", enabled: true },
  { label: "Current Appointment", enabled: true },
  { label: "Session Number", enabled: true },
  { label: "Reminder Status", enabled: true },
  { label: "Previous FC Sessions", enabled: true },
  { label: "No Show History", enabled: true },
  { label: "Welfare Activity", enabled: true },
  { label: "Safety Status", enabled: true },
  { label: "CDS Link", enabled: true }
];

function ToggleChip({ value, onToggle, disabled = false, locked = false, label }: { value: boolean; onToggle: () => void; disabled?: boolean; locked?: boolean; label: string }) {
  if (locked) {
    return (
      <button
        type="button"
        className={`workflow-toggle ${value ? "is-on" : ""}`}
        disabled
        role="switch"
        aria-checked={value}
        aria-label={`${label} locked`}
      >
        <span />
      </button>
    );
  }

  if (disabled) {
    return <span className="workflow-toggle workflow-toggle-disabled" aria-label={`${label} unavailable`}>—</span>;
  }

  return (
    <button type="button" className={`workflow-toggle ${value ? "is-on" : ""}`} onClick={onToggle} role="switch" aria-checked={value} aria-label={label}>
      <span />
    </button>
  );
}

function WorkflowDisplay({ onBack, initialTab = "Bookings" }: { onBack: () => void; initialTab?: WorkflowTab }) {
  const [activeTab, setActiveTab] = useState<WorkflowTab>(initialTab);
  const [bookingFields, setBookingFields] = useState<BookingField[]>(defaultBookingFields);
  const [bookingActions, setBookingActions] = useState<ToggleRow[]>(defaultBookingActionRows);
  const [savedQuickActions, setSavedQuickActions] = useState<BookingQuickActionDefaults>(readBookingQuickActionDefaults);
  const [quickActionNotice, setQuickActionNotice] = useState("");
  const [showManualSession, setShowManualSession] = useState(()=>window.localStorage.getItem("ces-booking-manual-session-v1")==="true");
  const [pendingLayout,setPendingLayout] = useState(readPendingLayout);
  function updatePendingLayout(next:ReturnType<typeof readPendingLayout>){setPendingLayout(next);savePendingLayout(next);}
  const [pendingPanel, setPendingPanel] = useState<ToggleRow[]>(defaultPendingPanel);
  const [pendingDefaults, setPendingDefaults] = useState({ defaultView: "Day View", dateFilter: "Today" });
  const [confirmedColumns, setConfirmedColumns] = useState<ToggleRow[]>(defaultConfirmedColumns);
  const [confirmedQuickActions, setConfirmedQuickActions] = useState<ConfirmedAction[]>(readConfirmedActionDefaults);
  const [confirmedVisibleControls,setConfirmedVisibleControls]=useState<ConfirmedControl[]>(readConfirmedControls);
  const [confirmedRules, setConfirmedRules] = useState(readConfirmedRules);
  const [confirmedSavedNotice, setConfirmedSavedNotice] = useState("");
  const [confirmedActions, setConfirmedActions] = useState<ToggleRow[]>(defaultConfirmedActions);
  const [confirmedPanel, setConfirmedPanel] = useState<ToggleRow[]>(defaultConfirmedPanel);
  const [sessionSettings, setSessionSettings] = useState({ showSessionNumber: true, allowBookNextSession: true, defaultNextSessionStatus: "Pending" });
  const [bookingDefaults, setBookingDefaults] = useState({ bookingStatus: "Pending", reminder: "On", consent: "On" });

  function changeQuickDefault(key: keyof BookingQuickActionDefaults, checked: boolean) {
    setSavedQuickActions((current) => ({ ...current, [key]: checked, ...(checked && key === "confirmBooking" ? { markAttended: false } : {}), ...(checked && key === "markAttended" ? { confirmBooking: false } : {}) }));
    setQuickActionNotice("Unsaved Quick Action defaults");
  }

  const updateBookingField = (label: string, update: Partial<BookingField>) => {
    setBookingFields((current) => current.map((field) => {
      if (field.label !== label) return field;
      const next = { ...field, ...update };
      if (next.show === false) {
        next.required = false;
      }
      return next;
    }));
  };

  const resetToDefault = () => {
    setBookingFields(defaultBookingFields);
    setBookingActions(defaultBookingActionRows);
    resetBookingQuickActionDefaults();
    setSavedQuickActions(readBookingQuickActionDefaults());
    setQuickActionNotice("Booking Quick Action defaults restored.");
    setPendingPanel(defaultPendingPanel);
    setPendingDefaults({ defaultView: "Day View", dateFilter: "Today" });
    setConfirmedColumns(defaultConfirmedColumns);
    setConfirmedQuickActions([]);
    setConfirmedVisibleControls([...confirmedControls]);
    saveConfirmedControls([...confirmedControls]);
    saveConfirmedActionDefaults([]);
    const resetRules = { feedbackAfterAttendance: "Off" as const, nextSessionStatus: "Confirmed" as const };
    setConfirmedRules(resetRules);
    saveConfirmedRules(resetRules);
    setConfirmedActions(defaultConfirmedActions);
    setConfirmedPanel(defaultConfirmedPanel);
    setSessionSettings({ showSessionNumber: true, allowBookNextSession: true, defaultNextSessionStatus: "Pending" });
    setBookingDefaults({ bookingStatus: "Pending", reminder: "On", consent: "On" });
  };

  const renderToggleList = (rows: ToggleRow[], updateList: Dispatch<SetStateAction<ToggleRow[]>>) => (
    <div className="workflow-toggle-list">
      {rows.map((row) => (
        <div className="workflow-toggle-row" key={row.label}>
          <span>{row.label}</span>
          <ToggleChip
            value={row.enabled}
            label={row.label}
            onToggle={() => updateList((current) => current.map((item) => item.label === row.label ? { ...item, enabled: !item.enabled } : item))}
          />
        </div>
      ))}
    </div>
  );

  return (
    <section className="workflow-display-page">
      <PageHeader
        title="Workflow & Display"
        description="Choose which fields, columns and actions appear across the booking workflow."
        action={<button type="button" className="secondary-button" onClick={onBack}>Back to Settings</button>}
      />

      <div className="workflow-display-tabs" role="tablist" aria-label="Workflow settings sections">
        {(["Bookings", "Pending Bookings", "Confirmed Bookings"] as WorkflowTab[]).map((tab) => (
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

      {activeTab === "Bookings" && (
        <div className="workflow-settings-stack">
          <article className="panel workflow-card">
            <div className="workflow-card-header">
              <div>
                <p className="eyebrow">BOOKINGS</p>
                <h3>Bookings</h3>
              </div>
            </div>
            <p className="workflow-card-copy">Choose what staff see when creating or rebooking a client.</p>
            <label className="booking-session-setting"><input type="checkbox" checked={showManualSession} onChange={event=>{setShowManualSession(event.target.checked);window.localStorage.setItem("ces-booking-manual-session-v1",String(event.target.checked));}}/>Show manual session entry on the Bookings form</label>
            <div className="workflow-field-table">
              <div className="workflow-field-table-head">
                <span>Field</span>
                <span>Show</span>
                <span>Required</span>
                <span>Read Only</span>
              </div>
              {bookingFields.map((field) => (
                <div className="workflow-field-row" key={field.label}>
                  <span>{field.label}</span>
                  <ToggleChip
                    value={field.show}
                    label={`${field.label} show`}
                    locked={field.lockedShown}
                    onToggle={() => updateBookingField(field.label, { show: !field.show })}
                  />
                  <ToggleChip
                    value={field.required}
                    label={`${field.label} required`}
                    disabled={!field.show || !field.canRequire}
                    locked={field.lockedShown}
                    onToggle={() => updateBookingField(field.label, { required: !field.required })}
                  />
                  <ToggleChip
                    value={field.readOnly}
                    label={`${field.label} read only`}
                    disabled={!field.show || !field.canReadOnly}
                    onToggle={() => updateBookingField(field.label, { readOnly: !field.readOnly })}
                  />
                </div>
              ))}
            </div>
          </article>

          <article className="panel workflow-card">
            <p className="eyebrow">AVAILABLE ACTIONS</p>
            <h3>Available Actions</h3>
            {renderToggleList(bookingActions, setBookingActions)}
          </article>

          <article className="panel workflow-card compact-card">
            <p className="eyebrow">DEFAULT VALUES</p>
            <h3>Default Values</h3>
            <div className="workflow-default-grid">
              <label>
                <span>Default Booking Status</span>
                <select value={bookingDefaults.bookingStatus} onChange={(event) => setBookingDefaults((current) => ({ ...current, bookingStatus: event.target.value }))}>
                  <option>Pending</option>
                  <option>Confirmed</option>
                </select>
              </label>
              <label>
                <span>Default Reminder</span>
                <select value={bookingDefaults.reminder} onChange={(event) => setBookingDefaults((current) => ({ ...current, reminder: event.target.value }))}>
                  <option>Off</option>
                  <option>On</option>
                </select>
              </label>
              <label>
                <span>Default Consent</span>
                <select value={bookingDefaults.consent} onChange={(event) => setBookingDefaults((current) => ({ ...current, consent: event.target.value }))}>
                  <option>Off</option>
                  <option>On</option>
                </select>
              </label>
            </div>
          </article>
        </div>
      )}

      {activeTab === "Pending Bookings" && (
        <div className="workflow-settings-stack">
          <article className="panel workflow-card">
            <p className="eyebrow">PENDING BOOKINGS</p>
            <h3>Pending Bookings</h3>
            <p className="workflow-card-copy">Choose which columns and actions appear in Pending Bookings.</p>
            <div className="panel" style={{padding:14,marginTop:12}}>
              <h4>Active table columns — show, hide and reorder</h4>
              <p>Date & time, Client and Actions remain visible. Communication can be hidden.</p>
              {pendingLayout.order.map((col,index)=><div key={col} style={{display:"flex",alignItems:"center",gap:10,padding:"5px 0"}}>
                <label style={{minWidth:160}}><input type="checkbox" disabled={col==="Date & time"||col==="Client"||col==="Actions"} checked={!pendingLayout.hidden.includes(col)} onChange={e=>updatePendingLayout({...pendingLayout,hidden:e.target.checked?pendingLayout.hidden.filter(x=>x!==col):[...pendingLayout.hidden,col]})}/> {col}</label>
                <button type="button" disabled={index===0 || index<=2} onClick={()=>{const order=[...pendingLayout.order];[order[index-1],order[index]]=[order[index],order[index-1]];updatePendingLayout({...pendingLayout,order});}}>↑</button>
                <button type="button" disabled={index<3 || index===pendingLayout.order.length-1} onClick={()=>{const order=[...pendingLayout.order];[order[index+1],order[index]]=[order[index],order[index+1]];updatePendingLayout({...pendingLayout,order});}}>↓</button>
              </div>)}
              <h4>Primary actions and + menu</h4>
              <p>Choose which confirmation shortcuts sit directly in Actions or under +. No show, Welfare, Safety, Rebook and staff Cancel are always visible together in Actions.</p>
              {["Confirm","Attended","Rebook","Cancel","Safety","Welfare"].map(action=>{
                const value=pendingLayout.primaryActions.includes(action)?"Primary":pendingLayout.extraActions.includes(action)?"+ menu":"Hidden";
                return <label key={action} style={{display:"flex",alignItems:"center",gap:12,marginBottom:7}}>
                  <span style={{minWidth:110}}>{action}</span>
                  <select value={value} onChange={e=>{
                    const primaryActions=pendingLayout.primaryActions.filter(x=>x!==action);
                    const extraActions=pendingLayout.extraActions.filter(x=>x!==action);
                    if(e.target.value==="Primary")primaryActions.push(action);
                    if(e.target.value==="+ menu")extraActions.push(action);
                    updatePendingLayout({...pendingLayout,primaryActions,extraActions});
                  }}><option>Primary</option><option>+ menu</option><option>Hidden</option></select>
                </label>;
              })}
              <button type="button" className="secondary-button" onClick={()=>updatePendingLayout({order:[...pendingColumnKeys],hidden:[],primaryActions:["Confirm","Rebook"],extraActions:["Attended","Cancel","Safety","Welfare"]})}>Restore default Pending layout</button>
            </div>
            <div className="workflow-list-card-grid">
              <div>
                <h4>Table Columns</h4>
                <p>Use the active table column controls above.</p>
              </div>
              <div>
                <h4>Available Actions</h4>
                <p>Use Primary / + menu options above.</p>
              </div>
            </div>
          </article>

          <article className="panel workflow-card compact-card">
            <p className="eyebrow">CLIENT PANEL</p>
            <h3>Client Panel Display</h3>
            {renderToggleList(pendingPanel, setPendingPanel)}
          </article>

          <article className="panel workflow-card compact-card">
            <p className="eyebrow">DEFAULT VIEW</p>
            <h3>Default View</h3>
            <div className="workflow-default-grid">
              <label>
                <span>Default Date Filter</span>
                <select value={pendingDefaults.defaultView} onChange={(event) => setPendingDefaults((current) => ({ ...current, defaultView: event.target.value }))}>
                  <option>Day View</option>
                  <option>Week View</option>
                </select>
              </label>
              <label>
                <span>Default Date Filter</span>
                <select value={pendingDefaults.dateFilter} onChange={(event) => setPendingDefaults((current) => ({ ...current, dateFilter: event.target.value }))}>
                  <option>Today</option>
                  <option>Tomorrow</option>
                  <option>This Week</option>
                </select>
              </label>
            </div>
          </article>
        </div>
      )}

      {activeTab === "Confirmed Bookings" && (
        <div className="workflow-settings-stack">
          <article className="panel workflow-card">
            <p className="eyebrow">CONFIRMED BOOKINGS</p>
            <h3>Confirmed Bookings</h3>
            <p className="workflow-card-copy">Choose what staff see and can do with confirmed appointments.</p>
            <div className="workflow-list-card-grid">
              <div>
                <h4>Table Columns</h4>
                {renderToggleList(confirmedColumns, setConfirmedColumns)}
              </div>
              <div>
                <h4>Available Actions</h4>
                {renderToggleList(confirmedActions, setConfirmedActions)}
              </div>
            </div>
          </article>

          <article className="panel workflow-card compact-card">
            <p className="eyebrow">DISPLAY OPTIONS</p>
            <h3>Confirmed date controls</h3>
            <p>Choose which buttons appear above the Confirmed Bookings list. The main Settings link and a way to restore controls remain available.</p>
            <div className="workflow-toggle-list">
              {confirmedControls.map(control=><label key={control} className="workflow-toggle-row" style={{cursor:"pointer"}}>
                <span>{control}</span><input type="checkbox" checked={confirmedVisibleControls.includes(control)} onChange={e=>setConfirmedVisibleControls(current=>e.target.checked?[...current,control]:current.filter(c=>c!==control))}/>
              </label>)}
            </div>
            <div className="button-row"><button type="button" className="primary-button" onClick={()=>{saveConfirmedControls(confirmedVisibleControls);setConfirmedSavedNotice("Confirmed display preferences saved. Reopen Confirmed Bookings to apply.");}}>Save Display Preferences</button><button type="button" className="secondary-button" onClick={()=>{setConfirmedVisibleControls([...confirmedControls]);saveConfirmedControls([...confirmedControls]);}}>Show all</button></div>
          </article>
          <article className="panel workflow-card compact-card">
            <p className="eyebrow">QUICK ACTIONS</p>
            <h3>Confirmed Bookings — Remembered Quick Actions</h3>
            <p>Choose the checkboxes selected by default when opening Confirmed Bookings. Book Next opens the existing calendar for another FC appointment and preserves the attended session; Pending Rebook remains a separate No Show-based workflow. Actions happen only when staff apply them. Do not combine conflicting appointment outcomes.</p>
            <div className="workflow-toggle-list">
              {confirmedActionLabels.filter(action=>action!=="Book Next FC Session").map(action=><label key={action} className="workflow-toggle-row" style={{cursor:"pointer"}}>
                <span>{action==="Rebook"?"Book Next":action}</span><input type="checkbox" checked={confirmedQuickActions.includes(action)} onChange={event=>setConfirmedQuickActions(current=>event.target.checked ? [...current,action] : current.filter(item=>item!==action))} />
              </label>)}
            </div>
            <div className="button-row">
              <button type="button" className="secondary-button" onClick={()=>setConfirmedQuickActions(["Mark Attended","Send Feedback Request"])}>Auto Fill</button>
              <button type="button" className="primary-button" onClick={()=>{saveConfirmedActionDefaults(confirmedQuickActions);setConfirmedSavedNotice("Confirmed Quick Actions saved.");}}>Remember Quick Actions</button>
            </div>
            <p role="status">{confirmedSavedNotice}</p>
          </article>
          <article className="panel workflow-card compact-card">
            <p className="eyebrow">FUTURE AUTOMATION</p>
            <h3>Attendance &amp; Next Session Rules</h3>
            <p>Default: staff approve any feedback request. Feedback should only follow a recorded attendance, with safe-contact checks and no duplicate requests.</p>
            <label className="welfare-setting-select"><span>When Mark Attended is applied</span>
              <select value={confirmedRules.feedbackAfterAttendance} onChange={event=>setConfirmedRules(current=>({...current,feedbackAfterAttendance:event.target.value as typeof current.feedbackAfterAttendance}))}>
                <option>Off</option><option>Prepare feedback request</option>
              </select>
            </label>
            <label className="welfare-setting-select"><span>New FC session status</span>
              <select value={confirmedRules.nextSessionStatus} onChange={event=>setConfirmedRules(current=>({...current,nextSessionStatus:event.target.value as typeof current.nextSessionStatus}))}>
                <option>Pending</option><option>Confirmed</option>
              </select>
            </label>
            <p className="workflow-card-copy">A follow-up session should increment its number (Session 2, Session 3...) while preserving the earlier appointment. These are local demo rules, not scheduled automation or live SMS.</p>
            <button type="button" className="primary-button" onClick={()=>{saveConfirmedRules(confirmedRules);setConfirmedSavedNotice("Confirmed Booking rules saved.");}}>Save Automation Rules</button>
          </article>
          <article className="panel workflow-card compact-card">
            <p className="eyebrow">CLIENT PANEL</p>
            <h3>Client Panel Display</h3>
            {renderToggleList(confirmedPanel, setConfirmedPanel)}
          </article>

          <article className="panel workflow-card compact-card">
            <p className="eyebrow">SESSION SETTINGS</p>
            <h3>Session Settings</h3>
            <div className="workflow-default-grid">
              <label className="workflow-toggle-inline">
                <span>Show Session Number</span>
                <ToggleChip
                  value={sessionSettings.showSessionNumber}
                  label="Show Session Number"
                  onToggle={() => setSessionSettings((current) => ({ ...current, showSessionNumber: !current.showSessionNumber }))}
                />
              </label>
              <label className="workflow-toggle-inline">
                <span>Allow Book Next</span>
                <ToggleChip
                  value={sessionSettings.allowBookNextSession}
                  label="Allow Book Next"
                  onToggle={() => setSessionSettings((current) => ({ ...current, allowBookNextSession: !current.allowBookNextSession }))}
                />
              </label>

            </div>
          </article>
        </div>
      )}

      {activeTab === "Bookings" && <article className="panel" style={{marginTop:18}}>
        <h3>Quick Actions — remembered booking defaults</h3>
        <p>Choose which Quick Action boxes should be ticked whenever a new client booking opens. This changes selections only; it does not send messages or reserve a real Outlook appointment. Mark Attended and Confirm Booking cannot both be selected.</p>
        <div className="welfare-setting-grid">
          {([
            ["sendConfirmation", "Send confirmation"], ["sendReminder", "Send reminder"], ["sendConsent", "Send consent"],
            ["confirmBooking", "Confirm booking"], ["markAttended", "Mark attended"]
          ] as [keyof BookingQuickActionDefaults, string][]).map(([key, label]) =>
            <label key={key} style={{display:"flex",gap:10,alignItems:"center",padding:"7px 0"}}><input type="checkbox" checked={savedQuickActions[key]} onChange={(event) => changeQuickDefault(key,event.target.checked)} />{label}</label>
          )}
        </div>
        <div className="button-row">
          <button type="button" className="primary-button" onClick={() => { saveBookingQuickActionDefaults(savedQuickActions); setQuickActionNotice("Saved for future bookings."); }}>Save Quick Action defaults</button>
          <button type="button" className="secondary-button" onClick={() => { resetBookingQuickActionDefaults(); setSavedQuickActions(readBookingQuickActionDefaults()); setQuickActionNotice("Quick Action defaults reset."); }}>Reset Quick Action defaults</button>
        </div>
        <p role="status">{quickActionNotice}</p>
      </article>}

      <div className="workflow-actions-bar">
        <button type="button" className="primary-button">Save Changes</button>
        <button type="button" className="secondary-button" onClick={resetToDefault}>Reset to Default</button>
      </div>
    </section>
  );
}

type SettingsProps = {
  twoFactorEnabled: boolean;
  onTwoFactorChange: (enabled: boolean) => void;
};

export default function Settings({ twoFactorEnabled, onTwoFactorChange }: SettingsProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const source = new URLSearchParams(location.search).get("from");
  const returnDestinations: Record<string, [string,string]> = { sms:["/sms-email","SMS"], dashboard:["/","Dashboard"], bookings:["/bookings","Bookings"], pending:["/pending","Pending Bookings"], confirmed:["/confirmed","Confirmed Bookings"], welfare:["/welfare","Welfare"], reporting:["/reporting","Reporting"] };
  const returnTarget = source ? returnDestinations[source] : undefined;
  const returnButton = returnTarget ? <div style={{marginBottom:12}}><button type="button" className="secondary-button" onClick={()=>navigate(returnTarget[0])}>← Back to {returnTarget[1]}</button></div> : null;
  const [activeSettingsSection, setActiveSettingsSection] = useState<string | null>(() => new URLSearchParams(window.location.search).get("section"));
  const [settingsTitleOpen, setSettingsTitleOpen] = useState(false);
  const settingsTitleRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!settingsTitleOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!settingsTitleRef.current?.contains(event.target as Node)) setSettingsTitleOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettingsTitleOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [settingsTitleOpen]);

  const [cardLayout, setCardLayout] = useState(readSettingsCardLayout);
  const [dragCard, setDragCard] = useState<SettingsCardId | null>(null);
  const [cardMenu, setCardMenu] = useState<{ id: SettingsCardId | null; x: number; y: number } | null>(null);
  useEffect(() => {
    if (!cardMenu) return;
    const dismiss = (event: PointerEvent) => {
      if (!(event.target as HTMLElement).closest(".oz-settings-context-menu")) setCardMenu(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCardMenu(null);
    };
    const dismissScroll = () => setCardMenu(null);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    window.addEventListener("scroll", dismissScroll, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", dismissScroll, true);
    };
  }, [cardMenu]);

  function saveCardLayout(next: typeof cardLayout) {
    setCardLayout(next);
    window.localStorage.setItem(settingsCardStorageKey, JSON.stringify(next));
  }
  function moveCard(id: SettingsCardId, target: SettingsCardId) {
    if (id === target) return;
    const order = cardLayout.order.filter(item => item !== id);
    const at = order.indexOf(target);
    order.splice(at, 0, id);
    saveCardLayout({ ...cardLayout, order });
  }
  function openCardContext(event: ReactMouseEvent, id: SettingsCardId | null) {
    event.preventDefault();
    event.stopPropagation();
    setCardMenu({id,x:Math.max(8,Math.min(event.clientX,window.innerWidth-230)),y:Math.max(8,Math.min(event.clientY,window.innerHeight-320))});
  }
  function hideCard(id: SettingsCardId) {
    saveCardLayout({...cardLayout,hidden:[...new Set([...cardLayout.hidden,id])]});
    setCardMenu(null);
  }
  function unhideCard(id: SettingsCardId) {
    saveCardLayout({...cardLayout,hidden:cardLayout.hidden.filter(item=>item!==id)});
    setCardMenu(null);
  }

  useEffect(() => {
    const requestedSection = new URLSearchParams(location.search).get("section");
    if (requestedSection) setActiveSettingsSection(requestedSection);
  }, [location.search]);

  if (activeSettingsSection === "Sidebar Preferences") {
    return <SidebarPreferences onBack={() => setActiveSettingsSection(null)} />;
  }

  if (activeSettingsSection === "Self-Booking Portal") {
    return <SelfBookingSettings onBack={() => setActiveSettingsSection(null)} />;
  }

  if (activeSettingsSection === "People & Access") {
    return <PeopleAccess onBack={() => setActiveSettingsSection(null)} />;
  }

  if (activeSettingsSection === "Workflow & Display") {
    return <>{returnButton}<WorkflowDisplay onBack={() => setActiveSettingsSection(null)} initialTab={new URLSearchParams(location.search).get("tab") === "Pending Bookings" ? "Pending Bookings" : new URLSearchParams(location.search).get("tab") === "Confirmed Bookings" ? "Confirmed Bookings" : "Bookings"} /></>;
  }

  if (activeSettingsSection === "IT Software Strategy") {
    return <ITSoftwareStrategy onBack={() => setActiveSettingsSection(null)} />;
  }

  if (activeSettingsSection === "Reporting Controls") {
    return (
      <ReportingControls
        onBack={() => setActiveSettingsSection(null)}
        onPeopleAccess={() => setActiveSettingsSection("People & Access")}
      />
    );
  }

  return (
    <>
    {returnButton}
    <WelfareSettings
      active={activeSettingsSection === "Welfare Settings"}
      onBack={() => setActiveSettingsSection(null)}
    />
    <CommunicationSettings
      active={activeSettingsSection === "Communication"}
      onBack={() => setActiveSettingsSection(null)}
    />
    <DashboardPreferences
      active={activeSettingsSection === "Dashboard Preferences"}
      onBack={() => setActiveSettingsSection(null)}
    />
    <section hidden={activeSettingsSection === "Welfare Settings" || activeSettingsSection === "Communication" || activeSettingsSection === "Dashboard Preferences"}>
      <div className="page-header sms-page-header" ref={settingsTitleRef} onClick={event=>{
        const target=event.target as HTMLElement;
        if(target.closest(".sms-title-menu,.sms-title-toggle"))return;
        if(target.closest("button,a,input,select,textarea")){setSettingsTitleOpen(false);return;}
        setSettingsTitleOpen(open=>!open);
      }}>
        <div className="sms-title-wrap">
          <h2><button type="button" className="sms-title-toggle" aria-expanded={settingsTitleOpen} aria-controls="settings-title-options" onClick={() => setSettingsTitleOpen(open => !open)}>
            Settings <span className={settingsTitleOpen ? "sms-title-chevron open" : "sms-title-chevron"} aria-hidden="true" />
          </button></h2>
          {settingsTitleOpen && <nav id="settings-title-options" className="sms-title-menu" aria-label="Settings sections">
            {settingsGroups.map(([title]) => <button type="button" key={title} onClick={() => { setActiveSettingsSection(title); setSettingsTitleOpen(false); }}>{title}</button>)}
          </nav>}
          <p>Configure workflows, staff access, communications and reporting.</p>
        </div>
      </div>

      <article className="panel settings-two-factor">
        <div>
          <p className="eyebrow">LOGIN SECURITY</p>
          <h3>Two-factor authentication</h3>
          <p>Require a second verification step at login. This demo setting does not restrict screens.</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={twoFactorEnabled}
          aria-label="Enable two-factor authentication"
          className={`people-access-switch ${twoFactorEnabled ? "is-on" : ""}`}
          onClick={() => onTwoFactorChange(!twoFactorEnabled)}
        >
          <span />
        </button>
      </article>

      <div className="oz-settings-workspace-heading" onContextMenu={event => openCardContext(event, null)}>
        <div><h3>Personalise your Settings</h3><p>Drag cards to reorder. Right-click a card to hide it, or right-click here to restore hidden cards.</p></div>
        {cardLayout.hidden.length > 0 && <button type="button" className="secondary-button" onClick={() => saveCardLayout({ ...cardLayout, hidden: [] })}>Restore hidden ({cardLayout.hidden.length})</button>}
      </div>
      <div className="settings-grid oz-settings-grid">
        {cardLayout.order.filter(id => !cardLayout.hidden.includes(id)).map((title,index) => {
          const description = settingsGroups.find(([id]) => id === title)?.[1] ?? "";
          return (
            <article className={`panel compact people-access-settings-card oz-settings-card ${dragCard === title ? "is-dragging" : ""}`}
              data-tone={index % 6}
              data-settings-card={title}
              key={title}
              onContextMenu={event => openCardContext(event,title)}
              draggable
              onDragStart={event => { if ((event.target as HTMLElement).closest("button")) { event.preventDefault(); return; } event.dataTransfer.setData("text/plain", title); event.dataTransfer.effectAllowed = "move"; setDragCard(title); }}
              onDragOver={event => event.preventDefault()}
              onDrop={event => { event.preventDefault(); moveCard(event.dataTransfer.getData("text/plain") as SettingsCardId, title); setDragCard(null); }}
              onDragEnd={() => setDragCard(null)}>
              <button type="button" className="oz-settings-card-open" onClick={() => setActiveSettingsSection(title)}>
                <strong>{title}</strong>
                <span>{description}</span>
                <span className="oz-settings-card-arrow" aria-hidden="true">↗</span>
              </button>
            </article>
          );
        })}
      </div>
      {cardMenu && <div className="oz-settings-context-menu" style={{left:cardMenu.x,top:cardMenu.y}} role="menu" aria-label={cardMenu.id ? `Options for ${cardMenu.id}` : "Restore hidden settings cards"}>
        {cardMenu.id && !cardLayout.hidden.includes(cardMenu.id) && <button type="button" role="menuitem" onClick={() => hideCard(cardMenu.id!)}>Hide {cardMenu.id}</button>}
        {cardLayout.hidden.length>0 && <>
          <div className="oz-settings-context-label">Unhide Settings</div>
          {cardLayout.hidden.map(title=><button type="button" key={title} role="menuitem" onClick={() => unhideCard(title)}>Show {title}</button>)}
          <button type="button" role="menuitem" onClick={() => {saveCardLayout({...cardLayout,hidden:[]});setCardMenu(null);}}>Show all hidden cards</button>
        </>}
        {!cardMenu.id && cardLayout.hidden.length===0 && <div className="oz-settings-context-label">No hidden cards</div>}
      </div>}
    </section>
    </>
  );
}
