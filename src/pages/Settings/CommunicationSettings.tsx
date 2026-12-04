import { useRef, useState } from "react";
import type { SmsTemplate, SmsTemplateCategory } from "../../types";
import { smsTemplates } from "../../data/dummyData";
import { saveSmsTemplates } from "../../services/sms/smsTemplateStore";
import {
  defaultFeedbackSettings,
  getFeedbackSettings,
  saveFeedbackSettings,
  type FeedbackResendLimit,
  type FeedbackSettings,
  type FeedbackTiming
} from "../../services/feedback/feedbackSettingsStore";
import PageHeader from "../../components/ui/PageHeader";
import "./FeedbackSettings.css";

type CommunicationTab = "SMS Settings" | "SMS Templates" | "Automatic Messages" | "Email / Outlook" | "Notifications" | "Feedback" | "Integration";
type TemplateDraft = { id: string; name: string; category: SmsTemplateCategory; body: string; active: boolean };
type CommState = {
  sms: Record<string, boolean>;
  deliveryStatus: boolean;
  email: Record<string, boolean>;
  mailbox: string;
  displayName: string;
  notification: Record<string, boolean>;
  communicationFilter: string;
  sortOrder: string;
  recordFields: Record<string, boolean>;
  automatic: Record<string, string | boolean>;
};

const categories: SmsTemplateCategory[] = ["Confirmation", "Reminder", "Welfare", "Consent", "Feedback", "General"];
const messageVariables = ["{{firstName}}", "{{fullName}}", "{{date}}", "{{time}}", "{{staffName}}", "{{site}}", "{{feedbackLink}}"];
const categoryDefaults: Record<Exclude<SmsTemplateCategory, "General">, { template: string; enabled: boolean; trigger: string; timing?: string }> = {
  Confirmation: { template: "Booking confirmation", enabled: true, trigger: "When booking is saved as Pending" },
  Reminder: { template: "Appointment reminder", enabled: true, trigger: "1 day before", timing: "1 day before" },
  Welfare: { template: "Welfare follow-up", enabled: false, trigger: "Suggest after No Show" },
  Consent: { template: "Consent request", enabled: true, trigger: "Manual" },
  Feedback: { template: "Feedback request", enabled: true, trigger: "After appointment marked Attended", timing: "Same day" }
};

function initialTemplates(): SmsTemplate[] {
  const stored = window.localStorage.getItem("client-engagement-sms-templates");
  if (!stored) return smsTemplates.map((template) => ({ ...template }));
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every((template) =>
    template && typeof template.id === "string" && typeof template.name === "string" &&
    typeof template.body === "string" && typeof template.active === "boolean" &&
    categories.includes(template.category)
  )) throw new Error("Saved SMS templates are invalid. Reset Communication settings to continue.");
  return parsed;
}

function defaultCommunicationState(): CommState {
  return {
    sms: {
      "Enable two-way SMS": true,
      "Allow staff to create manual SMS": true,
      "Allow SMS to numbers not saved as clients": true,
      "Allow client search when creating SMS": true,
      "Automatically use saved client mobile number": true,
      "Automatically show client communication history when selected": true,
      "Allow staff to edit template message before sending": true,
      "Allow SMS without a template": true,
      "Highlight unread SMS": true,
      "Allow staff to mark received SMS as read": true,
      "Show Action Required for unread replies": true
    },
    deliveryStatus: true,
    email: {
      "Show Open Outlook Email action": true,
      "Pre-populate client email address": true,
      "Pre-populate email subject where available": true,
      "Log Email Sent in Communication Record": true,
      "Store email body in Client Engagement System": false,
      "Show Email Sent in client communication timeline": true
    },
    mailbox: "FinancialCounselling@example.org",
    displayName: "Financial Counselling",
    notification: {
      "Notify staff of new SMS replies": true,
      "Highlight unread replies": true,
      "Show unread count on Dashboard": true,
      "Show unread count beside SMS / Email navigation": true,
      "Show Action Required status": true,
      "Show saved client name instead of mobile number where available": true,
      "Show newest first": true,
      "Show client-specific history automatically when client selected": true
    },
    communicationFilter: "All",
    sortOrder: "Newest first",
    recordFields: Object.fromEntries([
      "Client / Number", "Channel", "Direction", "Category", "Template Used", "Date & Time",
      "Staff Member", "Status", "Related Appointment", "Related Session"
    ].map((field) => [field, true])),
    automatic: Object.fromEntries(Object.entries(categoryDefaults).flatMap(([category, defaults]) => [
      [`${category}:enabled`, defaults.enabled],
      [`${category}:template`, defaults.template],
      [`${category}:trigger`, defaults.trigger],
      ...(defaults.timing ? [[`${category}:timing`, defaults.timing] as [string, string]] : [])
    ]))
  };
}

