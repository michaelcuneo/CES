import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { clients } from "../../data/dummyData";
import { useBookings } from "../../hooks/useBookings";
import { useCommunicationRecords } from "../../hooks/useCommunicationRecords";
import FeedbackRequestModal, { type FeedbackRequestContext } from "../../components/FeedbackRequestModal";
import { smsService } from "../../services/sms/smsService";
import { recordCommunication, updateCommunication } from "../../services/sms/communicationStore";
import { getFeedbackCommunicationConfig, getSmsTemplates, saveSmsTemplates } from "../../services/sms/smsTemplateStore";
import { getConfiguredFeedbackLink } from "../../services/feedback/formsService";
import { getFeedbackSettings } from "../../services/feedback/feedbackSettingsStore";
import type { Booking, CommunicationRecord, SmsTemplate, SmsTemplateCategory } from "../../types";
import "./SmsEmail.css";

const communicationFilters = ["All", "SMS Sent", "SMS Received", "Unread / Action Required"] as const;
const smsSummaryStorageKey = "client-engagement-sms-summary-order";
const smsSectionStorageKey = "client-engagement-sms-section-visibility";
type SmsSection = "records" | "reports" | "viewer";
const summaryDefaults = ["sent", "received", "unread"];
function restoreSummaryOrder(): string[] {
  try {
    const stored = JSON.parse(window.localStorage.getItem(smsSummaryStorageKey) ?? "null");
    return Array.isArray(stored) ? [...new Set([...stored.filter((id): id is string => summaryDefaults.includes(id)), ...summaryDefaults])] : [...summaryDefaults];
  } catch { return [...summaryDefaults]; }
}
function restoreSections(): Record<SmsSection, boolean> {
  try {
    const stored = JSON.parse(window.localStorage.getItem(smsSectionStorageKey) ?? "{}");
    return { records: stored?.records !== false, reports: stored?.reports === true, viewer: stored?.viewer !== false };
  } catch { return { records: true, reports: false, viewer: true }; }
}
type CommunicationFilter = (typeof communicationFilters)[number];

function normalizePhone(value: string) {
  return value.replace(/\D/g, "");
}

function personalizeMessage(
  body: string,
  client: (typeof clients)[number] | undefined,
  bookings: Booking[],
  feedbackLink = getFeedbackCommunicationConfig().feedbackUrl,
  manualName = "",
  preferAttended = false
) {
  const clientBookings = client ? bookings.filter((booking) => booking.clientId === client.id) : [];
  const attendedBookings = clientBookings.filter((booking) => booking.status === "Attended");
  const appointment = [...(preferAttended && attendedBookings.length ? attendedBookings : clientBookings)]
    .sort((left, right) => Date.parse(`${right.date} ${right.time}`) - Date.parse(`${left.date} ${left.time}`))[0];
  const variables: Record<string, string> = {
    firstName: client?.name.split(" ")[0] ?? manualName.split(" ")[0] ?? "",
    fullName: client?.name ?? manualName,
    clientName: client?.name ?? "",
    date: appointment?.date ?? "",
    time: appointment?.time ?? "",
    staffName: appointment?.staff ?? "Ron Sharma",
    site: appointment?.site ?? client?.suburb ?? "",
    feedbackLink
  };

  let personalized = body.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    if (key === "clientName") return variables.fullName;
    return Object.hasOwn(variables, key) ? variables[key] : match;
  });
  if (!client && !manualName.trim()) personalized = personalized.replace(/^\s*Hi\s*,?\s*/i, "Hello, ");
  return personalized.replace(/[ \t]+\n/g, "\n").trim();
}