function loadCommunicationState() {
  const stored = window.localStorage.getItem("client-engagement-communication-settings");
  if (!stored) return defaultCommunicationState();
  const parsed: unknown = JSON.parse(stored);
  if (!parsed || typeof parsed !== "object") throw new Error("Saved communication settings are invalid.");
  const candidate = parsed as Partial<CommState>;
  if (!candidate.automatic) {
    throw new Error("Saved communication settings are incomplete. Reset Communication settings to continue.");
  }
  return { ...defaultCommunicationState(), ...candidate } as CommState;
}

function CommunicationSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="welfare-setting-switch">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`people-access-switch ${checked ? "is-on" : ""}`} onClick={() => onChange(!checked)}>
        <span />
      </button>
    </div>
  );
}

function CommunicationSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="welfare-setting-select">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

function CommunicationCard({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return <article className="panel welfare-settings-card"><p className="eyebrow">{eyebrow}</p><h3>{title}</h3>{children}</article>;
}

function previewMessage(body: string, feedbackUrl: string) {
  return body
    .replaceAll("{{firstName}}", "Ava")
    .replaceAll("{{fullName}}", "Ava Martin")
    .replaceAll("{{date}}", "11 Jun 2026")
    .replaceAll("{{time}}", "10:30 AM")
    .replaceAll("{{staffName}}", "Financial Counsellor")
    .replaceAll("{{site}}", "Goulburn")
    .replaceAll("{{feedbackLink}}", feedbackUrl);
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export default function CommunicationSettings({ onBack, active }: { onBack: () => void; active: boolean }) {
  const [activeTab, setActiveTab] = useState<CommunicationTab>("SMS Settings");
  const [settings, setSettings] = useState<CommState>(loadCommunicationState);
  const [savedSettings, setSavedSettings] = useState<CommState>(loadCommunicationState);
  const [templates, setTemplates] = useState<SmsTemplate[]>(initialTemplates);
  const [savedTemplates, setSavedTemplates] = useState<SmsTemplate[]>(initialTemplates);
  const [feedbackSettings, setFeedbackSettings] = useState<FeedbackSettings>(getFeedbackSettings);
  const [savedFeedbackSettings, setSavedFeedbackSettings] = useState<FeedbackSettings>(getFeedbackSettings);
  const [draft, setDraft] = useState<TemplateDraft | null>(null);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const messageInput = useRef<HTMLTextAreaElement>(null);
  const hasChanges = JSON.stringify(settings) !== JSON.stringify(savedSettings) ||
    JSON.stringify(templates) !== JSON.stringify(savedTemplates) ||
    JSON.stringify(feedbackSettings) !== JSON.stringify(savedFeedbackSettings);
  const activeTemplates = templates.filter((template) => template.active);
  const formsConfigured = isHttpUrl(feedbackSettings.formsUrl);

  function updateSettings(update: Partial<CommState>) {
    setSettings((current) => ({ ...current, ...update }));
    setSaved(false);
  }

  function updateFeedbackSettings(update: Partial<FeedbackSettings>) {
    setFeedbackSettings((current) => {
      const next = { ...current, ...update };
      if (update.activeQuestionSetId) {
        next.questionSets = current.questionSets.map((set) => ({
          ...set,
          active: set.id === update.activeQuestionSetId
        }));
      }
      return next;
    });
    setSaved(false);
  }

  function toggleSetting(group: "sms" | "email" | "notification", label: string, value: boolean) {
    updateSettings({ [group]: { ...settings[group], [label]: value } });
  }

  function updateAutomatic(key: string, value: string | boolean) {
    updateSettings({ automatic: { ...settings.automatic, [key]: value } });
  }

  function templateFor(category: string) {
    const configuredName = String(settings.automatic[`${category}:template`] ?? "");
    return activeTemplates.find((template) => template.name === configuredName && template.category === category)
      ?? activeTemplates.find((template) => template.category === category);
  }

  function newTemplate() {
    setDraft({ id: `T-${Date.now()}`, name: "", category: "General", body: "", active: true });
  }

  function editTemplate(template: SmsTemplate) {
    setDraft({ ...template });
  }

  function saveTemplate() {
    if (!draft || !draft.name.trim()) return;
    setTemplates((current) => {
      const exists = current.some((template) => template.id === draft.id);
      const next = { ...draft, name: draft.name.trim() };
      return exists ? current.map((template) => template.id === draft.id ? next : template) : [...current, next];
    });
    setDraft(null);
    setSaved(false);
  }

  function duplicateTemplate(template: SmsTemplate) {
    setDraft({ ...template, id: `T-${Date.now()}`, name: `${template.name} copy` });
  }

  function insertVariable(variable: string) {
    const input = messageInput.current;
    if (!input || !draft) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const body = `${draft.body.slice(0, start)}${variable}${draft.body.slice(end)}`;
    setDraft({ ...draft, body });
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + variable.length, start + variable.length);
    });
  }

  function resetToDefault() {
    const defaults = defaultCommunicationState();
    const defaultRows = smsTemplates.map((template) => ({ ...template }));
    const feedbackDefaults = defaultFeedbackSettings();
    window.localStorage.setItem("client-engagement-communication-settings", JSON.stringify(defaults));
    saveSmsTemplates(defaultRows);
    saveFeedbackSettings(feedbackDefaults);
    setSaveError("");
    setSettings(defaults);
    setSavedSettings(defaults);
    setTemplates(defaultRows);
    setSavedTemplates(defaultRows);
    setFeedbackSettings(feedbackDefaults);
    setSavedFeedbackSettings(feedbackDefaults);
    setDraft(null);
    setSaved(true);
  }

  function saveCommunicationSettings() {
    try {
      const formUrl = new URL(feedbackSettings.formsUrl);
      if (formUrl.protocol !== "https:" && formUrl.protocol !== "http:") {
        throw new Error("Use a valid http or https Feedback Form Link.");
      }
      const selectedFeedbackTemplate = templates.find((template) =>
        template.id === feedbackSettings.feedbackTemplateId && template.active && template.category === "Feedback"
      );
      if (!selectedFeedbackTemplate) {
        throw new Error("Select an active Feedback SMS template before saving.");
      }
      window.localStorage.setItem("client-engagement-communication-settings", JSON.stringify(settings));
      saveSmsTemplates(templates);
      saveFeedbackSettings(feedbackSettings);
      setSavedSettings(settings);
      setSavedTemplates(templates);
      setSavedFeedbackSettings(feedbackSettings);
      setSaved(true);
      setSaveError("");
    } catch (error) {
      setSaved(false);
      console.error("Unable to save communication settings.", error);
      setSaveError(error instanceof Error ? `Changes could not be saved: ${error.message}` : "Changes could not be saved.");
    }
  }

  function updateFeedbackAvailability(key: keyof FeedbackSettings["availability"], checked: boolean) {
    updateFeedbackSettings({ availability: { ...feedbackSettings.availability, [key]: checked } });
  }

  function templateOptions(category: string) {
    const matching = activeTemplates.filter((template) => template.category === category);
    return matching.length ? matching.map((template) => template.name) : ["No active template"];
  }

  function renderAutomaticCard(category: Exclude<SmsTemplateCategory, "General">) {
    const template = templateFor(category);
    const triggerOptions: Record<string, string[]> = {
      Confirmation: ["When booking is saved as Pending", "When booking is saved as Confirmed"],
      Reminder: ["Same day", "1 day before", "2 days before", "3 days before", "Custom"],
      Welfare: ["Suggest after No Show", "Manual only"],
      Consent: ["Manual", "At first booking", "At confirmed booking"],
      Feedback: ["After appointment marked Attended"]
    };
    return (
      <CommunicationCard key={category} eyebrow="AUTOMATIC MESSAGE" title={category === "Reminder" ? "Appointment Reminder" : category === "Welfare" ? "Welfare Check Follow-up" : category}>
        <CommunicationSwitch
          label={category === "Confirmation" ? "Enable automatic booking confirmation" : category === "Reminder" ? "Enable automatic reminders" : category === "Welfare" ? "Allow automatic Welfare SMS" : category === "Consent" ? "Enable consent SMS" : "Enable feedback SMS"}
          checked={Boolean(settings.automatic[`${category}:enabled`])}
          onChange={(value) => updateAutomatic(`${category}:enabled`, value)}
        />
        {category === "Welfare" && (
          <CommunicationSwitch label="Suggest Welfare SMS after No Show" checked={Boolean(settings.automatic["Welfare:suggest"] ?? true)} onChange={(value) => updateAutomatic("Welfare:suggest", value)} />
        )}
        <CommunicationSelect label="Template" value={template?.name ?? "No active template"} options={templateOptions(category)} onChange={(value) => updateAutomatic(`${category}:template`, value)} />
        <CommunicationSelect
          label={category === "Reminder" ? "Timing" : category === "Feedback" ? "Trigger" : "Trigger"}
          value={String(settings.automatic[`${category}:trigger`] ?? categoryDefaults[category].trigger)}
          options={triggerOptions[category]}
          onChange={(value) => updateAutomatic(`${category}:trigger`, value)}
        />
        {category === "Reminder" && (
          <label className="welfare-setting-select"><span>Send at</span><input type="time" value={String(settings.automatic["Reminder:sendAt"] ?? "10:00")} onChange={(event) => updateAutomatic("Reminder:sendAt", event.target.value)} /></label>
        )}
        {category === "Feedback" && (
          <CommunicationSelect label="Timing" value={String(settings.automatic["Feedback:timing"] ?? "Same day")} options={["Immediately", "1 hour after", "Same day", "Next day", "Manual only"]} onChange={(value) => updateAutomatic("Feedback:timing", value)} />
        )}
        <p className="welfare-helper">Rule only. No message is sent from this prototype.</p>
      </CommunicationCard>
    );
  }

  return (
    <section className="welfare-settings-page communication-settings-page" hidden={!active}>
      <PageHeader title="Communication" description="Manage SMS, email, templates and client communication settings." action={<button type="button" className="secondary-button" onClick={onBack}>Back to Settings</button>} />

      <div className="workflow-display-tabs communication-tabs" role="tablist" aria-label="Communication settings sections">
        {(["SMS Settings", "SMS Templates", "Automatic Messages", "Email / Outlook", "Notifications", "Feedback", "Integration"] as CommunicationTab[]).map((tab) => (
          <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} className={`workflow-tab ${activeTab === tab ? "is-active" : ""}`} onClick={() => setActiveTab(tab)}>{tab}</button>
        ))}
      </div>

      {activeTab === "SMS Settings" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>SMS Settings</h2><p>Set how staff send and receive SMS messages.</p></div>
          <CommunicationCard eyebrow="SMS" title="Messaging and client lookup">
            {["Enable two-way SMS", "Allow staff to create manual SMS", "Allow SMS to numbers not saved as clients", "Allow client search when creating SMS", "Automatically use saved client mobile number", "Automatically show client communication history when selected"].map((label) => <CommunicationSwitch key={label} label={label} checked={settings.sms[label]} onChange={(value) => toggleSetting("sms", label, value)} />)}
          </CommunicationCard>
          <CommunicationCard eyebrow="MESSAGE OPTIONS" title="Message editing">
            {["Allow staff to edit template message before sending", "Allow SMS without a template"].map((label) => <CommunicationSwitch key={label} label={label} checked={settings.sms[label]} onChange={(value) => toggleSetting("sms", label, value)} />)}
          </CommunicationCard>
          <CommunicationCard eyebrow="DELIVERY" title="Delivery status">
            <CommunicationSwitch label="Show SMS delivery status" checked={settings.deliveryStatus} onChange={(value) => updateSettings({ deliveryStatus: value })} />
            <div className="communication-status-chips">{["Sent", "Delivered", "Failed", "Received", "Unread", "Read"].map((status) => <span key={status}>{status}</span>)}</div>
            <p className="welfare-helper">Prototype statuses only. No SMS provider is connected.</p>
          </CommunicationCard>
          <CommunicationCard eyebrow="RECEIVED SMS" title="Unread replies">
            {["Highlight unread SMS", "Allow staff to mark received SMS as read", "Show Action Required for unread replies"].map((label) => <CommunicationSwitch key={label} label={label} checked={settings.sms[label]} onChange={(value) => toggleSetting("sms", label, value)} />)}
          </CommunicationCard>
        </div>
      )}

      {activeTab === "SMS Templates" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>SMS Templates</h2><p>Create and manage reusable client messages.</p></div>
          <CommunicationCard eyebrow="TEMPLATES" title="Message templates">
            <div className="welfare-list-heading"><span className="communication-template-columns"><b>Template Name</b><b>Category</b><b>Status</b><b>Action</b></span><button type="button" className="primary-button" onClick={newTemplate}>+ New Template</button></div>
            <div className="communication-template-list">
              {templates.map((template) => (
                <div className="communication-template-row" key={template.id}>
                  <strong>{template.name}</strong><span>{template.category}</span><span className={`people-access-status ${template.active ? "active" : "inactive"}`}>{template.active ? "Active" : "Inactive"}</span>
                  <div className="communication-template-actions">
                    <button type="button" onClick={() => editTemplate(template)}>Edit</button>
                    <button type="button" onClick={() => duplicateTemplate(template)}>Duplicate</button>
                    <button type="button" onClick={() => { setTemplates((current) => current.map((item) => item.id === template.id ? { ...item, active: !item.active } : item)); setSaved(false); }}>{template.active ? "Disable" : "Enable"}</button>
                  </div>
                  <p>{template.body}</p>
                </div>
              ))}
            </div>
          </CommunicationCard>
        </div>
      )}

      {activeTab === "Automatic Messages" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>Automatic Messages</h2><p>Choose which client messages can be sent automatically.</p><span>These settings define rules only. No messages are sent in the prototype.</span></div>
          {(["Confirmation", "Reminder", "Welfare", "Consent"] as const).map(renderAutomaticCard)}
        </div>
      )}

      {activeTab === "Email / Outlook" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>Email / Outlook</h2><p>Control the lightweight Outlook email workflow.</p><span>Email remains in Outlook; this system is not an email client.</span></div>
          <CommunicationCard eyebrow="OUTLOOK EMAIL" title="Email actions">
            {["Show Open Outlook Email action", "Pre-populate client email address", "Pre-populate email subject where available"].map((label) => <CommunicationSwitch key={label} label={label} checked={settings.email[label]} onChange={(value) => toggleSetting("email", label, value)} />)}
          </CommunicationCard>
          <CommunicationCard eyebrow="SHARED MAILBOX" title="Mailbox details">
            <label className="welfare-setting-select"><span>Shared mailbox name</span><input value={settings.mailbox} onChange={(event) => updateSettings({ mailbox: event.target.value })} /></label>
            <label className="welfare-setting-select"><span>Display name</span><input value={settings.displayName} onChange={(event) => updateSettings({ displayName: event.target.value })} /></label>
          </CommunicationCard>
          <CommunicationCard eyebrow="EMAIL LOGGING" title="Communication record">
            {["Log Email Sent in Communication Record", "Store email body in Client Engagement System", "Show Email Sent in client communication timeline"].map((label) => <CommunicationSwitch key={label} label={label} checked={settings.email[label]} onChange={(value) => toggleSetting("email", label, value)} />)}
            <p className="welfare-helper">Email content remains in Outlook.</p>
          </CommunicationCard>
          <CommunicationCard eyebrow="INCOMING EMAIL" title="Incoming email handling">
            <div className="communication-info-value">Remain in Outlook</div><p className="welfare-helper">Incoming emails are managed in Outlook and are not imported into the prototype.</p>
          </CommunicationCard>
        </div>
      )}

      {activeTab === "Notifications" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>Notifications</h2><p>Choose which communication alerts staff see.</p></div>
          <CommunicationCard eyebrow="SMS ALERTS" title="New replies">
            {["Notify staff of new SMS replies", "Highlight unread replies", "Show unread count on Dashboard", "Show unread count beside SMS / Email navigation"].map((label) => <CommunicationSwitch key={label} label={label} checked={settings.notification[label]} onChange={(value) => toggleSetting("notification", label, value)} />)}
          </CommunicationCard>
          <CommunicationCard eyebrow="ACTION REQUIRED" title="Follow-up alerts">
            <CommunicationSwitch label="Show Action Required status" checked={settings.notification["Show Action Required status"]} onChange={(value) => toggleSetting("notification", "Show Action Required status", value)} />
            <p className="welfare-helper">May apply to unread SMS, failed SMS, or a client reply that needs follow-up.</p>
          </CommunicationCard>
          <CommunicationCard eyebrow="DEFAULT VIEW" title="Communication record">
            <div className="welfare-setting-grid">
              <CommunicationSelect label="Default communication filter" value={settings.communicationFilter} options={["All", "SMS Sent", "SMS Received", "Email Sent", "Unread / Action Required"]} onChange={(communicationFilter) => updateSettings({ communicationFilter })} />
              <CommunicationSelect label="Default sort order" value={settings.sortOrder} options={["Newest first", "Oldest first"]} onChange={(sortOrder) => updateSettings({ sortOrder })} />
            </div>
            <CommunicationSwitch label="Show saved client name instead of mobile number where available" checked={settings.notification["Show saved client name instead of mobile number where available"]} onChange={(value) => toggleSetting("notification", "Show saved client name instead of mobile number where available", value)} />
          </CommunicationCard>
          <CommunicationCard eyebrow="RECORD DISPLAY" title="Communication Record">
            <div className="communication-record-grid">{Object.entries(settings.recordFields).map(([label, checked]) => <CommunicationSwitch key={label} label={label} checked={checked} onChange={(value) => updateSettings({ recordFields: { ...settings.recordFields, [label]: value } })} />)}</div>
            <CommunicationSwitch label="Show newest first" checked={settings.notification["Show newest first"]} onChange={(value) => toggleSetting("notification", "Show newest first", value)} />
            <CommunicationSwitch label="Show client-specific history automatically when client selected" checked={settings.notification["Show client-specific history automatically when client selected"]} onChange={(value) => toggleSetting("notification", "Show client-specific history automatically when client selected", value)} />
          </CommunicationCard>
        </div>
      )}

      {activeTab === "Feedback" && (
        <div className="welfare-settings-stack feedback-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>Feedback</h2><p>Choose the feedback questions, form link and where feedback requests can be sent from.</p></div>
          <CommunicationCard eyebrow="QUESTION DESIGN" title="Feedback Question Set">
            <p className="feedback-settings-description">Choose which feedback questions are currently in use. Only one question set can be active at a time.</p>
            <div className="feedback-question-set-grid">
              {feedbackSettings.questionSets.map((questionSet) => {
                const isActive = questionSet.id === feedbackSettings.activeQuestionSetId;
                return (
                  <article className={`feedback-question-set-card${isActive ? " is-active" : ""}`} key={questionSet.id}>
                    <div className="feedback-question-set-heading">
                      <h4>{questionSet.title}</h4>
                      <span className={isActive ? "feedback-active-badge" : "feedback-inactive-badge"}>
                        {isActive && <span aria-hidden="true">✓</span>}{isActive ? "Active" : "Not Active"}
                      </span>
                    </div>
                    <ol>
                      {questionSet.questions.map((question) => <li key={question}><span>{question}</span><span className="feedback-question-stars" aria-label="Five star rating">★★★★★</span></li>)}
                    </ol>
                    <p className="feedback-optional-comment">Optional comment: <strong>{questionSet.optionalCommentLabel}</strong></p>
                    {!isActive && <button type="button" className="secondary-button" onClick={() => updateFeedbackSettings({ activeQuestionSetId: questionSet.id })}>Set as Active</button>}
                  </article>
                );
              })}
            </div>
            <div className="feedback-active-questions">
              <strong>Active Feedback Questions</strong>
              <span>{feedbackSettings.questionSets.find((set) => set.id === feedbackSettings.activeQuestionSetId)?.title}</span>
              <ol>
                {feedbackSettings.questionSets.find((set) => set.id === feedbackSettings.activeQuestionSetId)?.questions.map((question) => <li key={question}>{question} <span className="feedback-question-stars" aria-label="Five star rating">★★★★★</span></li>)}
              </ol>
            </div>
          </CommunicationCard>

          <CommunicationCard eyebrow="MICROSOFT FORMS" title="Feedback form">
            <p className="feedback-settings-description">Set the form link used for client responses. This prototype does not create a Microsoft Form.</p>
            <label className="welfare-setting-select"><span>Feedback Form Link</span><input type="url" value={feedbackSettings.formsUrl} onChange={(event) => updateFeedbackSettings({ formsUrl: event.target.value })} /></label>
            <div className="feedback-forms-actions">
              <button type="button" className="secondary-button welfare-compact-button" onClick={() => {
                try {
                  const url = new URL(feedbackSettings.formsUrl);
                  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Use a valid http or https link.");
                  window.open(url.toString(), "_blank", "noopener,noreferrer");
                } catch (error) {
                  setSaveError(error instanceof Error ? error.message : "The Feedback Form Link is invalid.");
                }
              }}>Test Link</button>
              <span className={`feedback-form-status${formsConfigured ? " is-configured" : ""}`}><strong>Form Status</strong>{formsConfigured ? "Configured" : "Not Configured"}</span>
            </div>
            <aside className="feedback-settings-note">The active question set should match the questions configured in the Microsoft Form.</aside>
          </CommunicationCard>

          <CommunicationCard eyebrow="FEEDBACK SMS" title="Feedback message">
            <label className="welfare-setting-select">
              <span>Feedback Template</span>
              <select value={feedbackSettings.feedbackTemplateId} onChange={(event) => updateFeedbackSettings({ feedbackTemplateId: event.target.value })}>
                {activeTemplates.filter((template) => template.category === "Feedback").map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
                {!activeTemplates.some((template) => template.id === feedbackSettings.feedbackTemplateId && template.category === "Feedback") && <option value={feedbackSettings.feedbackTemplateId}>Select an active Feedback template</option>}
              </select>
            </label>
            {(() => {
              const selectedTemplate = activeTemplates.find((template) => template.id === feedbackSettings.feedbackTemplateId && template.category === "Feedback");
              return selectedTemplate ? (
                <div className="feedback-template-preview"><strong>Preview</strong><p>{previewMessage(selectedTemplate.body, feedbackSettings.formsUrl)}</p></div>
              ) : <p className="feedback-settings-error">No active Feedback SMS template is selected. Activate a Feedback template under SMS Templates.</p>;
            })()}
          </CommunicationCard>

          <CommunicationCard eyebrow="AVAILABILITY" title="Feedback Request Availability">
            <p className="feedback-settings-description">Choose where staff can send Feedback Requests from.</p>
            {([
              ["createSms", "Create SMS"],
              ["bookings", "Bookings"],
              ["confirmedBookings", "Confirmed Bookings"],
              ["welfareChecks", "Welfare Checks"]
            ] as const).map(([key, label]) => <CommunicationSwitch key={key} label={label} checked={feedbackSettings.availability[key]} onChange={(checked) => updateFeedbackAvailability(key, checked)} />)}
          </CommunicationCard>

          <div className="feedback-settings-two-column">
            <CommunicationCard eyebrow="TIMING" title="Default Feedback Timing">
              <CommunicationSelect label="Default timing" value={feedbackSettings.defaultTiming} options={["Manual", "After Attended", "Same Day", "Immediately After Session"]} onChange={(value) => updateFeedbackSettings({ defaultTiming: value as FeedbackTiming })} />
              <p className="welfare-helper">Feedback Requests are never sent automatically in this prototype. Staff must choose Send.</p>
            </CommunicationCard>
            <CommunicationCard eyebrow="RESEND & TIMING" title="Resend options">
              <CommunicationSwitch label="Allow Feedback Resend" checked={feedbackSettings.allowResend} onChange={(allowResend) => updateFeedbackSettings({ allowResend })} />
              <CommunicationSelect label="Maximum resend attempts" value={feedbackSettings.maxResends} options={["1", "2", "3", "Unlimited"]} onChange={(value) => updateFeedbackSettings({ maxResends: value as FeedbackResendLimit })} />
              <CommunicationSwitch label="Warn if feedback already sent" checked={feedbackSettings.warnIfAlreadySent} onChange={(warnIfAlreadySent) => updateFeedbackSettings({ warnIfAlreadySent })} />
            </CommunicationCard>
          </div>

          <CommunicationCard eyebrow="CURRENT SETUP" title="Feedback preview">
            <div className="feedback-overview-grid">
              <div><strong>Active Questions</strong><span>{feedbackSettings.questionSets.find((set) => set.id === feedbackSettings.activeQuestionSetId)?.title}</span></div>
              <div><strong>Feedback SMS</strong><span>{activeTemplates.find((template) => template.id === feedbackSettings.feedbackTemplateId)?.name ?? "Not configured"}</span></div>
              <div><strong>Forms Link</strong><span>{formsConfigured ? "Configured" : "Not Configured"}</span></div>
              <div><strong>Available From</strong><span>{[
                feedbackSettings.availability.createSms && "Create SMS",
                feedbackSettings.availability.bookings && "Bookings",
                feedbackSettings.availability.confirmedBookings && "Confirmed Bookings",
                feedbackSettings.availability.welfareChecks && "Welfare Checks"
              ].filter(Boolean).join(", ") || "No entry points enabled"}</span></div>
            </div>
          </CommunicationCard>
        </div>
      )}

      {activeTab === "Integration" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>Integration</h2><p>View future communication integration status.</p></div>
          <div className="communication-integrations">
            {[
              ["SMS Provider", "Mock / Not Connected", "Two-way SMS service will connect to an approved provider in production."],
              ["Outlook / Microsoft Graph", "Mock / Not Connected", "Future Outlook calendar and email integration."],
              ["Microsoft Forms", "Placeholder", "Feedback links will use Microsoft Forms."],
              ["Microsoft Entra ID", "Not Connected", "Future staff authentication and permissions."],
              ["Azure", "Not Connected", "Future production hosting, storage and API services."]
            ].map(([name, status, description]) => <article className="panel welfare-settings-card" key={name}><p className="eyebrow">INTEGRATION</p><h3>{name}</h3><span className="communication-integration-status">{status}</span><p className="welfare-helper">{description}</p></article>)}
          </div>
          <p className="welfare-helper">Prototype only. No credentials, tokens or external services are connected.</p>
        </div>
      )}

      <div className="welfare-settings-actions">
        <span role="status" aria-live="polite">{saveError || (saved ? "Changes saved in this prototype." : hasChanges ? "Unsaved changes." : "")}</span>
        <button type="button" className="secondary-button" onClick={resetToDefault}>Reset to Default</button>
        <button type="button" className="primary-button" onClick={saveCommunicationSettings}>Save Changes</button>
      </div>

      {draft && (
        <div className="people-access-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDraft(null); }}>
          <section className="people-access-editor communication-template-editor" role="dialog" aria-modal="true" aria-labelledby="communication-template-title">
            <div className="people-access-section-heading">
              <div><p className="eyebrow">SMS TEMPLATE</p><h3 id="communication-template-title">{templates.some((template) => template.id === draft.id) ? "Edit template" : "New template"}</h3></div>
              <button type="button" aria-label="Close template editor" onClick={() => setDraft(null)}>×</button>
            </div>
            <label>Template Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} autoFocus /></label>
            <label>Category<select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as SmsTemplateCategory })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
            <label>Message<textarea ref={messageInput} rows={5} value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} /></label>
            <div className="communication-variable-list"><strong>Available Fields</strong><div>{messageVariables.map((variable) => <button type="button" key={variable} onClick={() => insertVariable(variable)}>{variable}</button>)}</div></div>
            <div className="communication-preview"><strong>Preview</strong><p>{previewMessage(draft.body, feedbackSettings.formsUrl)}</p></div>
            <div className="people-access-editor-actions">
              <button type="button" onClick={() => setDraft(null)}>Cancel</button>
              <button type="button" className="primary-button" disabled={!draft.name.trim()} onClick={saveTemplate}>Save template</button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