function formatDateTime(timestamp: string) {
  return new Intl.DateTimeFormat("en-AU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(timestamp));
}

export default function SmsEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const bookings = useBookings();
  const communications = useCommunicationRecords();
  const [feedbackSettings] = useState(getFeedbackSettings);
  const [templateLibrary, setTemplateLibrary] = useState(getSmsTemplates);
  const templates = useMemo(() => templateLibrary.filter((item) =>
    item.active && (item.category !== "Feedback" ||
      (feedbackSettings.availability.createSms && item.id === feedbackSettings.feedbackTemplateId))
  ), [feedbackSettings, templateLibrary]);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [recipientQuery, setRecipientQuery] = useState("");
  const [recipientOpen, setRecipientOpen] = useState(false);
  const [manualEntry, setManualEntry] = useState(false);
  const [manualNumber, setManualNumber] = useState("");
  const [manualName, setManualName] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [message, setMessage] = useState("");
  const [templateOverrides, setTemplateOverrides] = useState<Record<string, string>>({});
  const [templateDraft, setTemplateDraft] = useState("");
  const [editingTemplate, setEditingTemplate] = useState(false);
  const [filter, setFilter] = useState<CommunicationFilter>("All");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [sectionMenuOpen, setSectionMenuOpen] = useState(false);
  const smsTitleRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sectionMenuOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!smsTitleRef.current?.contains(event.target as Node)) setSectionMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSectionMenuOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [sectionMenuOpen]);

  const [hiddenSummaryCards, setHiddenSummaryCards] = useState<Set<string>>(() => { try { const v = JSON.parse(window.localStorage.getItem("client-engagement-sms-hidden-summaries") ?? "[]"); return new Set(Array.isArray(v) ? v.filter((id: unknown) => typeof id === "string") : []); } catch { return new Set(); } });
  const [summaryOrder, setSummaryOrder] = useState(restoreSummaryOrder);
  const [dragSummary, setDragSummary] = useState<string | null>(null);
  const [summaryMenu, setSummaryMenu] = useState<string | null>(null);
  const [visibleSections, setVisibleSections] = useState(restoreSections);
  const [viewMode, setViewMode] = useState<"conversation" | "table">("conversation");
  const [inlineView, setInlineView] = useState<"" | CommunicationFilter>("All");
  const [createTemplateOpen, setCreateTemplateOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateCategory, setNewTemplateCategory] = useState<SmsTemplateCategory>("General");
  const [newTemplateBody, setNewTemplateBody] = useState("");
  const [notice, setNotice] = useState("");
  const [printGeneratedAt, setPrintGeneratedAt] = useState<Date>(()=>new Date());
  const printRequested = useRef(false);
  const printRecord = () => {printRequested.current=true;setPrintGeneratedAt(new Date());};
  useEffect(()=>{if(!printRequested.current)return;printRequested.current=false;const frame=requestAnimationFrame(()=>window.print());return ()=>cancelAnimationFrame(frame);},[printGeneratedAt]);
  const [feedbackContext, setFeedbackContext] = useState<FeedbackRequestContext | null>(null);
  const createSmsRef = useRef<HTMLElement>(null);
  const recordRef = useRef<HTMLElement>(null);
  const reportsRef = useRef<HTMLElement>(null);

  // Client shortcuts from Pending/Confirmed open the correct SMS recipient.
  // Booking-created clients may not exist in the demo's preset client list.
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const id = query.get("clientId") ?? "";
    const requestedName = query.get("name") ?? "";
    const requestedMobile = query.get("mobile") ?? "";
    if (!id && !requestedMobile) return;
    const preset = clients.find(client => client.id === id);
    if (preset && (!requestedMobile || normalizePhone(preset.mobile) === normalizePhone(requestedMobile))) {
      setSelectedClientId(preset.id);
      setRecipientQuery(preset.name);
      setManualEntry(false);
      setManualName("");
      setManualNumber("");
    } else {
      setSelectedClientId("");
      setRecipientQuery("");
      setManualEntry(true);
      setManualName(requestedName || preset?.name || "");
      setManualNumber(requestedMobile || preset?.mobile || "");
    }
    setRecipientOpen(false);
    setFilter("All");
    setInlineView("All");
    setViewMode("conversation");
    setNotice("");
  }, [location.search]);

  const selectedClient = clients.find((client) => client.id === selectedClientId);
  const template = templates.find((item) => item.id === selectedTemplate);
  const recipientNumber = manualEntry ? manualNumber : selectedClient?.mobile ?? "";
  const sortedClients = useMemo(
    () => [...clients].sort((left, right) => left.name.localeCompare(right.name)),
    []
  );
  const matchingClients = sortedClients.filter((client) =>
    client.name.toLocaleLowerCase().includes(recipientQuery.trim().toLocaleLowerCase())
  );
  const filteredCommunications = useMemo(() => {
    const searchText = recipientQuery.trim().toLocaleLowerCase();
    const searchNumber = normalizePhone(recipientQuery);

    return [...communications]
      .filter((record) => {
        if (manualEntry && manualNumber.trim()) {
          return normalizePhone(record.recipientNumber) === normalizePhone(manualNumber);
        }
        if (selectedClientId) {
          const client = clients.find((item) => item.id === selectedClientId);
          return record.clientId === selectedClientId || Boolean(
            client && normalizePhone(record.recipientNumber) === normalizePhone(client.mobile)
          );
        }
        if (!manualEntry && searchText) {
          return record.recipientName.toLocaleLowerCase().includes(searchText) ||
            (searchNumber.length > 2 && normalizePhone(record.recipientNumber).includes(searchNumber));
        }
        return true;
      })
      .filter((record) => {
        if (filter === "SMS Sent") return record.channel === "SMS" && record.direction === "Sent";
        if (filter === "SMS Received") return record.channel === "SMS" && record.direction === "Received";
        if (record.channel !== "SMS") return false;
        if (filter === "Unread / Action Required") return record.channel === "SMS" && record.direction === "Received" && record.status === "Unread";
        return true;
      })
      .sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp));
  }, [communications, filter, manualEntry, manualNumber, recipientQuery, selectedClientId]);

  const hasRecipientFilter = Boolean(
    selectedClientId || (!manualEntry && recipientQuery.trim()) || (manualEntry && manualNumber.trim())
  );
  const smsSentCount = communications.filter((record) => record.channel === "SMS" && record.direction === "Sent").length;
  const smsReceivedCount = communications.filter((record) => record.channel === "SMS" && record.direction === "Received").length;
  const unreadCount = communications.filter((record) => record.channel === "SMS" && record.direction === "Received" && record.status === "Unread").length;
  const smsReportCategories = ["Confirmation", "Reminder", "Welfare", "Consent", "Feedback", "General"].map((category) => {
    const records = communications.filter((record) => record.channel === "SMS" && record.direction === "Sent" && (record.category === category || record.title === category));
    return { category, count: records.length, latest: records[0]?.timestamp };
  });
  const summaryCards = [
    { id: "sent", label: "SMS Sent", value: smsSentCount, className: "sms-summary-sent" },
    { id: "received", label: "SMS Received", value: smsReceivedCount, className: "sms-summary-received" },
    { id: "unread", label: "Unread / Action Required", value: unreadCount, className: `sms-summary-unread${unreadCount ? " sms-summary-alert" : ""}` }
  ];

  function setSectionVisible(section: SmsSection, visible: boolean) {
    setVisibleSections((current) => {
      const next = { ...current, [section]: visible };
      if (section === "viewer" && !visible) {
        next.records = true;
      }
      window.localStorage.setItem(smsSectionStorageKey, JSON.stringify(next));
      return next;
    });
    if (section === "viewer" && !visible) {
      setViewMode("conversation");
      setInlineView("All");
      setFilter("All");
      window.requestAnimationFrame(() => recordRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }

  function setHiddenSummaries(next: Set<string>) {
    setHiddenSummaryCards(next);
    window.localStorage.setItem("client-engagement-sms-hidden-summaries", JSON.stringify([...next]));
  }

  function moveSummary(id: string, direction: -1 | 1) {
    const index = summaryOrder.indexOf(id);
    const target = index + direction;
    if (target < 0 || target >= summaryOrder.length) return;
    const ordered = [...summaryOrder];
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    setSummaryOrder(ordered);
    window.localStorage.setItem(smsSummaryStorageKey, JSON.stringify(ordered));
  }

  function swapSummary(source: string, target: string) {
    if (source === target) return;
    const ordered = [...summaryOrder];
    const i = ordered.indexOf(source), j = ordered.indexOf(target);
    if (i < 0 || j < 0) return;
    [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
    setSummaryOrder(ordered);
    window.localStorage.setItem(smsSummaryStorageKey, JSON.stringify(ordered));
  }

  function chooseSmsView(next: string) {
    if (next === "compose") { setInlineView(""); createSmsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); document.getElementById("sms-recipient")?.focus(); return; }
    setInlineView(next as CommunicationFilter);
    setFilter(next as CommunicationFilter);
  }

  function createTemplate() {
    if (!newTemplateName.trim() || !newTemplateBody.trim()) { setNotice("Enter a template name and message."); return; }
    const next: SmsTemplate = { id: `custom-${Date.now()}`, name: newTemplateName.trim(), category: newTemplateCategory, body: newTemplateBody.trim(), active: true };
    const saved = [...templateLibrary, next];
    saveSmsTemplates(saved);
    setTemplateLibrary(saved);
    setCreateTemplateOpen(false);
    setNewTemplateName(""); setNewTemplateBody("");
    chooseTemplate(next.id);
    setSelectedTemplate(next.id);
    setMessage(personalizeMessage(next.body, selectedClient, bookings, getFeedbackCommunicationConfig().feedbackUrl, manualName));
    setNotice("Custom SMS template saved in this browser.");
  }

  function removeCustomTemplate() {
    if (!template?.id.startsWith("custom-")) return;
    const saved = templateLibrary.filter((item) => item.id !== template.id);
    saveSmsTemplates(saved); setTemplateLibrary(saved);
    setSelectedTemplate(""); setEditingTemplate(false); setMessage("");
    setNotice("Custom template deleted.");
  }

  function openPageSection(section: "sent" | "communications" | "reports") {
    setSectionMenuOpen(false);
    if (section === "sent") {
      setSectionVisible("records", true);
      setFilter("SMS Sent");
      recordRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (section === "communications") {
      setSectionVisible("records", true);
      setFilter("All");
      recordRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      setSectionVisible("reports", true);
      reportsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function selectClient(clientId: string) {
    const client = clients.find((item) => item.id === clientId);
    setSelectedClientId(clientId);
    setRecipientQuery(client?.name ?? "");
    setManualEntry(false);
    setManualNumber("");
    setManualName("");
    setRecipientOpen(false);
    setInlineView("All");
    setFilter("All");
    setNotice("");
    const selectedTemplateRecord = templates.find((item) => item.id === selectedTemplate);
    setMessage(personalizeMessage(
      selectedTemplateRecord ? templateOverrides[selectedTemplateRecord.id] ?? selectedTemplateRecord.body : message,
      client,
      bookings,
      getFeedbackCommunicationConfig().feedbackUrl,
      "",
      selectedTemplateRecord?.category === "Feedback"
    ));
  }

  function enterManualNumber() {
    setSelectedClientId("");
    setRecipientQuery("");
    setManualEntry(true);
    setManualNumber("");
    setManualName("");
    setRecipientOpen(false);
    setInlineView("All");
    setFilter("All");
    setNotice("");
    const selectedTemplateRecord = templates.find((item) => item.id === selectedTemplate);
    if (selectedTemplateRecord) {
      setMessage(personalizeMessage(
        templateOverrides[selectedTemplateRecord.id] ?? selectedTemplateRecord.body,
        undefined,
        bookings,
        getFeedbackCommunicationConfig().feedbackUrl,
        "",
        selectedTemplateRecord.category === "Feedback"
      ));
    }
  }

  function chooseTemplate(templateId: string) {
    setSelectedTemplate(templateId);
    setEditingTemplate(false);
    const selected = templates.find((item) => item.id === templateId);
    const body = selected ? templateOverrides[selected.id] ?? selected.body : "";
    setMessage(personalizeMessage(body, selectedClient, bookings, getFeedbackCommunicationConfig().feedbackUrl, manualName, selected?.category === "Feedback"));
  }

  function saveTemplateEdit() {
    if (!template) return;
    setTemplateOverrides((current) => ({ ...current, [template.id]: templateDraft }));
    if (template.id.startsWith("custom-")) {
      const saved = templateLibrary.map((item) => item.id === template.id ? { ...item, body: templateDraft } : item);
      saveSmsTemplates(saved);
      setTemplateLibrary(saved);
    }
    setMessage(personalizeMessage(templateDraft, selectedClient, bookings, getFeedbackCommunicationConfig().feedbackUrl, manualName, template.category === "Feedback"));
    setEditingTemplate(false);
  }

  function openFeedbackRequest() {
    const clientBookings = selectedClient ? bookings.filter((booking) => booking.clientId === selectedClient.id) : [];
    const attendedAppointments = clientBookings.filter((booking) => booking.status === "Attended");
    const relatedAppointment = [...(attendedAppointments.length ? attendedAppointments : clientBookings)]
      .sort((left, right) => Date.parse(`${right.date} ${right.time}`) - Date.parse(`${left.date} ${left.time}`))[0];
    setFeedbackContext({
      clientId: selectedClient?.id,
      clientName: selectedClient?.name ?? (manualName.trim() || "Unlisted contact"),
      mobile: recipientNumber,
      staffName: relatedAppointment?.staff ?? "Ron Sharma",
      site: relatedAppointment?.site ?? selectedClient?.suburb,
      appointmentId: relatedAppointment?.id,
      sessionNumber: relatedAppointment?.sessionNumber,
      appointmentLabel: relatedAppointment ? `${relatedAppointment.date} · ${relatedAppointment.time}` : undefined,
      source: "Create SMS"
    });
  }

  async function sendSms() {
    if (!recipientNumber.trim() || !message.trim()) return;

    try {
      await smsService.send({ to: recipientNumber, body: message, category: template?.category ?? "General" });
      const appointment = selectedClient
        ? bookings.find((booking) => booking.clientId === selectedClient.id)
        : undefined;
      const relatedAppointment = selectedClient
        ? [...bookings].filter((booking) => booking.clientId === selectedClient.id)
          .sort((left, right) => Date.parse(`${right.date} ${right.time}`) - Date.parse(`${left.date} ${left.time}`))[0]
        : undefined;
      const feedbackLink = template?.category === "Feedback" ? await getConfiguredFeedbackLink({
        clientId: selectedClient?.id,
        bookingId: relatedAppointment?.id
      }) : undefined;
      const newRecord: CommunicationRecord = {
        id: `COM-${Date.now()}`,
        clientId: selectedClient?.id,
        recipientName: selectedClient?.name || recipientQuery.trim() || "Unlisted contact",
        recipientNumber,
        channel: "SMS",
        direction: "Sent",
        title: template?.category === "Feedback" ? "Feedback Request" : template?.category ?? "General",
        timestamp: new Date().toISOString(),
        status: "Sent",
        staff: relatedAppointment?.staff ?? "Ron Sharma",
        relatedAppointment: relatedAppointment ? `${relatedAppointment.date}, ${relatedAppointment.time}` : undefined,
        appointmentId: template?.category === "Feedback" ? relatedAppointment?.id : undefined,
        sessionNumber: template?.category === "Feedback" ? relatedAppointment?.sessionNumber : undefined,
        category: template?.category,
        source: template?.category === "Feedback" ? "Create SMS" : undefined,
        feedbackLink,
        templateId: template?.id,
        templateUsed: template?.name,
        message
      };
      recordCommunication(newRecord);
      setNotice("Demo SMS recorded in the communication history.");
    } catch (error) {
      setNotice(error instanceof Error ? `The demo SMS could not be recorded: ${error.message}` : "The demo SMS could not be recorded.");
    }
  }

  function markAsRead(recordId: string) {
    updateCommunication(recordId, { status: "Read" });
  }

  function showAllCommunications() {
    setSelectedClientId("");
    setRecipientQuery("");
    setManualEntry(false);
    setManualNumber("");
    setRecipientOpen(false);
  }

  return (
    <section>
      <div className="page-header sms-page-header ces-heading-theme ces-heading--sms" ref={smsTitleRef} onClick={event=>{
        const target=event.target as HTMLElement;
        if(target.closest(".sms-title-menu,.sms-title-toggle"))return;
        if(target.closest("button,a,input,select,textarea")){setSectionMenuOpen(false);return;}
        setSectionMenuOpen(open=>!open);
      }}>
        <div className="sms-title-wrap">
          <h2>
            <button
              type="button"
              className="sms-title-toggle"
              aria-expanded={sectionMenuOpen}
              aria-controls="sms-page-sections"
              onClick={() => setSectionMenuOpen((open) => !open)}
              onContextMenu={(event) => {event.preventDefault();setSectionMenuOpen((open) => !open);}}
            >
              SMS <span className={sectionMenuOpen ? "sms-title-chevron open" : "sms-title-chevron"} aria-hidden="true" />
            </button>
          </h2>
          {sectionMenuOpen && (
            <nav id="sms-page-sections" className="sms-title-menu" aria-label="SMS sections">
              <button type="button" onClick={() => openPageSection("sent")}>SMS Sent</button>
              <button type="button" onClick={() => openPageSection("communications")}>Communication Record</button>
              <button type="button" onClick={() => openPageSection("reports")}>SMS Reports</button>
            </nav>
          )}
          <p>Find a client, send messages and review their communication history.</p>
        </div>
        <div className="sms-header-actions">
          <button className="secondary-button" type="button" aria-expanded={aboutOpen} onClick={() => setAboutOpen((open) => !open)}>
            About
          </button>

        </div>
      </div>

      {aboutOpen && (
        <aside className="sms-about-panel" aria-label="About SMS">
          <div className="panel-heading">
            <h3>About SMS</h3>
            <button type="button" className="sms-close-button" aria-label="Close About" onClick={() => setAboutOpen(false)}>Close</button>
          </div>
          <p>SMS brings client text messaging into one workspace. Staff can find a client, send a template or individual message, review sent and received SMS in a chronological conversation, identify replies needing attention and view a simple SMS activity report. The current version demonstrates these workflows using sample records; future two-way messaging requires an approved provider and API.</p>
        </aside>
      )}

      <div className="panel sms-workspace-toolbar">
        <div className="sms-workspace-heading"><strong>Client communication workspace</strong><span>Compose on the left. View messages on the right when needed.</span></div>
      </div>

      <div className={`sms-compose-view-layout ${!visibleSections.viewer ? "is-viewer-hidden" : ""}`}>
      <article className="panel sms-create-panel" ref={createSmsRef}>
        <div className="panel-heading">
          <div>
            <h3>Create SMS</h3>
            <p className="sms-panel-note">Send a one-off message to a saved client or mobile number.</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="sms-recipient-group">
            <label htmlFor="sms-recipient">Client</label>
            <div className="sms-client-row">
              <div className="sms-recipient-wrap">
                <input
                  id="sms-recipient"
                  autoComplete="off"
                  value={recipientQuery}
                  placeholder="Search clients A–Z"
                  aria-expanded={recipientOpen}
                  aria-controls="sms-client-options"
                  onFocus={() => {
                    if (!manualEntry) setRecipientOpen(true);
                  }}
                  onChange={(event) => {
                    setRecipientQuery(event.target.value);
                    setSelectedClientId("");
                    setManualEntry(false);
                    setManualName("");
                    setRecipientOpen(true);
                    const selectedTemplateRecord = templates.find((item) => item.id === selectedTemplate);
                    if (selectedTemplateRecord) {
                      setMessage(personalizeMessage(
                        templateOverrides[selectedTemplateRecord.id] ?? selectedTemplateRecord.body,
                        undefined,
                        bookings,
                        getFeedbackCommunicationConfig().feedbackUrl,
                        "",
                        selectedTemplateRecord.category === "Feedback"
                      ));
                    }
                  }}
                />
                {recipientOpen && !manualEntry && (
                  <div className="sms-client-options" id="sms-client-options" role="listbox" aria-label="Saved clients">
                    {matchingClients.length ? matchingClients.map((client) => (
                      <button
                        type="button"
                        role="option"
                        aria-selected={selectedClientId === client.id}
                        key={client.id}
                        onClick={() => selectClient(client.id)}
                      >
                        <span>{client.name}</span><small>{client.mobile}</small>
                      </button>
                    )) : <p>No saved clients found.</p>}
                  </div>
                )}
              </div>
              <button type="button" className="sms-add-number" aria-label="Enter a manual mobile number" title="Enter a manual mobile number" onClick={enterManualNumber}>+</button>
              <label className="sms-client-view-select">View
                <select value={inlineView} onChange={(event) => chooseSmsView(event.target.value)} aria-label="Client communication view">
                  <option value="">None — blank</option>
                  {communicationFilters.map((item) => <option key={item} value={item}>{item === "All" ? "All messages" : item}</option>)}
                </select>
              </label>
            </div>
            {manualEntry && (
              <>
                <label className="sms-subfield" htmlFor="sms-manual-number">
                  Mobile number
                  <input id="sms-manual-number" autoFocus value={manualNumber} placeholder="Enter mobile number" onChange={(event) => setManualNumber(event.target.value)} />
                </label>
                <label className="sms-subfield" htmlFor="sms-manual-name">
                  Name (optional)
                  <input id="sms-manual-name" value={manualName} placeholder="Enter client name" onChange={(event) => {
                    setManualName(event.target.value);
                    const body = template ? templateOverrides[template.id] ?? template.body : message;
                    setMessage(personalizeMessage(body, selectedClient, bookings, getFeedbackCommunicationConfig().feedbackUrl, event.target.value, template?.category === "Feedback"));
                  }} />
                </label>
              </>
            )}
            {selectedClient && <span className="sms-recipient-detail">Mobile: {selectedClient.mobile}</span>}
            {!selectedClient && !manualEntry && recipientQuery.trim() && <span className="sms-recipient-detail">Select a saved client, or use + to enter a number.</span>}
          </div>

          <label>
            Template
            <div className="sms-template-control">
              <select value={selectedTemplate} onChange={(event) => chooseTemplate(event.target.value)}>
                <option value="">No template</option>
                {templates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <button type="button" className="secondary-button" onClick={() => setCreateTemplateOpen((open) => !open)}>+ New Template</button>
              <button
                type="button"
                className="secondary-button"
                disabled={!template}
                onClick={() => {
                  if (!template) return;
                  setTemplateDraft(templateOverrides[template.id] ?? template.body);
                  setEditingTemplate((editing) => !editing);
                }}
              >
                Edit
              </button>
            </div>
          </label>


          {createTemplateOpen && <div className="full-span sms-template-editor sms-new-template">
            <h4>Create your SMS template</h4>
            <label>Template name<input value={newTemplateName} onChange={(event) => setNewTemplateName(event.target.value)} placeholder="e.g. Appointment follow-up" /></label>
            <label>Category<select value={newTemplateCategory} onChange={(event) => setNewTemplateCategory(event.target.value as SmsTemplateCategory)}>{(["General", "Confirmation", "Reminder", "Welfare", "Consent"] as SmsTemplateCategory[]).map((category) => <option key={category}>{category}</option>)}</select></label>
            <label>Message<textarea rows={4} value={newTemplateBody} onChange={(event) => setNewTemplateBody(event.target.value)} placeholder="Write the reusable SMS message" /></label>
            <div className="button-row"><button type="button" className="primary-button" onClick={createTemplate}>Save template</button><button type="button" onClick={() => setCreateTemplateOpen(false)}>Cancel</button></div>
          </div>}

          {editingTemplate && template && (
            <div className="full-span sms-template-editor">
              <label htmlFor="sms-template-draft">Edit {template.name}</label>
              <textarea id="sms-template-draft" rows={4} value={templateDraft} onChange={(event) => setTemplateDraft(event.target.value)} />
              <div className="button-row">
                <button type="button" className="primary-button" onClick={saveTemplateEdit}>Save template for this demo</button>
                <button type="button" onClick={() => setEditingTemplate(false)}>Cancel</button>
                {template.id.startsWith("custom-") && <button type="button" className="secondary-button" onClick={removeCustomTemplate}>Delete custom template</button>}
              </div>
            </div>
          )}

          <label className="full-span">
            Message
            <textarea rows={5} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write a message or choose a template" />
          </label>
        </div>

        <div className="sms-compose-footer">
          <div className="button-row">
            <button className="primary-button" type="button" disabled={!recipientNumber.trim() || !message.trim()} onClick={() => template?.category === "Feedback" ? openFeedbackRequest() : void sendSms()}>
              {template?.category === "Feedback" ? "Send Feedback Request" : "Send SMS (Demo)"}
            </button>
            <span className="muted">{template ? `Template: ${template.category}` : "Ad-hoc message"}</span>
          </div>
          {notice && <p className="sms-notice" role="status">{notice}</p>}
        </div>
      </article>
      {visibleSections.viewer && <aside className="panel sms-inline-preview" aria-label="Selected SMS messages">
        <div className="panel-heading"><h3>Message viewer</h3><div className="sms-panel-controls">{inlineView && <button className="secondary-button" type="button" onClick={()=>setInlineView("")}>Clear view</button>}<button type="button" className="secondary-button" onClick={()=>setSectionVisible("viewer",false)}>Hide viewer</button></div></div>
        {!inlineView ? <div className="sms-preview-blank"><p>Select a View option to see messages here.</p></div> :
          <div className="sms-inline-messages" role="region" aria-label={inlineView==="All"?"All SMS messages":inlineView}>
            <p className="sms-panel-note">{inlineView==="All"?"All SMS messages":inlineView} · {filteredCommunications.length} records</p>
            {[...filteredCommunications].reverse().map(record=><article key={record.id} className={`sms-message-bubble ${record.direction==="Sent"?"is-sent":"is-received"}`}>
              <div className="sms-bubble-heading"><strong>{record.recipientName} · {record.direction}</strong><time>{formatDateTime(record.timestamp)}</time></div>
              <p>{record.message||record.title}</p>
              <div className="sms-bubble-footer"><span>{record.status}</span>{record.status==="Unread"&&<button type="button" className="sms-mark-read" onClick={()=>markAsRead(record.id)}>Mark read</button>}</div>
            </article>)}
            {!filteredCommunications.length&&<p className="sms-empty-conversation">No messages match this view.</p>}
          </div>}
      </aside>}
      </div>
      {!visibleSections.viewer && <div className="sms-viewer-restore"><button type="button" className="secondary-button" onClick={()=>setSectionVisible("viewer",true)}>Show Message Viewer</button><span>Communication Record is open below.</span></div>}

      {/* Keep the compose workspace first for immediate access; summary cards remain below. */}
      <div className="sms-summary" aria-label="SMS summary">
        {summaryOrder.map((id) => summaryCards.find((card) => card.id === id)).filter((card): card is typeof summaryCards[number] => Boolean(card) && !hiddenSummaryCards.has(card!.id)).map((card) => (
          <div className={`${card.className} sms-summary-interactive`} key={card.id}
            draggable onDragStart={() => setDragSummary(card.id)} onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); if (dragSummary) swapSummary(dragSummary, card.id); setDragSummary(null); }}
            onDragEnd={() => setDragSummary(null)}>
            <button type="button" className="sms-summary-open" onClick={() => chooseSmsView(card.id === "sent" ? "SMS Sent" : card.id === "received" ? "SMS Received" : "Unread / Action Required")} aria-label={`View ${card.label}`}>
              <span>{card.label}</span><strong>{card.value}</strong>
            </button>
            <div className="sms-summary-options">
              <button type="button" className="sms-summary-menu-button" aria-label={`Options for ${card.label}`} aria-expanded={summaryMenu === card.id} onClick={() => setSummaryMenu(summaryMenu === card.id ? null : card.id)}>⋯</button>
              {summaryMenu === card.id && <div className="sms-summary-menu">
                <button type="button" onClick={() => { moveSummary(card.id, -1); setSummaryMenu(null); }}>Move earlier</button>
                <button type="button" onClick={() => { moveSummary(card.id, 1); setSummaryMenu(null); }}>Move later</button>
                <button type="button" onClick={() => { setHiddenSummaries(new Set([...hiddenSummaryCards, card.id])); setSummaryMenu(null); }}>Hide card</button>
                <button type="button" onClick={() => navigate("/settings?section=Communication&from=sms")}>SMS settings</button>
              </div>}
            </div>
          </div>
        ))}
      </div>
      {hiddenSummaryCards.size > 0 && <button type="button" className="sms-summary-restore" onClick={() => setHiddenSummaries(new Set())}>Restore hidden SMS cards ({hiddenSummaryCards.size})</button>}


      {feedbackContext && <FeedbackRequestModal context={feedbackContext} onClose={() => setFeedbackContext(null)} onSent={() => setNotice("Feedback request sent and recorded in Communication Record.")} />}

      <article className="panel sms-record-panel" ref={recordRef} hidden={!visibleSections.records}>
        <div className="panel-heading sms-record-heading">
          <div>
            <h3>Communication Record</h3>
            <p className="sms-panel-note">
              {selectedClient ? `History for ${selectedClient.name}` : manualEntry && manualNumber ? `History for ${manualNumber}` : recipientQuery.trim() ? `Matching history for “${recipientQuery.trim()}”` : "Newest activity first"}
            </p>
          </div>
          <div className="sms-panel-controls"><button type="button" className="secondary-button" onClick={printRecord}>Print / Save PDF</button>{hasRecipientFilter && <button type="button" className="secondary-button" onClick={showAllCommunications}>Show all communications</button>}
            <button type="button" className="secondary-button" onClick={() => setSectionVisible("records", false)}>Hide records</button></div>
        </div>

        <section className="sms-print-sheet" aria-label="Printable SMS communication record">
          <header className="sms-print-header"><div className="sms-print-brand">CLIENT ENGAGEMENT SYSTEM <span>COMMUNICATIONS</span></div><h1>SMS Communication Record</h1><p className="sms-print-subtitle">Message history and activity report</p></header>
          <div className="sms-print-meta"><div><span>CLIENT / SCOPE</span><strong>{selectedClient ? selectedClient.name : manualEntry && manualNumber ? manualNumber : recipientQuery.trim() || "All clients"}</strong></div><div><span>MESSAGE FILTER</span><strong>{filter === "All" ? "All SMS" : filter}</strong></div><div><span>GENERATED</span><strong>{new Intl.DateTimeFormat("en-AU", {dateStyle:"medium",timeStyle:"medium",hour12:true}).format(printGeneratedAt)}</strong></div><div><span>RECORDS</span><strong>{filteredCommunications.length}</strong></div></div>
          <table><thead><tr><th>Client / Mobile</th><th>Direction</th><th>Message</th><th>Date &amp; Time</th><th>Status</th></tr></thead>
            <tbody>{filteredCommunications.map((record) => <tr key={record.id}><td>{record.recipientName}<div>{record.recipientNumber}</div></td><td>{record.direction}</td><td>{record.message ?? record.title}</td><td>{formatDateTime(record.timestamp)}</td><td>{record.status}</td></tr>)}</tbody>
          </table>
          {!filteredCommunications.length && <p>No SMS records match the selected filters.</p>}
          <footer className="sms-print-footer"><strong>Client Engagement System</strong><span>Generated {new Intl.DateTimeFormat("en-AU",{dateStyle:"medium",timeStyle:"medium"}).format(printGeneratedAt)} · Demonstration record; carrier delivery not independently verified.</span></footer>
        </section>
        <div className="sms-filter-bar" role="group" aria-label="Filter communications">
          {communicationFilters.map((item) => (
            <button key={item} type="button" className={filter === item ? "sms-filter active" : "sms-filter"} aria-pressed={filter === item} onClick={() => setFilter(item)}>
              {item}{item === "Unread / Action Required" && unreadCount > 0 ? ` (${unreadCount})` : ""}
            </button>
          ))}
        </div>

        <div className="sms-view-toggle" role="group" aria-label="Communication record display"><button type="button" className={viewMode === "conversation" ? "sms-filter active" : "sms-filter"} aria-pressed={viewMode === "conversation"} onClick={() => setViewMode("conversation")}>Conversation</button><button type="button" className={viewMode === "table" ? "sms-filter active" : "sms-filter"} aria-pressed={viewMode === "table"} onClick={() => setViewMode("table")}>Detailed records</button></div>
        {viewMode === "conversation" && <div className="sms-conversation" aria-label="Client SMS conversation">{[...filteredCommunications].reverse().map((record) => <article key={record.id} className={`sms-message-bubble ${record.direction === "Sent" ? "is-sent" : "is-received"}`}><div className="sms-bubble-heading"><strong>{record.recipientName} · {record.direction === "Sent" ? "Sent" : "Received"}</strong><time>{formatDateTime(record.timestamp)}</time></div><p>{record.message || record.title}</p><div className="sms-bubble-footer"><span>{record.category ?? record.title} · {record.status}</span>{record.status === "Unread" && <button type="button" className="sms-mark-read" onClick={() => markAsRead(record.id)}>Mark read</button>}</div></article>)}{!filteredCommunications.length && <p className="sms-empty-conversation">No SMS messages match this view.</p>}</div>}
        {viewMode === "table" && <div className="table-wrap">
          <table className="sms-record-table">
            <thead>
              <tr>
                <th>Client / Number</th>
                <th>Channel</th>
                <th>Direction</th>
                <th>Title / Category</th>
                <th>Date &amp; Time</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredCommunications.map((record) => {
                const unread = record.channel === "SMS" && record.direction === "Received" && record.status === "Unread";
                return (
                  <tr key={record.id} className={unread ? "sms-unread-row" : undefined}>
                    <td>
                      <strong>{record.recipientName}</strong>
                      <span className="sms-table-secondary">{record.recipientNumber}</span>
                      {record.message && <span className="sms-message-snippet">{record.message}</span>}
                    </td>
                    <td>{record.channel}</td>
                    <td>{record.direction}</td>
                    <td>
                      <strong>{record.title}</strong>
                      {record.templateUsed && <span className="sms-table-secondary">{record.templateUsed}</span>}
                      {record.category && <span className="sms-table-secondary">Category: {record.category}</span>}
                      {record.source && <span className="sms-table-secondary">Source: {record.source}</span>}
                      {record.relatedAppointment && <span className="sms-table-secondary">{record.relatedAppointment}</span>}
                    </td>
                    <td>{formatDateTime(record.timestamp)}</td>
                    <td><span className={unread ? "sms-status unread" : "sms-status"}>{record.status}</span></td>
                    <td>{unread && <button type="button" className="sms-mark-read" onClick={() => markAsRead(record.id)}>Mark read</button>}</td>
                  </tr>
                );
              })}
              {!filteredCommunications.length && (
                <tr><td className="sms-empty-state" colSpan={7}>No communications match this selection.</td></tr>
              )}
            </tbody>
          </table>
        </div>}
      </article>
      {!visibleSections.records && <button type="button" className="secondary-button sms-section-restore" onClick={() => setSectionVisible("records", true)}>Show Communication Record</button>}

      <article className="panel sms-report-panel" ref={reportsRef} hidden={!visibleSections.reports}>
        <div className="panel-heading">
          <div>
            <h3>SMS Reports</h3>
            <p className="sms-panel-note">Prototype sent-message totals by category.</p>
          </div>
          <button type="button" className="secondary-button" onClick={() => setSectionVisible("reports", false)}>Hide report</button>
        </div>
        <div className="table-wrap">
          <table className="sms-report-table">
            <thead>
              <tr><th>Category</th><th>SMS Sent</th><th>Most Recent</th></tr>
            </thead>
            <tbody>
              {smsReportCategories.map((row) => (
                <tr key={row.category}>
                  <td>{row.category}</td>
                  <td>{row.count}</td>
                  <td>{row.latest ? formatDateTime(row.latest) : "No activity"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
      {!visibleSections.reports && <button type="button" className="secondary-button sms-section-restore" onClick={() => setSectionVisible("reports", true)}>Show SMS Reports</button>}
    </section>
  );
}