import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import StatusBadge from "../../components/ui/StatusBadge";
import SelfBookingReports from "../../components/SelfBookingReports";
import BookingSourceComparison from "../../components/BookingSourceComparison";
import OperationalRegisterPrint from "../../components/OperationalRegisterPrint";
import CoiReport from "../../components/CoiReport";
import {listFeedbackAttachments,saveFeedbackAttachment,deleteFeedbackAttachment,type FeedbackAttachment} from "../../services/reporting/feedbackAttachmentStore";
import ClientJourneyVisualReport from "../../components/ClientJourneyVisualReport";
import { printReportPdf } from "../../utils/printReportPdf";
import AppointmentsPrintReports, { appointmentPrintOptions, defaultAppointmentPrintOptions, isReportNoShow, type AppointmentPrintOption, type AppointmentPrintMode } from "../../components/AppointmentsPrintReports";
import { useBookings } from "../../hooks/useBookings";
import { useCommunicationRecords } from "../../hooks/useCommunicationRecords";
import { bookingDateKey } from "../../utils/bookingFormat";
import type { Booking } from "../../types";
import {
  feedbackActivities as sampleFeedbackActivities,
  getReportCommunications,
  historicalAppointments,
  reportingClients,
  reportingSites,
  reportingStaff,
  safetyActivities as sampleSafetyActivities,
  welfareActivities as sampleWelfareActivities,
  type AppointmentOutcome,
  type ReportAppointment,
  type WelfareActivity,
  type SafetyActivity,
  type FeedbackActivity
} from "./reportingData";
import "./reporting.css";

const reportAreas = [
  { id: "journey", title: "Client Journey Report", description: "An individual client’s recorded engagement history, including appointments, contact, welfare, safety and feedback. Counselling notes, financial information and case plans are excluded.", icon: "◎" },
  { id: "appointments", title: "Appointments & Attendance", description: "An overall service report of appointment bookings, attendance, no-shows, cancellations and repeat sessions. Counselling notes, financial information and case plans are excluded.", icon: "▦" },
  { id: "self-engagement", title: "Self-Booking Client Engagement", description: "Track the attendance and follow-up outcomes of clients who self-booked.", icon: "✓" },
  { id: "self-slots", title: "Self-Booking Slot Availability & Usage", description: "Review published 90-minute slots, utilisation and booked times.", icon: "▤" },
  { id: "no-shows", title: "No Show Report", description: "Review missed appointments, reasons and rebooking activity.", icon: "!" },
  { id: "welfare", title: "Welfare & Re-engagement", description: "Track Welfare activity and client re-engagement outcomes.", icon: "♡" },
  { id: "safety", title: "Safety Report", description: "Review Safety flags, restrictions and approvals.", icon: "◇" },
  { id: "coi", title: "Conflict of Interest (COI)", description: "Active and inactive conflict registers, reasons, overrides and three PDF designs.", icon: "⚖" },
  { id: "communication", title: "Communication & Feedback", description: "Review SMS, email and client feedback activity.", icon: "✉" }

] as const;

type ReportId = (typeof reportAreas)[number]["id"];
type Period = "Day" | "Week" | "Month" | "3 Months" | "6 Months" | "Year" | "Custom";
type JourneyPeriod = "All Time" | "30 Days" | "3 Months" | "6 Months" | "Year" | "Custom";
type JourneyCategory = "All" | "Appointments" | "Rebook" | "Communication" | "No Show" | "Welfare" | "Safety" | "Feedback";
type TimelineEvent = {
  id: string;
  clientId: string;
  date: string;
  time?: string;
  title: string;
  detail: string;
  staff: string;
  site?: string;
  category: Exclude<JourneyCategory, "All">;
};

const periods: Period[] = ["Day", "Week", "Month", "3 Months", "6 Months", "Year", "Custom"];
const noShowReasons = ["No response / did not attend", "Client cancelled", "Service cancelled", "Client unwell", "Transport issue", "Client unavailable", "Other"];
const noShowReasonLabel=(item:ReportAppointment)=>item.reason??(item.outcome==="Client Cancelled"?"Client cancelled":item.outcome==="Service Cancelled"?"Service cancelled":"No response / did not attend");
const welfareOutcomes = ["Waiting for response", "Client responded", "Rebooked", "No response", "Referred", "Closed", "No further action"];
const welfareSources = ["No Show follow-up", "Financial Counsellor concern", "Client requested follow-up", "Other"];
const safetyFlags = ["Aggression / abuse", "Threats", "Incident report linked", "Inappropriate contact", "Special conditions", "Other"];
const safetyStatuses = ["Active", "Cleared", "Restricted", "Approval Required"];
const channels = ["All", "SMS", "Email"] as const;
const communicationTypes = ["All", "Confirmation", "Reminder", "Welfare", "Consent", "Feedback", "General"] as const;
const journeyPeriods: JourneyPeriod[] = ["All Time", "30 Days", "3 Months", "6 Months", "Year", "Custom"];

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getPeriodBounds(period: Period, customStart: string, customEnd: string, anchorDate = localDateString(new Date())) {
  // An anchor date allows historical day/week/month/year selections, without
  // changing the established custom From-To behaviour.
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(anchorDate)
    ? new Date(anchorDate + "T12:00:00") : new Date();
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  let end = new Date(start);

  if (period === "Day") {
    // start and end use the selected anchor date
  } else if (period === "Week") {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    end = new Date(start);
    end.setDate(start.getDate() + 6);
  } else if (period === "Month") {
    start.setDate(1);
    end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
  } else if (period === "3 Months" || period === "6 Months") {
    const months = period === "3 Months" ? 3 : 6;
    start.setDate(1);
    start.setMonth(start.getMonth() - months + 1);
    end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  } else if (period === "Year") {
    start.setMonth(0, 1);
    end = new Date(anchor.getFullYear(), 11, 31);
  } else {
    const todayString = localDateString(anchor);
    const selectedStart = customStart || customEnd || todayString;
    const selectedEnd = customEnd || customStart || todayString;
    return { start: selectedStart <= selectedEnd ? selectedStart : selectedEnd, end: selectedStart <= selectedEnd ? selectedEnd : selectedStart };
  }
  return { start: localDateString(start), end: localDateString(end) };
}

function matchesDate(date: string, bounds: { start: string; end: string }) {
  return date >= bounds.start && date <= bounds.end;
}

function formatDate(date: string) {
  if (!date) return "—";
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function clientName(clientId: string) {
  return reportingClients.find((client) => client.id === clientId)?.name ?? "Unknown client";
}

function bookingSite(clientId: string, appointments: ReportAppointment[]) {
  const clientBooking = appointments.filter((appointment) => appointment.clientId === clientId)
    .sort((left, right) => right.date.localeCompare(left.date))[0];
  return clientBooking?.site ?? reportingClients.find((client) => client.id === clientId)?.suburb ?? "—";
}

function fromLiveBooking(booking: Booking): ReportAppointment {
  const status: AppointmentOutcome = booking.status === "Cancelled"
    ? booking.cancellationSource === "staff" ? "Service Cancelled" : "Client Cancelled"
    : booking.status;
  return {
    id: booking.id,
    clientId: booking.clientId,
    date: bookingDateKey(booking.date),
    time: booking.time,
    staff: booking.staff,
    site: booking.site,
    session: booking.sessionNumber ?? 1,
    outcome: status,
    bookingSource: booking.bookingSource,
    reason: booking.noShowReason,
    comments: booking.noShowComments
  };
}

function statusClass(value: string) {
  return value.toLowerCase().replaceAll(" ", "-").replaceAll("/", "-");
}

function numberLabel(value: number) {
  return new Intl.NumberFormat("en-AU").format(value);
}

function exportCsv(filename: string, rows: Array<Record<string, string | number>>) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => `"${String(row[header] ?? "").replaceAll('"', '""')}"`).join(","))
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function ReportActions({ rows, filename, showPrint=true }: { rows: Array<Record<string, string | number>>; filename: string; showPrint?:boolean }) {
  return (
    <div className="report-actions">
      <button type="button" onClick={() => exportCsv(filename, rows)} disabled={rows.length === 0}>Export CSV</button>
      {showPrint&&<button type="button" onClick={() => window.print()}>Print Report</button>}
    </div>
  );
}

const homeMetricLabels = ["Appointments", "Attendance Rate", "No Show Rate", "Welfare Re-engagement", "Feedback Rating"];
const homeMetricOrderKey = "ces-report-home-metric-order";

function readHomeMetricOrder(): string[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(homeMetricOrderKey) ?? "null");
    if (!Array.isArray(raw)) return [...homeMetricLabels];
    return [...new Set([...raw.filter((value): value is string => typeof value === "string" && homeMetricLabels.includes(value)), ...homeMetricLabels])];
  } catch { return [...homeMetricLabels]; }
}

function SummaryCards({ items, movable = false }: { items: Array<{ label: string; value: string | number; note?: string }>; movable?: boolean }) {
  const [metricOrder, setMetricOrder] = useState<string[]>(readHomeMetricOrder);
  const [draggedMetric, setDraggedMetric] = useState<string | null>(null);
  const orderedItems = movable ? [...items].sort((a,b) => metricOrder.indexOf(a.label) - metricOrder.indexOf(b.label)) : items;

  function moveMetric(from: string, to: string) {
    if (!movable || from === to) return;
    const updated = [...metricOrder];
    const source = updated.indexOf(from);
    const target = updated.indexOf(to);
    if (source < 0 || target < 0) return;
    updated.splice(source, 1);
    updated.splice(updated.indexOf(to), 0, from);
    setMetricOrder(updated);
    window.localStorage.setItem(homeMetricOrderKey, JSON.stringify(updated));
  }

  return (
    <div className={`report-summary-grid ${movable ? "report-home-movable" : ""}`}>
      {orderedItems.map((item) => (
        <article
          className={`report-stat ${movable ? `report-metric-${item.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")} ${draggedMetric === item.label ? "is-dragging" : ""}` : ""}`}
          key={item.label}
          draggable={movable}
          onDragStart={movable ? event => { event.dataTransfer.setData("text/plain", item.label); event.dataTransfer.effectAllowed = "move"; setDraggedMetric(item.label); } : undefined}
          onDragOver={movable ? event => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; } : undefined}
          onDrop={movable ? event => { event.preventDefault(); moveMetric(event.dataTransfer.getData("text/plain") || draggedMetric || "", item.label); setDraggedMetric(null); } : undefined}
          onDragEnd={movable ? () => setDraggedMetric(null) : undefined}
          title={movable ? "Drag to rearrange reporting cards" : undefined}
        >
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          {item.note && <small>{item.note}</small>}
        </article>
      ))}
    </div>
  );
}

function Filters({
  period,
  setPeriod,
  site,
  setSite,
  staff,
  setStaff,
  anchorDate,
  setAnchorDate,
  customStart,
  setCustomStart,
  customEnd,
  setCustomEnd,
  showSite = true,
  showStaff = true,
  children
}: {
  period: Period;
  setPeriod: (period: Period) => void;
  site: string;
  setSite: (site: string) => void;
  staff: string;
  setStaff: (staff: string) => void;
  anchorDate: string;
  setAnchorDate: (value: string) => void;
  customStart: string;
  setCustomStart: (value: string) => void;
  customEnd: string;
  setCustomEnd: (value: string) => void;
  showSite?: boolean;
  showStaff?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="report-filters" aria-label="Report filters">
      <label>
        Date range
        <select value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
          {periods.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      {period !== "Custom" && (
        <label>Choose date (past or present)<input type="date" value={anchorDate} onChange={(event) => setAnchorDate(event.target.value)} /></label>
      )}
      {period === "Custom" && (
        <>
          <label>From<input type="date" value={customStart} onChange={(event) => setCustomStart(event.target.value)} /></label>
          <label>To<input type="date" value={customEnd} onChange={(event) => setCustomEnd(event.target.value)} /></label>
        </>
      )}
      {showSite && (
        <label>
          Site
          <select value={site} onChange={(event) => setSite(event.target.value)}>
            <option>All Sites</option>
            {reportingSites.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      )}
      {showStaff && (
        <label>
          Staff member
          <select value={staff} onChange={(event) => setStaff(event.target.value)}>
            <option>All Staff</option>
            {reportingStaff.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      )}
      {children}
    </div>
  );
}

function OutcomeBars({ values }: { values: Array<{ label: string; value: number; tone?: string }> }) {
  const max = Math.max(1, ...values.map((item) => item.value));
  return (
    <div className="report-bars">
      {values.map((item) => (
        <div className="report-bar-row" key={item.label}>
          <span>{item.label}</span>
          <div className="report-bar-track"><div className={`report-bar-fill ${item.tone ?? ""}`} style={{ width: `${(item.value / max) * 100}%` }} /></div>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  );
}

function TableEmpty({ columns, message = "No records match these filters." }: { columns: number; message?: string }) {
  return <tr><td colSpan={columns} className="report-empty">{message}</td></tr>;
}

function makeTimeline(appointments: ReportAppointment[], welfareActivities: WelfareActivity[], safetyActivities: SafetyActivity[], feedbackActivities: FeedbackActivity[], liveBookings: Booking[]): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  // Appointment statuses represent the latest recorded outcome. They are not a
  // trail of separate confirmed/attended events unless a dated event log exists.
  appointments.forEach((appointment) => {
    const details = `Session ${appointment.session} · ${appointment.bookingSource ?? "Staff booking"}`;
    const isNoShow=appointment.outcome==="No Show";
    const isCancelled=appointment.outcome==="Client Cancelled"||appointment.outcome==="Service Cancelled";
    events.push({
      id: `${appointment.id}-outcome`, clientId:appointment.clientId,
      date:appointment.date, time:appointment.time,
      title:isNoShow?"No Show":isCancelled?appointment.outcome:
        appointment.outcome==="Attended"?"Session Attended":
        appointment.outcome==="Confirmed"?"Appointment Confirmed":"Appointment Pending",
      detail:details+(appointment.reason?` · ${appointment.reason}`:""),
      staff:appointment.staff,site:appointment.site,
      category:isNoShow?"No Show":"Appointments"
    });
  });
  welfareActivities.forEach((activity) => {
    events.push({
      id: `${activity.id}-created`, clientId: activity.clientId, date: activity.date, title: "Welfare Created",
      detail: activity.source, staff: activity.staff, site: activity.site, category: "Welfare"
    });
    if (activity.smsSent) events.push({
      id: `${activity.id}-sms`, clientId: activity.clientId, date: activity.date, title: "Welfare SMS Sent",
      detail: "Follow-up message sent", staff: activity.staff, site: activity.site, category: "Welfare"
    });
    if (activity.outcome === "Client responded") events.push({
      id: `${activity.id}-response`, clientId: activity.clientId, date: activity.date, title: "Client Responded",
      detail: "Welfare follow-up response", staff: activity.staff, site: activity.site, category: "Welfare"
    });
    events.push({
      id: `${activity.id}-outcome`, clientId: activity.clientId, date: activity.date, title: "Welfare Outcome",
      detail: activity.outcome, staff: activity.staff, site: activity.site, category: "Welfare"
    });
  });
  safetyActivities.forEach((activity) => {
    events.push({
      id: `${activity.id}-flag`, clientId: activity.clientId, date: activity.date, title: "Safety Flag Added",
      detail: activity.flag, staff: activity.staff, site: activity.site, category: "Safety"
    });
    if (activity.status === "Restricted") events.push({
      id: `${activity.id}-restriction`, clientId: activity.clientId, date: activity.date, title: "Safety Restriction Added",
      detail: activity.restriction, staff: activity.staff, site: activity.site, category: "Safety"
    });
    if (activity.status === "Approval Required") events.push({
      id: `${activity.id}-approval`, clientId: activity.clientId, date: activity.date, title: "Booking Approval Required",
      detail: "Manager approval required", staff: activity.staff, site: activity.site, category: "Safety"
    });
    if (activity.status === "Cleared") events.push({
      id: `${activity.id}-cleared`, clientId: activity.clientId, date: activity.date, title: "Safety Cleared",
      detail: "Flag cleared", staff: activity.staff, site: activity.site, category: "Safety"
    });
  });
  feedbackActivities.forEach((activity) => {
    if (activity.sent) events.push({
      id: `${activity.id}-sent`, clientId: activity.clientId, date: activity.date, title: "Feedback SMS Sent",
      detail: "Feedback request sent", staff: activity.staff, site: activity.site, category: "Feedback"
    });
    if (activity.rating) events.push({
      id: `${activity.id}-received`, clientId: activity.clientId, date: activity.date, title: "Feedback Received",
      detail: `${"★".repeat(activity.rating)}${"☆".repeat(5 - activity.rating)} · ${activity.rating} / 5`,
      staff: activity.staff, site: activity.site, category: "Feedback"
    });
  });
  getReportCommunications().forEach((record) => {
    if (!record.clientId) return;
    const title = record.templateUsed || record.title;
    const category = record.category === "Feedback" || title.toLowerCase().includes("feedback") ? "Feedback"
      : title.toLowerCase().includes("welfare") ? "Welfare"
        : "Communication";
    const eventTitle = record.category === "Feedback" && record.direction === "Sent"
        ? "Feedback Request Sent"
        : record.category === "Feedback" && record.direction === "Received"
          ? "Feedback Received"
        : record.channel === "Email"
      ? `Email ${record.direction}`
      : record.direction === "Received"
        ? "SMS Received"
        : title.toLowerCase().includes("confirmation") ? "Confirmation SMS Sent"
          : title.toLowerCase().includes("reminder") ? "Reminder SMS Sent"
            : title.toLowerCase().includes("consent") ? "Consent SMS Sent"
              : title.toLowerCase().includes("feedback") ? "Feedback SMS Sent"
                : title.toLowerCase().includes("welfare") ? "Welfare SMS Sent"
                  : "SMS Sent";
    events.push({
      id: record.id, clientId: record.clientId, date: localDateString(new Date(record.timestamp)),
      time: new Date(record.timestamp).toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit" }),
      title: eventTitle,
      detail: `${record.status}${record.sessionNumber ? ` · Session ${record.sessionNumber}` : ""}`,
      staff: record.staff,
      site: bookingSite(record.clientId, appointments), category
    });
    if (record.category === "Feedback" && record.feedbackResponseReceived && record.starRating) {
      events.push({
        id: `${record.id}-response`,
        clientId: record.clientId,
        date: localDateString(new Date(record.feedbackResponseDate ?? record.timestamp)),
        title: "Feedback Received",
        detail: `${"★".repeat(record.starRating)}${"☆".repeat(5 - record.starRating)} · ${record.starRating} / 5`,
        staff: record.staff,
        site: bookingSite(record.clientId, appointments),
        category: "Feedback"
      });
    }
  });
  // Rebooks come only from explicit workflow actions; later appointments alone
  // are not proof that a rebooking action took place.
  liveBookings.forEach(booking=>{
    const hasHistory=(booking.welfareHistory??[]).some(entry=>/rebook|book next/i.test(entry.action));
    for(const [index,record] of (booking.welfareHistory??[]).entries()){
      if(!/rebook|book next/i.test(record.action))continue;
      const parsed=new Date(record.at);
      const valid=!Number.isNaN(parsed.getTime());
      const eventDate=valid?localDateString(parsed):bookingDateKey(booking.date);
      events.push({
        id:`${booking.id}-rebook-${index}`,clientId:booking.clientId,
        date:eventDate,time:valid?parsed.toLocaleTimeString("en-AU",{hour:"2-digit",minute:"2-digit"}):undefined,
        title:/book next/i.test(record.action)?"Next session booked":"Appointment rebooked",
        detail:record.details||"Rebooking action recorded",
        staff:booking.staff,site:booking.site,category:"Rebook"
      });
    }
    if(booking.rebookReason&&!hasHistory)events.push({
      id:`${booking.id}-rebook-reason`,clientId:booking.clientId,
      date:bookingDateKey(booking.date),title:"Rebooking recorded",
      detail:booking.rebookReason+(booking.rebookComments?` · ${booking.rebookComments}`:""),
      staff:booking.staff,site:booking.site,category:"Rebook"
    });
  });
  return events;
}

export default function Reporting() {
  const liveBookings = useBookings();
  const reportClientName=(id:string)=>liveBookings.find(booking=>booking.clientId===id)?.clientName??clientName(id);
  useCommunicationRecords();
  const navigate = useNavigate();
  const location = useLocation();
  const reportQuery = new URLSearchParams(location.search);
  const requestedReport = reportQuery.get("report");
  const requestedView = reportQuery.get("view");
  const reportStart=reportQuery.get("start") ?? "";
  const reportEnd=reportQuery.get("end") ?? "";
  const hasReportDates=/^\d{4}-\d{2}-\d{2}$/.test(reportStart) && /^\d{4}-\d{2}-\d{2}$/.test(reportEnd);
  const origin=reportQuery.get("from");
  const originPath:Record<string,string>={pending:"/pending",confirmed:"/confirmed",bookings:"/bookings",welfare:"/welfare","self-booking":"/self-booking"};
  const returnPath=origin ? originPath[origin] : undefined;
  const allowedReport = reportAreas.find(item=>item.id===requestedReport)?.id ?? null;
  const [reportTitleOpen, setReportTitleOpen] = useState(false);
  const reportTitleRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!reportTitleOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!reportTitleRef.current?.contains(event.target as Node)) setReportTitleOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setReportTitleOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [reportTitleOpen]);

  const [activeReport, setActiveReport] = useState<ReportId | null>(()=>allowedReport);
  const [period, setPeriod] = useState<Period>(hasReportDates?"Custom":"Month");
  const [anchorDate, setAnchorDate] = useState(() => localDateString(new Date()));
  const [site, setSite] = useState("All Sites");
  const [staff, setStaff] = useState("All Staff");
  const [customStart, setCustomStart] = useState(hasReportDates?reportStart:"");
  const [customEnd, setCustomEnd] = useState(hasReportDates?reportEnd:"");
  const [noShowReason, setNoShowReason] = useState("All reasons");
  const [noShowRepeat, setNoShowRepeat] = useState("All clients");
  const [sessionFilter, setSessionFilter] = useState("All Sessions");
  const [appointmentView, setAppointmentView] = useState<"Overview" | "Pending" | "Confirmed" | "Self-Booking Portal" | "Client Sessions" | "Attendance Outcomes">(()=>requestedView==="Pending"||requestedView==="Confirmed"||requestedView==="Self-Booking Portal"||requestedView==="Attendance Outcomes"?requestedView:"Overview");
  const [welfareOutcome, setWelfareOutcome] = useState("All outcomes");
  const [welfareSource, setWelfareSource] = useState("All sources");
  const [safetyFlag, setSafetyFlag] = useState("All flag types");
  const [safetyStatus, setSafetyStatus] = useState("All statuses");
  const [communicationTab, setCommunicationTab] = useState<"Communication" | "Feedback">("Communication");
  const [channel, setChannel] = useState<(typeof channels)[number]>("All");
  const [communicationType, setCommunicationType] = useState<(typeof communicationTypes)[number]>("All");
  const [starRating, setStarRating] = useState("All ratings");
  const [responseStatus, setResponseStatus] = useState("All responses");
  const [reportClientSearch,setReportClientSearch]=useState("");
  const [feedbackClientId,setFeedbackClientId]=useState("");
  const [feedbackDocuments,setFeedbackDocuments]=useState<FeedbackAttachment[]>([]);
  const [feedbackDocumentMessage,setFeedbackDocumentMessage]=useState("");
  const [includeFeedbackClientPages,setIncludeFeedbackClientPages]=useState(false);
  useEffect(()=>{listFeedbackAttachments().then(setFeedbackDocuments).catch(()=>setFeedbackDocumentMessage("Local PDF storage unavailable in this browser."));},[]);
  const [clientQuery, setClientQuery] = useState("");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [journeyPeriod, setJourneyPeriod] = useState<JourneyPeriod>("All Time");
  const [journeyStart, setJourneyStart] = useState("");
  const [journeyEnd, setJourneyEnd] = useState("");
  const [journeySort, setJourneySort] = useState<"Newest First" | "Oldest First">("Newest First");
  const [journeyCategory, setJourneyCategory] = useState<JourneyCategory>("All");
  const [journeyPrintType, setJourneyPrintType] = useState<"register"|"visual">("register");
  const [journeyPrintCategories,setJourneyPrintCategories]=useState<Exclude<JourneyCategory,"All">[]>(["Appointments","Rebook","Communication","No Show","Welfare","Safety","Feedback"]);
  const [appointmentPrintType, setAppointmentPrintType] = useState<AppointmentPrintMode>("register");
  const [appointmentComparison,setAppointmentComparison]=useState(false);
  const [appointmentPrintSections,setAppointmentPrintSections]=useState<AppointmentPrintOption[]>(defaultAppointmentPrintOptions);
  const [appointmentPrintExpanded,setAppointmentPrintExpanded]=useState(true);

  const communicationHistory=getReportCommunications();
  // The welfare register must use recorded actions: a cancelled booking is not
  // evidence of rebooking, and simply opening Welfare does not mean SMS sent.
  const welfareActivities: WelfareActivity[] = [
    ...sampleWelfareActivities,
    ...liveBookings.filter(booking=>booking.welfareFollowUp||(booking.welfareHistory??[]).some(entry=>/welfare|rebook|book next/i.test(entry.action))).map(booking=>{
      const history=booking.welfareHistory??[];
      const sent=communicationHistory.some(record=>record.category==="Welfare"&&record.direction==="Sent"&&
        (record.appointmentId===booking.id||record.welfareCheckId==="welfare-"+booking.id));
      const responded=communicationHistory.some(record=>record.direction==="Received"&&
        (record.appointmentId===booking.id||record.welfareCheckId==="welfare-"+booking.id));
      const rebooked=history.some(entry=>/^Rebook completed$/i.test(entry.action));
      const activity=history.filter(entry=>/welfare|rebook|book next/i.test(entry.action)).sort((x,y)=>x.at.localeCompare(y.at))[0];
      return {
        id:"W-"+booking.id,clientId:booking.clientId,
        date:activity?.at.slice(0,10)??bookingDateKey(booking.date),
        staff:booking.staff,site:booking.site,source:"No Show follow-up" as const,
        outcome:rebooked?"Rebooked" as const:responded?"Client responded" as const:"Waiting for response" as const,
        smsSent:sent
      };
    })
  ];
  const safetyActivities: SafetyActivity[] = [...sampleSafetyActivities, ...liveBookings.filter(b => b.safetyConcern).map(b => ({
    id:`S-${b.id}`,clientId:b.clientId,date:bookingDateKey(b.date),staff:b.staff,site:b.site,
    flag:"Other" as const,status:"Active" as const,restriction:b.safetyComment ?? "Staff review",approvalRequired:false
  }))];
  const feedbackActivities: FeedbackActivity[] = [...sampleFeedbackActivities, ...getReportCommunications().filter(c => c.category === "Feedback" || Boolean(c.starRating)).filter(c=>Boolean(c.clientId)).map(c => ({
    id:c.id, clientId:c.clientId ?? "", date:c.timestamp.slice(0,10),staff:c.staff,
    site:liveBookings.find(b=>b.clientId===c.clientId)?.site ?? "Goulburn",sent:c.direction==="Sent",
    rating:c.starRating,comment:c.feedbackComment
  }))];
  const appointments = useMemo(
    () => [...historicalAppointments, ...liveBookings.map(fromLiveBooking)],
    [liveBookings]
  );
  const availableNoShowReasons = [...new Set([...noShowReasons,...liveBookings.map(booking=>booking.noShowReason).filter((reason): reason is string=>Boolean(reason))])];
  const bounds = getPeriodBounds(period, customStart, customEnd, anchorDate);
  const appointmentPeriodRows = appointments.filter((item) => matchesDate(item.date, bounds));
  const commonFilter = <T extends { site: string; staff: string }>(rows: T[]) => rows.filter((item) =>
    (site === "All Sites" || item.site === site) && (staff === "All Staff" || item.staff === staff)
  );
  const filteredAppointments = commonFilter(appointmentPeriodRows);
  const sessionFilteredAppointments = filteredAppointments.filter((item) => {
    if (sessionFilter === "Session 1") return item.session === 1;
    if (sessionFilter === "Session 2") return item.session === 2;
    if (sessionFilter === "Session 3+") return item.session >= 3;
    return true;
  });
  const staffFilteredNoShows = filteredAppointments.filter(isReportNoShow);
  const reasonFilteredNoShows = staffFilteredNoShows.filter((item) => noShowReason === "All reasons" || noShowReasonLabel(item) === noShowReason);
  const noShowTotals = new Map<string, number>();
  appointments.filter(isReportNoShow).forEach((item) => noShowTotals.set(item.clientId, (noShowTotals.get(item.clientId) ?? 0) + 1));
  const filteredNoShows = reasonFilteredNoShows.filter((item) => noShowRepeat === "All clients" || (noShowRepeat === "Repeat only" ? (noShowTotals.get(item.clientId) ?? 0) > 1 : (noShowTotals.get(item.clientId) ?? 0) === 1));
  const rebookedNoShowIds = new Set(filteredNoShows.filter(item=>noShowJourney(item).rebooked).map(item=>item.id));
  const unresolvedNoShows = filteredNoShows.filter((item) =>
    !rebookedNoShowIds.has(item.id) && !welfareActivities.some((activity) => activity.clientId === item.clientId && activity.date >= item.date && activity.outcome !== "Waiting for response")
  );
  const noShowStatus = (item: ReportAppointment) => rebookedNoShowIds.has(item.id)
    ? "Rebooked"
    : unresolvedNoShows.some((record) => record.id === item.id) ? "Unresolved" : "Closed";

  const filteredWelfare = commonFilter(welfareActivities.filter((item) => matchesDate(item.date, bounds)))
    .filter((item) => (welfareOutcome === "All outcomes" || item.outcome === welfareOutcome) && (welfareSource === "All sources" || item.source === welfareSource));
  const filteredSafety = commonFilter(safetyActivities.filter((item) => matchesDate(item.date, bounds)))
    .filter((item) => (safetyFlag === "All flag types" || item.flag === safetyFlag) && (safetyStatus === "All statuses" || item.status === safetyStatus));
  const reportSearch=reportClientSearch.trim().toLowerCase();
  const searchClient=(id:string,name:string,mobile="")=>!reportSearch||
    [id,name,mobile,liveBookings.find(item=>item.clientId===id)?.clientName??"",reportingClients.find(item=>item.id===id)?.name??""].some(value=>value.toLowerCase().includes(reportSearch));
  const filteredCommunications = getReportCommunications().filter((record) => {
    const date = record.timestamp.slice(0, 10);
    const recordSite = record.clientId ? bookingSite(record.clientId, appointments) : "—";
    const type = (record.templateUsed || record.title).toLowerCase();
    const typeMatch = communicationType === "All" || type.includes(communicationType.toLowerCase());
    const recordStaff = reportingStaff.includes(record.staff as (typeof reportingStaff)[number]) ? record.staff : "All Staff";
    return matchesDate(date, bounds) &&
      (site === "All Sites" || recordSite === site) &&
      (staff === "All Staff" || recordStaff === staff) &&
      (channel === "All" || record.channel === channel) &&
      typeMatch && searchClient(record.clientId??"",record.recipientName,record.recipientNumber)&&
      (!feedbackClientId||record.clientId===feedbackClientId);
  });
  // Overall feedback KPIs use the date/staff/site population, not the response/rating table filters.
  const feedbackPopulation = feedbackActivities.filter((item) =>
    matchesDate(item.date, bounds) &&
    (site === "All Sites" || item.site === site) &&
    (staff === "All Staff" || item.staff === staff)
  );
  const filteredFeedback = feedbackPopulation.filter((item) =>
    (starRating === "All ratings" || String(item.rating ?? "No response") === starRating) &&
    (responseStatus === "All responses" || (responseStatus === "Response received" ? Boolean(item.rating) : !item.rating))&&
    searchClient(item.clientId,liveBookings.find(booking=>booking.clientId===item.clientId)?.clientName??clientName(item.clientId))&&
    (!feedbackClientId||item.clientId===feedbackClientId)
  );

  const noShowRows = filteredNoShows.map((item) => ({
    Client: reportClientName(item.clientId), "Missed Appointment Date": formatDate(item.date),
    Reason: noShowReasonLabel(item), Comments: item.comments ?? "—",
    "No Show Count": noShowTotals.get(item.clientId) ?? 1,
    "Welfare SMS": noShowJourney(item).sent?"Sent":"Not recorded",
    "Client responded":noShowJourney(item).response?"Yes":"Not recorded",
    Rebooked: noShowJourney(item).rebooked ? "Yes" : "No",
    "Rebook reason":noShowJourney(item).reason,
    "Welfare comments":noShowJourney(item).welfareComments,
    Staff: item.staff, Site: item.site, Status: noShowStatus(item)
  }));
  const welfareRows = filteredWelfare.map((item) => ({
    Client: reportClientName(item.clientId), "Welfare Date": formatDate(item.date), "Reason / Source": item.source,
    "SMS Sent": item.smsSent ? "Yes" : "No", Response: item.outcome === "Client responded" ? "Received" : "—",
    Outcome: item.outcome, Rebooked: item.outcome === "Rebooked" ? "Yes" : "No", Staff: item.staff, Site: item.site, Status: item.outcome
  }));
  const safetyRows = filteredSafety.map((item) => ({
    Client: reportClientName(item.clientId), "Flag Type": item.flag, "Date Added": formatDate(item.date), Status: item.status,
    "Booking Restriction": item.restriction, "Approval Required": item.approvalRequired ? "Yes" : "No",
    "Special Conditions": item.restriction, "Added By": item.staff, Site: item.site
  }));
  const communicationRows = filteredCommunications.map((item) => ({
    "Date & Time": new Date(item.timestamp).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" }),
    "Client / Number": item.recipientName || item.recipientNumber, Channel: item.channel, Direction: item.direction,
    Type: item.templateUsed || item.title, Staff: item.staff, Status: item.status,
    "Related Appointment / Session": item.relatedAppointment || "—"
  }));
  const feedbackRows = filteredFeedback.map((item) => ({
    Date: formatDate(item.date), Client: reportClientName(item.clientId), Staff: item.staff, Site: item.site,
    "Feedback Sent": item.sent ? "Yes" : "No", "Response Received": item.rating ? "Yes" : "No",
    "Star Rating": item.rating ? `${item.rating} / 5` : "—", Comment: item.comment ?? "—"
  }));

  const reportPeriodDescription = `${formatDate(bounds.start)} – ${formatDate(bounds.end)}`;
  const homeAppointments = appointments.filter((item) => matchesDate(item.date, bounds));
  const homeEligible = homeAppointments.filter((item) => item.outcome === "Attended" || item.outcome === "No Show").length;
  const homeAttended = homeAppointments.filter((item) => item.outcome === "Attended").length;
  const homeNoShows = homeAppointments.filter((item) => item.outcome === "No Show").length;
  const monthWelfare = welfareActivities.filter((item) => matchesDate(item.date, bounds));
  const monthReengaged = monthWelfare.filter((item) => item.outcome === "Rebooked" || item.outcome === "Client responded").length;
  const monthFeedback = feedbackActivities.filter((item) => matchesDate(item.date, bounds) && item.rating);
  const averageRating = monthFeedback.length
    ? (monthFeedback.reduce((total, item) => total + (item.rating ?? 0), 0) / monthFeedback.length).toFixed(1)
    : "—";

  function renderFilters(children?: React.ReactNode, showSite = true, showStaff = true) {
    return (
      <Filters
        period={period} setPeriod={setPeriod} anchorDate={anchorDate} setAnchorDate={setAnchorDate} site={site} setSite={setSite}
        staff={staff} setStaff={setStaff} customStart={customStart} setCustomStart={setCustomStart}
        customEnd={customEnd} setCustomEnd={setCustomEnd} showSite={showSite} showStaff={showStaff}
      >
        {children}
      </Filters>
    );
  }

  function appointmentsReport() {
    const views = ["Overview", "Pending", "Confirmed", "Self-Booking Portal", "Client Sessions", "Attendance Outcomes"] as const;
    const filtered = sessionFilteredAppointments;
    const pending = filtered.filter(item => item.outcome === "Pending");
    const confirmed = filtered.filter(item => item.outcome === "Confirmed");
    const selfBooked = filtered.filter(item => item.bookingSource === "Client Self-Booking");
    const attended = filtered.filter(item => item.outcome === "Attended");
    const noShows = filtered.filter(isReportNoShow);
    const eligible = attended.length + noShows.length;
    const distinctClients = new Set(filtered.map(item => item.clientId)).size;
    const sessionCounts = [
      { label: "Session 1", value: filtered.filter(item => item.session === 1).length },
      { label: "Session 2", value: filtered.filter(item => item.session === 2).length },
      { label: "Session 3+", value: filtered.filter(item => item.session >= 3).length }
    ];
    const currentRows = appointmentView === "Pending" ? pending
      : appointmentView === "Confirmed" ? confirmed
      : appointmentView === "Self-Booking Portal" ? selfBooked
      : appointmentView === "Client Sessions" ? filtered
      : appointmentView === "Attendance Outcomes" ? filtered.filter(item => ["Attended", "No Show", "Client Cancelled", "Service Cancelled"].includes(item.outcome))
      : filtered;
    const exportRows = currentRows.map(item => ({
      Date: formatDate(item.date), Time: item.time, Client: reportClientName(item.clientId),
      Staff: item.staff, Site: item.site, Session: `Session ${item.session}`,
      "Booking Source": item.bookingSource === "Client Self-Booking" ? "Self-Booking Portal" : item.bookingSource ?? "Staff / Not recorded",
      Status: item.outcome === "Client Cancelled" ? "No Show (client cancelled)" : item.outcome === "Service Cancelled" ? "No Show (service cancelled)" : item.outcome,
      Comments: item.outcome === "Client Cancelled" ? item.comments ?? item.reason ?? "Client cancelled (notice not specified)" : item.outcome === "Service Cancelled" ? item.comments ?? item.reason ?? "Service cancelled (reason not specified)" : item.comments ?? item.reason ?? ""
    }));
    const filename = `appointments-${appointmentView.toLowerCase().replaceAll(" ", "-")}.csv`;
    return (
      <>
        <p className="report-period-note">An overall service activity report showing appointment bookings, attendance, missed appointments, cancellations and repeat sessions. Counts distinguish appointments from individual clients; client and service cancellations are included in no shows for this report. Counselling notes, financial information and case plans are excluded.</p>
        <p className="report-period-note">Showing {reportPeriodDescription}. Reports are based on the scheduled appointment date. Self-booking is a booking source and may overlap with Pending, Confirmed or Attended.</p>
        <div className="appointments-print-controls">
          {appointmentView==="Overview"&&<label className="journey-print-choice">Print report
            <select value={appointmentPrintType} onChange={event=>setAppointmentPrintType(event.target.value as AppointmentPrintMode)}>
              <option value="register">Detailed Register (Tables)</option>
              <option value="visual">Visual Summary (Charts)</option>
              <option value="pictograph">Pictograph Summary</option>
            </select>
          </label>}
          <button type="button" onClick={()=>printReportPdf(appointmentComparison ? ".reporting-page .booking-comparison-print.appointments-print" : ".reporting-page .report-content > .appointments-print")}>{appointmentView==="Overview"?"Print Selected Report":"Print "+appointmentView+" Register"}</button>
        </div>
        {appointmentView==="Overview"&&!appointmentComparison&&<details className="pdf-section-toggle" open={appointmentPrintExpanded} onToggle={event=>setAppointmentPrintExpanded(event.currentTarget.open)}>
          <summary>PDF sections to include (select multiple)</summary>
          <fieldset className="appointments-print-options">
            <legend>Additional PDF sections (choose any)</legend>
            {appointmentPrintOptions.map(option=><label key={option}>
              <input type="checkbox" checked={appointmentPrintSections.includes(option)}
                onChange={event=>setAppointmentPrintSections(previous=>event.target.checked?[...previous,option]:previous.filter(item=>item!==option))}/>
              <span>{option}</span>
            </label>)}
            <p>The executive summary always includes Total Appointments, Total Clients, Attended, No Shows and Attendance Rate.</p>
          </fieldset>
        </details>}
        {!appointmentComparison&&<AppointmentsPrintReports mode={appointmentPrintType} view={appointmentView} period={reportPeriodDescription}
          site={site} staff={staff} sessionFilter={sessionFilter} allRows={filtered} displayedRows={currentRows} selectedOptions={appointmentPrintSections} clientName={clientName}
          feedbackSummary={{sent:feedbackPopulation.filter(item=>item.sent).length,responses:feedbackPopulation.filter(item=>Boolean(item.rating)).length}}
          safetySummary={{flagged:new Set(commonFilter(safetyActivities.filter(item=>matchesDate(item.date,bounds))).map(item=>item.clientId)).size}}/>}
        {appointmentComparison&&appointmentView==="Overview"&&<BookingSourceComparison rows={filtered} period={reportPeriodDescription} site={site} staff={staff} mode={appointmentPrintType} clientName={clientName}/>}
        {renderFilters(<label>Session number<select value={sessionFilter} onChange={event => setSessionFilter(event.target.value)}><option>All Sessions</option><option>Session 1</option><option>Session 2</option><option>Session 3+</option></select></label>)}
        <div className="report-view-compact" role="group" aria-label="Appointments report views">
          <button type="button" className={appointmentView==="Overview"&&!appointmentComparison?"active":""} aria-pressed={appointmentView==="Overview"&&!appointmentComparison}
            onClick={()=>{setAppointmentView("Overview");setAppointmentComparison(false);}}>Overview</button>
          <button type="button" className={appointmentComparison?"active":""} aria-pressed={appointmentComparison}
            onClick={()=>{setAppointmentView("Overview");setAppointmentComparison(true);}}>Comparison</button>
          <label className={"report-view-more"+(appointmentView!=="Overview"?" active":"")}>
            <span>{appointmentView==="Overview"?"More ▾":appointmentView+" ▾"}</span>
            <select aria-label="More appointment registers" value={appointmentView==="Overview"?"":appointmentView}
              onChange={event=>{setAppointmentView(event.target.value as typeof appointmentView);setAppointmentComparison(false);}}>
              <option value="" disabled>More registers</option>
              {views.filter(view=>view!=="Overview").map(view=><option key={view} value={view}>{view}</option>)}
            </select>
          </label>
        </div>
        {appointmentView === "Overview"&&!appointmentComparison && (
          <>
            <SummaryCards items={[
              { label: "Total Appointments", value: numberLabel(filtered.length) },
              { label: "Pending", value: numberLabel(pending.length) },
              { label: "Confirmed", value: numberLabel(confirmed.length) },
              { label: "Self-Booked", value: numberLabel(selfBooked.length), note: "Included in statuses above" },
              { label: "Attended", value: numberLabel(attended.length) },
              { label: "No Shows", value: numberLabel(noShows.length) },
              { label: "Total Clients", value: numberLabel(distinctClients) },
              { label: "Attendance Rate", value: eligible ? `${Math.round(attended.length / eligible * 100)}%` : "—", note: "Attended / attended plus No Show" }
            ]} />
            <article className="panel report-panel">
              <div className="panel-heading"><div><h3>Appointment status breakdown</h3><p>Counts are appointments, not individual clients.</p></div></div>
              <OutcomeBars values={[
                { label: "Pending", value: pending.length },
                { label: "Confirmed", value: confirmed.length },
                { label: "Attended", value: attended.length, tone: "success" },
                { label: "No Show", value: noShows.length, tone: "warning" },
              ]} />
            </article>
          </>
        )}
        {appointmentView === "Pending" && <SummaryCards items={[
          { label: "Pending Appointments", value: numberLabel(pending.length) },
          { label: "Total Clients", value: numberLabel(new Set(pending.map(item => item.clientId)).size) }
        ]} />}
        {appointmentView === "Confirmed" && <SummaryCards items={[
          { label: "Confirmed Appointments", value: numberLabel(confirmed.length) },
          { label: "Total Clients", value: numberLabel(new Set(confirmed.map(item => item.clientId)).size) }
        ]} />}
        {appointmentView === "Self-Booking Portal" && <SummaryCards items={[
          { label: "Self-Booked Appointments", value: numberLabel(selfBooked.length) },
          { label: "Pending", value: numberLabel(selfBooked.filter(item => item.outcome === "Pending").length) },
          { label: "Confirmed", value: numberLabel(selfBooked.filter(item => item.outcome === "Confirmed").length) },
          { label: "Attended", value: numberLabel(selfBooked.filter(item => item.outcome === "Attended").length) },
          { label: "No Shows", value: numberLabel(selfBooked.filter(isReportNoShow).length) }
        ]} />}
        {appointmentView === "Client Sessions" && (
          <>
            <SummaryCards items={[
              { label: "Appointments / Sessions", value: numberLabel(filtered.length) },
              { label: "Total Clients", value: numberLabel(distinctClients) },
              ...sessionCounts.map(item => ({ label: item.label, value: numberLabel(item.value) }))
            ]} />
            <article className="panel report-panel"><div className="panel-heading"><div><h3>Client session breakdown</h3><p>Appointment counts by recorded session number; repeat sessions for a client are counted individually.</p></div></div><OutcomeBars values={sessionCounts} /></article>
          </>
        )}
        {appointmentView === "Attendance Outcomes" && (
          <>
            <SummaryCards items={[
              { label: "Attended", value: numberLabel(attended.length) },
              { label: "No Shows", value: numberLabel(noShows.length) },
              { label: "Attendance Rate", value: eligible ? `${Math.round(attended.length / eligible * 100)}%` : "—" },
              { label: "No Show Rate", value: eligible ? `${Math.round(noShows.length / eligible * 100)}%` : "—" }
            ]} />
            <article className="panel report-panel"><div className="panel-heading"><div><h3>Attendance outcomes</h3><p>Client and service cancellations count as no shows; rates exclude Pending and Confirmed appointments.</p></div></div><OutcomeBars values={[
              { label: "Attended", value: attended.length, tone: "success" },
              { label: "No Show", value: noShows.length, tone: "warning" },
            ]} /></article>
          </>
        )}
        {!appointmentComparison&&<article className="panel report-panel">
          <div className="panel-heading"><div><h3>{appointmentView === "Overview" ? "All appointment activity" : appointmentView}</h3><p>{currentRows.length} matching appointments · {reportPeriodDescription}</p></div><ReportActions rows={exportRows} filename={filename} /></div>
          <div className="table-wrap"><table className="report-table">
            <thead><tr><th>Date</th><th>Time</th><th>Client</th><th>Staff</th><th>Site</th><th>Session</th><th>Booked Via</th><th>Status</th><th>Reason / comments</th></tr></thead>
            <tbody>{currentRows.length ? currentRows.map(item => (
              <tr key={item.id}><td>{formatDate(item.date)}</td><td>{item.time}</td><td>{reportClientName(item.clientId)}</td><td>{item.staff}</td><td>{item.site}</td><td>Session {item.session}</td><td>{item.bookingSource === "Client Self-Booking" ? "Self-Booking Portal" : item.bookingSource ?? "Staff / Not recorded"}</td><td><StatusBadge status={item.outcome === "Client Cancelled" || item.outcome === "Service Cancelled" ? "No Show" : item.outcome} /></td><td>{item.outcome === "Client Cancelled" ? item.comments ?? item.reason ?? "Client cancelled (notice not specified)" : item.outcome === "Service Cancelled" ? item.comments ?? item.reason ?? "Service cancelled (reason not specified)" : item.comments ?? item.reason ?? "—"}</td></tr>
            )) : <TableEmpty columns={9} />}</tbody>
          </table></div>
        </article>}
      </>
    );
  }

  // Resolve one missed-appointment journey without equating a response with a rebooking.
  function noShowJourney(item:ReportAppointment){
    const original=liveBookings.find(booking=>booking.id===item.id);
    const next=appointments.filter(candidate=>candidate.clientId===item.clientId&&candidate.id!==item.id&&
      (candidate.date>item.date||(candidate.date===item.date&&candidate.time>item.time)))
      .sort((left,right)=>(left.date+left.time).localeCompare(right.date+right.time))[0];
    const matchingWelfare=welfareActivities.filter(activity=>
      activity.clientId===item.clientId&&activity.date>=item.date&&
      (activity.id==="W-"+item.id||(!original&&activity.source==="No Show follow-up"))
    );
    // A subsequent appointment alone is not proof of an actual rebooking
    // following this specific missed appointment.
    const completedRebook=(original?.welfareHistory??[]).some(event=>/^Rebook completed$/i.test(event.action));
    const recordedWelfareRebook=matchingWelfare.some(activity=>activity.outcome==="Rebooked"&&(!original||activity.id!=="W-"+item.id));
    const rebooked=completedRebook||recordedWelfareRebook;
    const sent=matchingWelfare.some(activity=>activity.smsSent)||
      communicationHistory.some(record=>record.category==="Welfare"&&record.direction==="Sent"&&
      (record.appointmentId===item.id||record.welfareCheckId==="welfare-"+item.id));
    const response=matchingWelfare.some(activity=>activity.outcome==="Client responded"||activity.outcome==="Rebooked")||
      communicationHistory.some(record=>record.direction==="Received"&&
        (record.appointmentId===item.id||record.welfareCheckId==="welfare-"+item.id));
    const reason=original?.rebookReason||
      (original?.welfareHistory??[]).find(record=>/^(Rebook completed|Rebook|Book next)/i.test(record.action))?.details||
      (recordedWelfareRebook?"Rebooked via welfare; reason not recorded":next?"Later appointment exists; rebook link not verified":"—");
    const welfareComments=(original?.welfareHistory??[]).filter(event=>/welfare|respond/i.test(event.action))
      .map(event=>event.details).filter(Boolean).join("; ")||"—";
    const welfareRecorded=matchingWelfare.length>0||sent||(original?.welfareHistory??[]).some(event=>/welfare|respond/i.test(event.action));
    return {rebooked,sent,response,welfareRecorded,reason,welfareComments,next};
  }

  function noShowReport() {
    const repeatCount = filteredNoShows.filter((item) => (noShowTotals.get(item.clientId) ?? 0) > 1).length;
    const rebookedCount = filteredNoShows.filter(item=>noShowJourney(item).rebooked).length;
    const noShowReengaged = (item:ReportAppointment) => noShowJourney(item).response||noShowJourney(item).rebooked;
    const byReason = availableNoShowReasons.map((reason) => ({
      label: reason, value: filteredNoShows.filter((item) => (noShowReasonLabel(item)) === reason).length
    }));
    return (
      <>
        <p className="report-period-note">Rebooked clients retain their original No Show record. {reportPeriodDescription}.</p>
        {renderFilters(
          <>
            <label>No Show reason<select value={noShowReason} onChange={(event) => setNoShowReason(event.target.value)}><option>All reasons</option>{availableNoShowReasons.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Repeat count<select value={noShowRepeat} onChange={(event) => setNoShowRepeat(event.target.value)}><option>All clients</option><option>First only</option><option>Repeat only</option></select></label>
          </>
        )}
        <OperationalRegisterPrint title="No Show · Welfare & Re-engagement" period={reportPeriodDescription} site={site} staff={staff}
          description="Missed appointments remain recorded. Welfare checks mean recorded SMS; client re-engagement means a rebooking."
          executive={[
            {label:"Total No-Shows",value:filteredNoShows.length,target:"No Show Register",tone:"warning"},
            {label:"No-Shows After Welfare",value:filteredNoShows.length-rebookedCount,note:"Original no-shows minus rebooked",target:"Welfare & Re-engagement Register",tone:"success"},
            {label:"Welfare Checks",value:filteredNoShows.filter(item=>noShowJourney(item).sent).length,note:"Recorded welfare SMS",target:"Welfare & Re-engagement Register"},
            {label:"Client Re-engagement",value:rebookedCount,note:"Verified rebookings following no-show",target:"Welfare & Re-engagement Register"}
          ]}
          noShowExecutive={{
            original:filteredNoShows.length,
            after:filteredNoShows.length-rebookedCount,
            welfare:filteredNoShows.filter(item=>noShowJourney(item).sent).length,
            rebooked:rebookedCount
          }}
          registers={[
            {title:"No Show Register",description:"Every missed appointment remains recorded, including those later rebooked.",rows:filteredNoShows.map(item=>({
              Client:reportClientName(item.clientId),Booked:formatDate(item.date),Outcome:"No Show",
              "No-show reason":item.reason??"No response / did not attend",
              Rebooked:noShowJourney(item).rebooked?"Yes":"No",
              "Rebook reason":noShowJourney(item).reason,
              Comments:item.comments??"—",Staff:item.staff,Site:item.site
            }))},
            {title:"Welfare & Re-engagement Register",description:"Follows the missed appointment through a recorded welfare message, client response and further booking; no response is assumed.",rows:filteredNoShows.map(item=>({
              Client:reportClientName(item.clientId),
              Booked:formatDate(item.date),"No show":formatDate(item.date),
              "Client re-engagement":noShowJourney(item).rebooked?"Rebooked":"Not recorded",
              "Next appointment":noShowJourney(item).next?formatDate(noShowJourney(item).next!.date):"—",
              "Welfare comments":noShowJourney(item).welfareComments,
              "Rebook reason":noShowJourney(item).reason,Staff:item.staff,Site:item.site
            }))}
          ]}
          rows={filteredNoShows.map(item=>({Client:reportClientName(item.clientId),Date:formatDate(item.date),Rebooked:noShowJourney(item).rebooked?"Yes":"No"}))}
          breakdown={[
            {label:"No shows",value:filteredNoShows.length},
            {label:"Welfare SMS sent",value:filteredNoShows.filter(item=>noShowJourney(item).sent).length},
            {label:"Re-engaged",value:filteredNoShows.filter(item=>noShowJourney(item).response||noShowJourney(item).rebooked).length},
            {label:"Rebooking evidence",value:filteredNoShows.filter(item=>noShowJourney(item).rebooked).length},
            {label:"Not rebooked",value:filteredNoShows.filter(item=>!noShowJourney(item).rebooked).length}
          ]}
          disclaimer="Welfare Checks count recorded SMS sends, not confirmed delivery. Client Re-engagement counts verified rebookings, not replies. The adjusted no-show figure is original no-shows minus rebooked records."
        />
        <SummaryCards items={[
          {label:"Total No-Shows",value:numberLabel(filteredNoShows.length)},
          {label:"No-Shows After Welfare",value:numberLabel(filteredNoShows.length-rebookedCount)},
          {label:"Welfare Checks",value:numberLabel(filteredNoShows.filter(item=>noShowJourney(item).sent).length)},
          {label:"Client Re-engagement",value:numberLabel(rebookedCount)}
        ]} />
        <article className="panel report-panel">
          <div className="panel-heading"><div><h3>No Shows by Reason</h3><p>Recorded reasons for missed appointments.</p></div></div>
          <OutcomeBars values={byReason} />
        </article>
        <article className="panel report-panel">
          <div className="panel-heading"><div><h3>Missed appointments</h3><p>Rebooking and follow-up remain separate from the original missed appointment.</p></div><ReportActions rows={noShowRows} filename="no-show-report.csv" showPrint={false} /></div>
          <div className="table-wrap"><table className="report-table">
            <thead><tr><th>Client</th><th>Missed Date</th><th>Reason</th><th>Comments</th><th>No Show Count</th><th>Welfare SMS</th><th>Re-engaged</th><th>Rebooked</th><th>Rebook Reason</th><th>Staff</th><th>Site</th><th>Status</th></tr></thead>
            <tbody>{filteredNoShows.length ? filteredNoShows.map((item) => (
              <tr key={item.id}><td>{reportClientName(item.clientId)}</td><td>{formatDate(item.date)}</td><td>{noShowReasonLabel(item)}</td><td>{item.comments ?? "—"}</td><td>{noShowTotals.get(item.clientId) ?? 1}</td><td>{noShowJourney(item).sent?"Sent":"Not recorded"}</td><td>{noShowReengaged(item)?<span className="report-positive-status">Re-engaged</span>:"Not recorded"}</td><td>{noShowJourney(item).rebooked?"Yes":"No"}</td><td>{noShowJourney(item).reason}</td><td>{item.staff}</td><td>{item.site}</td><td><StatusBadge status={noShowStatus(item)} /></td></tr>
            )) : <TableEmpty columns={12} />}</tbody>
          </table></div>
        </article>
        <article className="panel report-panel">
          <div className="panel-heading"><div><h3>Welfare & Re-engagement Register</h3><p>From missed appointment to welfare SMS, response and subsequent booking. Missing steps are not presumed.</p></div></div>
          <div className="table-wrap"><table className="report-table">
            <thead><tr><th>Client</th><th>Booked / No Show</th><th>Welfare SMS</th><th>Response</th><th>Rebooked</th><th>Next Appointment</th><th>Welfare Comments</th><th>Rebook Reason</th></tr></thead>
            <tbody>{filteredNoShows.length?filteredNoShows.map(item=>(
              <tr key={"journey-"+item.id}><td>{liveBookings.find(b=>b.clientId===item.clientId)?.clientName??reportClientName(item.clientId)}</td>
                <td>{formatDate(item.date)}</td><td>{noShowJourney(item).sent?"Sent":"Not recorded"}</td>
                <td>{noShowJourney(item).response?"Received":"Not recorded"}</td>
                <td>{noShowJourney(item).rebooked?"Yes":"No"}</td>
                <td>{noShowJourney(item).next?formatDate(noShowJourney(item).next!.date):"—"}</td>
                <td>{noShowJourney(item).welfareComments}</td><td>{noShowJourney(item).reason}</td>
              </tr>
            )):<TableEmpty columns={8}/>}</tbody>
          </table></div>
        </article>
      </>
    );
  }

  function welfareReport() {
    const countFor = (outcome: string) => filteredWelfare.filter((item) => item.outcome === outcome).length;
    const respondedOrRebooked = filteredWelfare.filter((item) => item.outcome === "Client responded" || item.outcome === "Rebooked").length;
    const chart = ["Client responded", "Rebooked", "No response", "Referred", "Closed"].map((item) => ({ label: item, value: countFor(item) }));
    // PDF-only comment projection: preserve complete notes while showing just the latest short message in registers.
    const welfareComments=filteredWelfare.map(item=>{
      const booking=liveBookings.find(b=>"W-"+b.id===item.id);
      const clientName=booking?.clientName??liveBookings.find(b=>b.clientId===item.clientId)?.clientName??reportClientName(item.clientId);
      const recorded=(booking?.welfareHistory??[]).filter(event=>Boolean(event.details?.trim()))
        .map(event=>({date:event.at?.slice(0,10)||item.date,activity:event.action,comment:(event.details??"").trim()}));
      if(booking?.rebookComments?.trim()&&!recorded.some(event=>event.comment===booking.rebookComments?.trim())){
        recorded.push({date:item.date,activity:"Rebooking",comment:booking.rebookComments.trim()});
      }
      const entries=recorded.sort((a,b)=>a.date.localeCompare(b.date));
      const last=entries[entries.length-1]?.comment??"—";
      const lastSentence=last.split(/\r?\n|;\s*/).filter(Boolean).at(-1)?.trim()??last;
      const preview=lastSentence.length>105?lastSentence.slice(0,102).trimEnd()+"…":lastSentence;
      return {clientId:item.clientId,clientName,entries:entries.map(event=>({date:formatDate(event.date),activity:event.activity,comment:event.comment})),preview};
    });
    const welfareCommentPages=[...new Set(welfareComments.map(item=>item.clientId))].map(clientId=>({
      clientId,clientName:welfareComments.find(item=>item.clientId===clientId)?.clientName??reportClientName(clientId),
      entries:welfareComments.filter(item=>item.clientId===clientId).flatMap(item=>item.entries)
    }));
    return (
      <>
        <p className="report-period-note">Re-engagement rate = clients who responded or rebooked / Welfare actions. {reportPeriodDescription}.</p>
        {renderFilters(
          <>
            <label>Welfare outcome<select value={welfareOutcome} onChange={(event) => setWelfareOutcome(event.target.value)}><option>All outcomes</option>{welfareOutcomes.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Source / reason<select value={welfareSource} onChange={(event) => setWelfareSource(event.target.value)}><option>All sources</option>{welfareSources.map((item) => <option key={item}>{item}</option>)}</select></label>
          </>
        )}
        <OperationalRegisterPrint title="Welfare & Re-engagement" period={reportPeriodDescription} site={site} staff={staff} welfareCommentPages={welfareCommentPages}
          description="Recorded welfare outreach, responses and rebooking outcomes. A recorded response does not imply an appointment was booked."
          executive={[
            {label:"Welfare actions",value:filteredWelfare.length},
            {label:"Welfare SMS sent",value:filteredWelfare.filter(item=>item.smsSent).length},
            {label:"Clients rebooked",value:new Set(filteredWelfare.filter(item=>item.outcome==="Rebooked").map(item=>item.clientId)).size},
            {label:"Client responses",value:filteredWelfare.filter(item=>item.outcome==="Client responded").length},
            {label:"Re-engagement records",value:respondedOrRebooked,note:"Responded or rebooked"},
            {label:"Awaiting / other outcomes",value:filteredWelfare.length-respondedOrRebooked}
          ]}
          emphasis={filteredWelfare.filter(item=>item.smsSent).length+" welfare SMS sends recorded; "+respondedOrRebooked+" welfare records show a response or rebooking outcome."}
          registers={[
            {title:"Welfare SMS & Outcome Register",description:"Welfare outreach records; response, rebooking and contact notes are shown separately.",rows:filteredWelfare.map(item=>{
              const booking=liveBookings.find(b=>"W-"+b.id===item.id);
              const preview=welfareComments.find(entry=>entry.clientId===item.clientId)?.preview??"—";
              return {
                Client:liveBookings.find(b=>b.clientId===item.clientId)?.clientName??reportClientName(item.clientId),
                Date:formatDate(item.date),Source:item.source,
                "SMS sent":item.smsSent?"Yes":"Not recorded",
                "Response":item.outcome==="Client responded"?"Received":item.outcome==="Rebooked"?"Rebooked":"Not recorded",
                "Rebooked":item.outcome==="Rebooked"?"Yes":"No",
                Outcome:item.outcome,Comments:preview,"Comment reference":item.clientId,Staff:item.staff,Site:item.site
              };
            })},
            {title:"Client Re-engagement Register",description:"Booked → missed appointment → welfare → response/rebooking, where recorded. Unrecorded steps are not assumed.",rows:filteredWelfare.map(item=>{
              const booking=liveBookings.find(b=>"W-"+b.id===item.id);
              const missed=appointments.filter(a=>a.clientId===item.clientId&&isReportNoShow(a)&&a.date<=item.date).sort((x,y)=>y.date.localeCompare(x.date))[0];
              return {
                Client:booking?.clientName??reportClientName(item.clientId),
                "Original booking":missed?formatDate(missed.date):booking?formatDate(bookingDateKey(booking.date)):"Not linked",
                "No show":missed?"Yes":"Not recorded",
                "Welfare SMS":item.smsSent?"Sent":"Not recorded",
                "Client responded":item.outcome==="Client responded"?"Yes":"Not recorded",
                "Rebooked":item.outcome==="Rebooked"?"Yes":"No",
                "Rebook reason":booking?.rebookReason??"—",
                Comments:welfareComments.find(entry=>entry.clientId===item.clientId)?.preview??"—","Comment reference":item.clientId,
                Staff:item.staff,Site:item.site
              };
            })}
          ]}
          rows={filteredWelfare.map(item=>({Client:reportClientName(item.clientId),Date:formatDate(item.date),Outcome:item.outcome}))}
          breakdown={[
            {label:"Welfare SMS sent",value:filteredWelfare.filter(item=>item.smsSent).length},
            {label:"Client responded",value:countFor("Client responded")},
            {label:"Rebooked",value:countFor("Rebooked")},
            {label:"No response",value:countFor("No response")},
            {label:"Awaiting / other",value:filteredWelfare.length-respondedOrRebooked}
          ]}
          disclaimer="Prototype data: SMS sent means a recorded sending action, not externally confirmed delivery. A response and a rebooking are separate events. Counselling notes and client safety detail are excluded."
        />
        <SummaryCards items={[
          { label: "Welfare Actions", value: numberLabel(filteredWelfare.length) },
          { label: "Welfare SMS Sent", value: numberLabel(filteredWelfare.filter(item=>item.smsSent).length) },
          { label: "Client Responded", value: numberLabel(countFor("Client responded")) },
          { label: "Clients Rebooked", value: numberLabel(new Set(filteredWelfare.filter(item=>item.outcome==="Rebooked").map(item=>item.clientId)).size) },
          { label: "Other / Awaiting", value: numberLabel(filteredWelfare.length-respondedOrRebooked) },
          { label: "Re-engagement Rate", value: filteredWelfare.length ? `${Math.round(respondedOrRebooked / filteredWelfare.length * 100)}%` : "—", note: "Responses or rebookings" }
        ]} />
        <article className="panel report-panel">
          <div className="panel-heading"><div><h3>Welfare Outcomes</h3><p>Engagement activity outcomes in the selected period.</p></div></div>
          <OutcomeBars values={chart} />
        </article>
        <article className="panel report-panel">
          <div className="panel-heading"><div><h3>Welfare activity</h3><p>Engagement follow-up only; no detailed case notes.</p></div><ReportActions rows={welfareRows} filename="welfare-re-engagement.csv" showPrint={false} /></div>
          <div className="table-wrap"><table className="report-table">
            <thead><tr><th>Client</th><th>Welfare Date</th><th>Reason / Source</th><th>SMS Sent</th><th>Response</th><th>Outcome</th><th>Rebooked</th><th>Client Re-engaged</th><th>Comments</th><th>Auto Closed</th><th>Staff</th><th>Site</th><th>Status</th></tr></thead>
            <tbody>{filteredWelfare.length ? filteredWelfare.map((item) => (
              <tr key={item.id}><td>{reportClientName(item.clientId)}</td><td>{formatDate(item.date)}</td><td>{item.source}</td><td>{item.smsSent ? "Yes" : "No"}</td><td>{item.outcome === "Client responded" ? "Received" : "—"}</td><td>{item.outcome}</td><td>{item.outcome === "Rebooked" ? "Yes" : "No"}</td><td>{item.outcome==="Client responded"||item.outcome==="Rebooked"?<span className="report-positive-status">Re-engaged</span>:"Not recorded"}</td><td>Not recorded</td><td>Not recorded</td><td>{item.staff}</td><td>{item.site}</td><td><StatusBadge status={item.outcome} /></td></tr>
            )) : <TableEmpty columns={13} />}</tbody>
          </table></div>
        </article>
        <article className="panel report-panel">
          <div className="panel-heading"><div><h3>Client Welfare Re-engagement Register</h3>
            <p>Appointment → missed attendance → recorded welfare SMS → client response → completed rebooking, where available.</p></div></div>
          <div className="table-wrap"><table className="report-table">
            <thead><tr><th>Client</th><th>Original Appointment</th><th>No Show</th><th>Welfare SMS</th><th>Response</th><th>Rebooked</th><th>Rebook Reason</th><th>Comments</th></tr></thead>
            <tbody>{filteredWelfare.length?filteredWelfare.map(item=>{
              const booking=liveBookings.find(b=>"W-"+b.id===item.id);
              const missed=appointments.filter(a=>a.clientId===item.clientId&&isReportNoShow(a)&&a.date<=item.date).sort((x,y)=>y.date.localeCompare(x.date))[0];
              const comments=booking?.welfareHistory?.filter(h=>/welfare|respond|rebook/i.test(h.action)).map(h=>h.details).filter(Boolean).join("; ")||"—";
              return <tr key={"reengage-"+item.id}>
                <td>{reportClientName(item.clientId)}</td>
                <td>{missed?formatDate(missed.date):booking?formatDate(bookingDateKey(booking.date)):"Not linked"}</td>
                <td>{missed?"Recorded":"Not recorded"}</td>
                <td>{item.smsSent?"Sent":"Not recorded"}</td>
                <td>{item.outcome==="Client responded"?"Received":item.outcome==="Rebooked"?"Re-engaged":"Not recorded"}</td>
                <td>{item.outcome==="Rebooked"?"Yes":"No"}</td>
                <td>{booking?.rebookReason??"—"}</td>
                <td>{comments}</td>
              </tr>;
            }):<TableEmpty columns={8}/>}</tbody>
          </table></div>
        </article>
      </>
    );
  }

  function safetyReport() {
    const incidentFlags = filteredSafety.filter(item => item.flag === "Incident report linked");
    const activeFlags = filteredSafety.filter((item) => item.status === "Active").length;
    const restrictedClients = new Set(filteredSafety.filter((item) => item.status === "Restricted").map((item) => item.clientId)).size;
    const approvals = filteredSafety.filter((item) => item.approvalRequired).length;
    const cleared = filteredSafety.filter((item) => item.status === "Cleared").length;
    const chart = safetyStatuses.map((item) => ({ label: item, value: filteredSafety.filter((record) => record.status === item).length }));
    return (
      <>
        <p className="report-period-note">Safety is reported at client level, not as an appointment outcome. Sensitive free-text notes are not shown. {reportPeriodDescription}.</p>
        {renderFilters(
          <>
            <label>Safety flag type<select value={safetyFlag} onChange={(event) => setSafetyFlag(event.target.value)}><option>All flag types</option>{safetyFlags.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Status<select value={safetyStatus} onChange={(event) => setSafetyStatus(event.target.value)}><option>All statuses</option>{safetyStatuses.map((item) => <option key={item}>{item}</option>)}</select></label>
          </>
        )}
        <OperationalRegisterPrint title="Safety · Flags & Incident Links" period={reportPeriodDescription} site={site} staff={staff}
          simpleSafety
          description="Client-level safety flags, restrictions and recorded incident-report links; does not include incident report contents."
          executive={[
            {label:"Safety Flags",value:filteredSafety.length,target:"Safety Flags Register",tone:"warning"},
            {label:"Incident Reports",value:incidentFlags.length,note:"Recorded incident-report link flags",target:incidentFlags.length?"Incident Reports Register":undefined}
          ]}
          registers={[
            {title:"Safety Flags Register",description:"All recorded safety flags and their operational status. Sensitive case notes are excluded.",rows:filteredSafety.map(item=>({
              Client:liveBookings.find(b=>b.clientId===item.clientId)?.clientName??reportClientName(item.clientId),
              Date:formatDate(item.date),"Safety flag":item.flag,Status:item.status,
              Restriction:item.restriction,"Approval required":item.approvalRequired?"Yes":"No",
              Staff:item.staff,Site:item.site
            }))},
            ...(incidentFlags.length?[{
              title:"Incident Reports Register",
              description:"Only records explicitly flagged as linked to an incident report. A flag is not confirmation of a stored report document.",
              rows:incidentFlags.map(item=>({
                Client:liveBookings.find(b=>b.clientId===item.clientId)?.clientName??reportClientName(item.clientId),
                Date:formatDate(item.date),"Incident report":"Link flag recorded",
                "Safety status":item.status,Restriction:item.restriction,
                "Approval required":item.approvalRequired?"Yes":"No",
                Staff:item.staff,Site:item.site
              }))
            }]:[])
          ]}
          rows={filteredSafety.map(item=>({Client:reportClientName(item.clientId),Date:formatDate(item.date),Flag:item.flag}))}
          breakdown={[]}
          disclaimer="Incident-report links refer to an explicitly recorded safety flag, not a verified incident-report document. No incident contents, sensitive client notes or unverified claims are included."
        />
        <SummaryCards items={[
          {label:"Safety Flags",value:numberLabel(filteredSafety.length)},
          {label:"Incident Reports",value:numberLabel(filteredSafety.filter(item=>item.flag==="Incident report linked").length)}
        ]} />
        <article className="panel report-panel">
          <div className="panel-heading"><div><h3>Safety flags</h3><p>Operational information only. Details are limited to the minimum needed.</p></div><ReportActions rows={safetyRows} filename="safety-report.csv" showPrint={false} /></div>
          <div className="table-wrap"><table className="report-table">
            <thead><tr><th>Client</th><th>Safety Reason</th><th>Date Added</th><th>Status</th><th>Incident Report</th><th>Booking Restriction</th><th>Approval Required</th><th>Special Conditions</th><th>Added By</th><th>Site</th></tr></thead>
            <tbody>{filteredSafety.length ? filteredSafety.map((item) => (
              <tr key={item.id}><td>{reportClientName(item.clientId)}</td><td>{item.flag}</td><td>{formatDate(item.date)}</td><td><StatusBadge status={item.status} /></td><td>{item.flag==="Incident report linked"?"Linked (flag recorded)":"Not recorded"}</td><td>{item.restriction}</td><td>{item.approvalRequired ? "Yes" : "No"}</td><td>{item.restriction}</td><td>{item.staff}</td><td>{item.site}</td></tr>
            )) : <TableEmpty columns={10} />}</tbody>
          </table></div>
        </article>
      </>
    );
  }

  function communicationReport() {
    const isFeedback = communicationTab === "Feedback";
    const feedbackScope=feedbackPopulation.filter(item=>
      searchClient(item.clientId,liveBookings.find(booking=>booking.clientId===item.clientId)?.clientName??reportClientName(item.clientId))&&
      (!feedbackClientId||item.clientId===feedbackClientId)
    );
    const sentRequests = feedbackScope.filter(item => item.sent);
    const completedRequests = feedbackScope.filter(item => Boolean(item.rating));
    const sentRequestsWithResponses=sentRequests.filter(item=>Boolean(item.rating));
    const unansweredRequests = sentRequests.filter(item => !item.rating);
    const distinctInvited = new Set(sentRequests.map(item => item.clientId)).size;
    const responseCount = completedRequests.length;
    const ratings = [5, 4, 3, 2, 1].map(rating => ({
      label: `${rating} Star${rating === 1 ? "" : "s"}`, value: completedRequests.filter(item => item.rating === rating).length
    }));
    const average = responseCount
      ? (completedRequests.reduce((total, item) => total + (item.rating ?? 0), 0) / responseCount).toFixed(1)
      : "—";
    const completionRate = sentRequests.length ? `${Math.round(sentRequestsWithResponses.length / sentRequests.length * 100)}%` : "—";
    const clientOptions=[...new Map([
      ...feedbackPopulation.map(item=>[item.clientId,liveBookings.find(b=>b.clientId===item.clientId)?.clientName??reportClientName(item.clientId)] as const),
      ...communicationHistory.filter(item=>item.clientId).map(item=>[item.clientId??"",item.recipientName||reportClientName(item.clientId??"")] as const),
      ...liveBookings.map(item=>[item.clientId,item.clientName] as const)
    ].filter(item=>item[0]&&item[1]&&item[1]!=="Unknown client")).entries()]
      .sort((a,b)=>a[1].localeCompare(b[1]));
    const feedbackSms=communicationHistory.filter(item=>
      item.category==="Feedback"&&item.channel==="SMS"&&matchesDate(item.timestamp.slice(0,10),bounds)&&
      searchClient(item.clientId??"",item.recipientName,item.recipientNumber)&&
      (!feedbackClientId||item.clientId===feedbackClientId)&&
      (staff==="All Staff"||item.staff===staff)&&
      (site==="All Sites"||!item.clientId||bookingSite(item.clientId,appointments)===site)
    );
    const feedbackSmsSent=feedbackSms.filter(item=>item.direction==="Sent").length;
    const feedbackSmsReceived=feedbackSms.filter(item=>item.direction==="Received").length;
    const selectedDocuments=feedbackClientId?feedbackDocuments.filter(item=>item.clientId===feedbackClientId):[];
    const feedbackClientIds=[...new Set([...filteredFeedback.map(item=>item.clientId),...(feedbackClientId?[feedbackClientId]:[])])];
    const feedbackIndividualPages=feedbackClientIds.map(id=>{
      const records=filteredFeedback.filter(item=>item.clientId===id);
      const received=records.filter(item=>Boolean(item.rating));
      const clientAverage=received.length?received.reduce((sum,item)=>sum+(item.rating??0),0)/received.length:undefined;
      return {
        title:liveBookings.find(b=>b.clientId===id)?.clientName??reportClientName(id),
        subtitle:records.length+" feedback activity record(s) · "+reportPeriodDescription,
        rating:clientAverage,
        comments:records.filter(item=>item.comment).map(item=>({date:formatDate(item.date),text:item.comment??""})),
        attachments:feedbackDocuments.filter(item=>item.clientId===id).map(item=>({name:item.name,addedAt:formatDate(item.addedAt.slice(0,10))}))
      };
    });
    const feedbackRegisterRows=filteredFeedback.map(item=>({
      Client:reportClientName(item.clientId),
      Date:formatDate(item.date),"Feedback SMS":item.sent?"Recorded":"Not recorded",
      "Response received":item.rating?"Yes":"No",
      "Star rating":item.rating?item.rating+" / 5":"—",
      "Client comments":item.comment??"—","Evidence PDFs":feedbackDocuments.filter(doc=>doc.clientId===item.clientId).length,Staff:item.staff,Site:item.site
    }));
    const feedbackExecutive=[
      {label:"Feedback Sent",value:sentRequests.length,note:"Recorded feedback requests"},
      {label:"Feedback Received",value:responseCount,note:"Received feedback ratings"}
    ];

    return (
      <>
        <div className="tabs report-tabs" role="tablist" aria-label="Communication and feedback reports">
          {(["Communication", "Feedback"] as const).map((tab) => (
            <button key={tab} type="button" role="tab" aria-selected={communicationTab === tab}
              className={`tab ${communicationTab === tab ? "active" : ""}`} onClick={() => setCommunicationTab(tab)}>{tab}</button>
          ))}
        </div>
        <p className="report-period-note">{isFeedback ? "Review client feedback and satisfaction results." : "Review client communication activity. Incoming email remains Outlook-based and is not included."} {reportPeriodDescription}.</p>
        <div className="report-client-lookup">
          <label>Search client (both reports)
            <input type="search" value={reportClientSearch} onChange={event=>setReportClientSearch(event.target.value)}
              placeholder="Client name, ID or mobile" aria-label="Search communication or feedback by client"/>
          </label>
          <label>Client record
            <select value={feedbackClientId} onChange={event=>setFeedbackClientId(event.target.value)}>
              <option value="">All clients</option>
              {clientOptions.map(([id,name])=><option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          {(feedbackClientId||reportClientSearch)&&<button type="button" onClick={()=>{setReportClientSearch("");setFeedbackClientId("");}}>Clear client</button>}
        </div>
        {isFeedback&&<section className="feedback-evidence-panel">
          <div>
            <h3>Client feedback PDF documents</h3>
            <p>Attach a supporting PDF to the selected client. Prototype only: files remain in this browser, not Azure. Do not upload real client documents until secure organisational document storage is implemented.</p>
          </div>
          <label className="feedback-evidence-upload">Attach PDF to selected client
            <input type="file" accept="application/pdf,.pdf" disabled={!feedbackClientId}
              onChange={async event=>{
                const file=event.target.files?.[0];event.target.value="";
                if(!file||!feedbackClientId)return;
                try{
                  await saveFeedbackAttachment(feedbackClientId,file);
                  setFeedbackDocuments(await listFeedbackAttachments());
                  setFeedbackDocumentMessage("PDF linked to selected client in this browser.");
                }catch(error){setFeedbackDocumentMessage(error instanceof Error?error.message:"Unable to save PDF.");}
              }}/>
          </label>
          {!feedbackClientId&&<p className="feedback-evidence-note">Select a client record above to attach a PDF.</p>}
          {feedbackDocumentMessage&&<p role="status" className="feedback-evidence-note">{feedbackDocumentMessage}</p>}
          <label className="feedback-appendix-choice"><input type="checkbox" checked={includeFeedbackClientPages} onChange={event=>setIncludeFeedbackClientPages(event.target.checked)}/> Include individual client feedback pages in printed PDF (identifiable information)</label>
          {selectedDocuments.length>0&&<div className="feedback-document-list">
            {selectedDocuments.map(item=><div className="feedback-document" key={item.id}>
              <span><strong>{item.name}</strong> · {clientOptions.find(client=>client[0]===item.clientId)?.[1]??item.clientId}</span>
              <button type="button" onClick={()=>{
                const url=URL.createObjectURL(item.file);
                const tab=window.open(url,"_blank","noopener,noreferrer");
                if(!tab){setFeedbackDocumentMessage("Please allow pop-ups to view the document.");URL.revokeObjectURL(url);}
                else window.setTimeout(()=>URL.revokeObjectURL(url),60000);
              }}>View PDF</button>
              <button type="button" onClick={async()=>{
                try{await deleteFeedbackAttachment(item.id);setFeedbackDocuments(await listFeedbackAttachments());setFeedbackDocumentMessage("Attachment removed from this browser.");}
                catch{setFeedbackDocumentMessage("Unable to remove the attachment.");}
              }}>Remove</button>
            </div>)}
          </div>}
        </section>}

        {renderFilters(isFeedback ? (
          <>
            <label>Star rating<select value={starRating} onChange={(event) => setStarRating(event.target.value)}><option>All ratings</option>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={String(rating)}>{rating} Stars</option>)}<option value="No response">No response</option></select></label>
            <label>Response status<select value={responseStatus} onChange={(event) => setResponseStatus(event.target.value)}><option>All responses</option><option>Response received</option><option>No response</option></select></label>
          </>
        ) : (
          <>
            <label>Channel<select value={channel} onChange={(event) => setChannel(event.target.value as (typeof channels)[number])}>{channels.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Communication type<select value={communicationType} onChange={(event) => setCommunicationType(event.target.value as (typeof communicationTypes)[number])}>{communicationTypes.map((item) => <option key={item}>{item}</option>)}</select></label>
          </>
        ))}
        {isFeedback ? (
          <>
            <OperationalRegisterPrint title="Client Feedback · Board Report" period={reportPeriodDescription} site={site} staff={staff}
              description="Feedback messages, received ratings and client comments, with individual feedback pages for every matching client."
              executive={feedbackExecutive}
              feedbackRating={average}
              emphasis={responseCount+" feedback ratings received from "+sentRequests.length+" feedback requests sent."}
              rows={feedbackRegisterRows}
              registers={[
                {title:"Feedback Register",description:"Client, date, star rating and the exact recorded comment.",rows:feedbackRegisterRows}
              ]}
              individualPages={includeFeedbackClientPages?feedbackIndividualPages:[]}
              breakdown={[
                {label:"Feedback SMS sent",value:feedbackSmsSent},
                {label:"Responses received",value:responseCount},
                {label:"Pending responses",value:unansweredRequests.length},
                {label:"5 star ratings",value:completedRequests.filter(item=>item.rating===5).length},
                {label:"4 star ratings",value:completedRequests.filter(item=>item.rating===4).length},
                {label:"1–3 star ratings",value:completedRequests.filter(item=>item.rating!==undefined&&item.rating<=3).length}
              ]}
              disclaimer="Feedback ratings are calculated only from received recorded scores. Supporting attachments are listed against individual clients but their original PDF contents are separate browser-local files and are not merged into this printout."
            />
            <SummaryCards items={[
              { label: "Feedback Requests Sent", value: numberLabel(sentRequests.length) },
              { label: "Completed", value: numberLabel(completedRequests.length) },
              { label: "Not Completed", value: numberLabel(unansweredRequests.length), note: "Sent requests without a rating" },
              { label: "Completion Rate", value: completionRate, note: "Completed / requests sent" },
              { label: "Unique Clients Invited", value: numberLabel(distinctInvited) },
              { label: "Average Star Rating", value: average === "—" ? average : `${average} / 5`, note: "Completed ratings only" }
            ]} />
            {feedbackClientId&&<article className="panel feedback-individual-preview">
              <div className="feedback-individual-heading">
                <div><p className="feedback-individual-kicker">INDIVIDUAL CLIENT FEEDBACK</p>
                  <h3>{reportClientName(feedbackClientId)}</h3>
                  <p>Feedback recorded for the selected reporting period</p>
                </div>
                <strong className="feedback-individual-rating">{(()=>{
                  const scores=feedbackScope.filter(item=>item.clientId===feedbackClientId&&item.rating).map(item=>Number(item.rating??0));
                  const mean=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:0;
                  return mean?mean.toFixed(1)+" / 5":"Not rated";
                })()}</strong>
              </div>
              <div className="feedback-individual-comments">
                {feedbackScope.filter(item=>item.clientId===feedbackClientId&&item.comment).length?
                  feedbackScope.filter(item=>item.clientId===feedbackClientId&&item.comment).map(item=>(
                    <blockquote key={item.id}><span>{item.rating?"★".repeat(item.rating)+" "+item.rating+"/5":"Unrated"} · {formatDate(item.date)}</span>
                      <p>{item.comment}</p></blockquote>
                  )):<p>No recorded written feedback for this client within the selected period.</p>}
              </div>
              <div className="feedback-individual-documents"><h4>Linked supporting PDF documents</h4>
                {feedbackDocuments.filter(item=>item.clientId===feedbackClientId).length?
                  <p>{feedbackDocuments.filter(item=>item.clientId===feedbackClientId).map(item=>item.name).join(" · ")}</p>:
                  <p>No supporting documents linked. Use Attach PDF above.</p>}
              </div>
            </article>}
            <article className="panel report-panel">
              <div className="panel-heading"><div><h3>Rating distribution</h3><p>Valid received ratings only.</p></div><strong className="average-stars">{average === "—" ? "☆☆☆☆☆ —" : `${"★".repeat(Math.round(Number(average)))}${"☆".repeat(5 - Math.round(Number(average)))} ${average} / 5`}</strong></div>
              <OutcomeBars values={ratings} />
            </article>
            <article className="panel report-panel">
              <div className="panel-heading"><div><h3>Client feedback · {responseStatus === "No response" ? "Not completed" : responseStatus === "Response received" ? "Completed" : "All requests"}</h3><p>{filteredFeedback.length} matching records. Use the response status filter to review clients who have not completed feedback; totals above remain based on all requests.</p></div><ReportActions rows={feedbackRows} filename="client-feedback.csv" showPrint={false} /></div>
              <div className="table-wrap"><table className="report-table">
                <thead><tr><th>Date</th><th>Client</th><th>Staff</th><th>Site</th><th>Feedback Sent</th><th>Response Received</th><th>Star Rating</th><th>Comment</th></tr></thead>
                <tbody>{filteredFeedback.length ? filteredFeedback.map((item) => (
                  <tr key={item.id}><td>{formatDate(item.date)}</td><td>{reportClientName(item.clientId)}</td><td>{item.staff}</td><td>{item.site}</td><td>{item.sent ? "Yes" : "No"}</td><td>{item.rating ? "Yes" : "No"}</td><td>{item.rating ? `${"★".repeat(item.rating)} ${item.rating} / 5` : "—"}</td><td className="report-comment">{item.comment ?? "—"}</td></tr>
                )) : <TableEmpty columns={8} />}</tbody>
              </table></div>
            </article>
          </>
        ) : (
          <>
            <OperationalRegisterPrint title="Communication · Activity Register" period={reportPeriodDescription} site={site} staff={staff}
              description="Client communication activity for the selected period, channel, staff, site and client search."
              executive={[
                {label:"SMS sent",value:filteredCommunications.filter(item=>item.channel==="SMS"&&item.direction==="Sent").length},
                {label:"SMS received",value:filteredCommunications.filter(item=>item.channel==="SMS"&&item.direction==="Received").length},
                {label:"Email sent",value:filteredCommunications.filter(item=>item.channel==="Email"&&item.direction==="Sent").length},
                {label:"Unread / action needed",value:filteredCommunications.filter(item=>item.status==="Unread").length},
                {label:"Failed SMS",value:filteredCommunications.filter(item=>item.channel==="SMS"&&item.status==="Failed").length},
                {label:"Clients contacted",value:new Set(filteredCommunications.filter(item=>item.clientId).map(item=>item.clientId)).size}
              ]}
              rows={filteredCommunications.map(item=>({
                "Date / time":new Date(item.timestamp).toLocaleString("en-AU",{dateStyle:"medium",timeStyle:"short"}),
                Client:item.recipientName||item.recipientNumber,
                Channel:item.channel,Direction:item.direction,
                Type:item.templateUsed||item.title,Status:item.status,
                Staff:item.staff,Appointment:item.relatedAppointment||"—"
              }))}
              registers={[
                {title:"Client Communication Register",rows:filteredCommunications.map(item=>({
                  Client:item.recipientName||item.recipientNumber,
                  "Date / time":new Date(item.timestamp).toLocaleString("en-AU",{dateStyle:"medium",timeStyle:"short"}),
                  Channel:item.channel,Direction:item.direction,Type:item.templateUsed||item.title,
                  Status:item.status,Staff:item.staff,Appointment:item.relatedAppointment||"—"
                }))}
              ]}
              breakdown={[
                {label:"SMS sent",value:filteredCommunications.filter(item=>item.channel==="SMS"&&item.direction==="Sent").length},
                {label:"SMS received",value:filteredCommunications.filter(item=>item.channel==="SMS"&&item.direction==="Received").length},
                {label:"Email sent",value:filteredCommunications.filter(item=>item.channel==="Email"&&item.direction==="Sent").length},
                {label:"Unread messages",value:filteredCommunications.filter(item=>item.status==="Unread").length},
                {label:"Failed SMS",value:filteredCommunications.filter(item=>item.channel==="SMS"&&item.status==="Failed").length}
              ]}
              disclaimer="Communication entries are recorded system activity. Prototype SMS sending and receiving are not proof of real-world phone delivery. Sensitive message contents are not reproduced."
            />
            <SummaryCards items={[
              { label: "SMS Sent", value: numberLabel(filteredCommunications.filter((item) => item.channel === "SMS" && item.direction === "Sent").length) },
              { label: "SMS Received", value: numberLabel(filteredCommunications.filter((item) => item.channel === "SMS" && item.direction === "Received").length) },
              { label: "Email Sent", value: numberLabel(filteredCommunications.filter((item) => item.channel === "Email" && item.direction === "Sent").length) },
              { label: "Unread / Action Required", value: numberLabel(filteredCommunications.filter((item) => item.status === "Unread").length) },
              { label: "Failed SMS", value: numberLabel(filteredCommunications.filter((item) => item.channel === "SMS" && item.status === "Failed").length) }
            ]} />
            <article className="panel report-panel">
              <div className="panel-heading"><div><h3>Communication activity</h3><p>SMS and sent email records in the selected period.</p></div><ReportActions rows={communicationRows} filename="communication-activity.csv" showPrint={false} /></div>
              <div className="table-wrap"><table className="report-table">
                <thead><tr><th>Date & Time</th><th>Client / Number</th><th>Channel</th><th>Direction</th><th>Type</th><th>Staff</th><th>Status</th><th>Related Appointment / Session</th></tr></thead>
                <tbody>{filteredCommunications.length ? filteredCommunications.map((item) => (
                  <tr key={item.id}><td>{new Date(item.timestamp).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" })}</td><td>{item.recipientName || item.recipientNumber}</td><td>{item.channel}</td><td>{item.direction}</td><td>{item.templateUsed || item.title}</td><td>{item.staff}</td><td><StatusBadge status={item.status} /></td><td>{item.relatedAppointment || "—"}</td></tr>
                )) : <TableEmpty columns={8} />}</tbody>
              </table></div>
            </article>
          </>
        )}
      </>
    );
  }

  function clientJourneyReport() {
    const matchingClients = !selectedClientId && clientQuery.trim() ? reportingClients.filter((client) =>
      `${client.name} ${client.mobile} ${client.email ?? ""}`.toLowerCase().includes(clientQuery.trim().toLowerCase())
    ).filter((client, index, clients) => clients.findIndex((item) => item.id === client.id) === index).slice(0, 6) : [];
    const selectedClient = reportingClients.find((client) => client.id === selectedClientId);
    const allEvents = makeTimeline(appointments,welfareActivities,safetyActivities,feedbackActivities,liveBookings);
    let journeyBounds: { start: string; end: string } | null = null;
    if (journeyPeriod !== "All Time") {
      const now = new Date();
      if (journeyPeriod === "Custom") {
        const todayString = localDateString(now);
        journeyBounds = { start: journeyStart || journeyEnd || todayString, end: journeyEnd || journeyStart || todayString };
      } else {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (journeyPeriod === "30 Days") start.setDate(start.getDate() - 29);
        else if (journeyPeriod === "3 Months") start.setMonth(start.getMonth() - 3);
        else if (journeyPeriod === "6 Months") start.setMonth(start.getMonth() - 6);
        else start.setFullYear(start.getFullYear() - 1);
        journeyBounds = { start: localDateString(start), end: localDateString(now) };
      }
    }
    const events = selectedClient
      ? allEvents.filter((event) => event.clientId === selectedClient.id &&
        (!journeyBounds || matchesDate(event.date, journeyBounds)) &&
        (journeyCategory === "All" || event.category === journeyCategory))
        .sort((left, right) => journeySort === "Newest First"
          ? `${right.date} ${right.time ?? ""}`.localeCompare(`${left.date} ${left.time ?? ""}`)
          : `${left.date} ${left.time ?? ""}`.localeCompare(`${right.date} ${right.time ?? ""}`))
      : [];
    const clientAppointments = selectedClient ? appointments.filter((item) => item.clientId === selectedClient.id) : [];
    const meaningful = clientAppointments.filter((item) => item.outcome !== "Client Cancelled" && item.outcome !== "Service Cancelled" && item.outcome !== "Pending");
    const welfareCount = selectedClient ? welfareActivities.filter((item) => item.clientId === selectedClient.id).length : 0;
    const activeSafety = selectedClient ? safetyActivities.filter((item) => item.clientId === selectedClient.id && (item.status === "Active" || item.status === "Restricted" || item.status === "Approval Required")).length : 0;
    const firstDate = meaningful.length ? [...meaningful].sort((a, b) => a.date.localeCompare(b.date))[0].date : "—";
    const latestDate = meaningful.length ? [...meaningful].sort((a, b) => b.date.localeCompare(a.date))[0].date : "—";
    const journeyCategories:Exclude<JourneyCategory,"All">[]=["Appointments","Rebook","Communication","No Show","Welfare","Safety","Feedback"];
    const categoryNames:Record<Exclude<JourneyCategory,"All">,string>={
      Appointments:"Appointments & attendance",Rebook:"Rebooking & next sessions",
      Communication:"Communication record", "No Show":"Missed appointments",
      Welfare:"Welfare & re-engagement",Safety:"Safety & restrictions",
      Feedback:"Client feedback"
    };
    const sections:Exclude<JourneyCategory,"All">[]=journeyCategory==="All"?journeyCategories:[journeyCategory];
    // Print selection is independent of the currently visible timeline tab.
    const journeyScopedEvents=selectedClient?allEvents.filter(event=>event.clientId===selectedClient.id&&(!journeyBounds||matchesDate(event.date,journeyBounds))):[];
    const journeySiteValues=[...new Set(journeyScopedEvents.map(event=>event.site).filter(Boolean))];
    const journeyStaffValues=[...new Set(journeyScopedEvents.map(event=>event.staff).filter(Boolean))];
    const journeyScopeSite=journeySiteValues.length===1?journeySiteValues[0]:"All sites";
    const journeyScopeStaff=journeyStaffValues.length===1?journeyStaffValues[0]:"All staff";
    const journeyShowSite=journeySiteValues.length!==1;
    const journeyShowStaff=journeyStaffValues.length!==1;
    const printEvents=selectedClient?allEvents.filter(event=>event.clientId===selectedClient.id && (!journeyBounds||matchesDate(event.date,journeyBounds)) && journeyPrintCategories.includes(event.category)):[];
    const printSections=journeyCategories.filter(category=>journeyPrintCategories.includes(category)).map(category=>({category,rows:printEvents.filter(event=>event.category===category)}));
    const countByCategory=(category:Exclude<JourneyCategory,"All">)=>events.filter(event=>event.category===category).length;
    const byDate=(rows:TimelineEvent[])=>{
      const groups=new Map<string,TimelineEvent[]>();
      rows.forEach(event=>groups.set(event.date,[...(groups.get(event.date)??[]),event]));
      return [...groups.entries()].map(([date,items])=>({date,items}));
    };
    const renderDateGroups=(rows:TimelineEvent[],prefix:string)=>byDate(rows).map(({date,items})=>(
      <section className="journey-date-group" key={prefix+date}>
        <div className="journey-date-label"><time dateTime={date}>{new Date(date+"T12:00:00").toLocaleDateString("en-AU",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</time><span>{items.length} {items.length===1?"event":"events"}</span></div>
        <div className="journey-date-events">
          {items.map(event=><article className={`journey-modern-event ${statusClass(event.category)}`} key={event.id}>
            <div className="journey-modern-icon" aria-hidden="true">{event.category==="Appointments"?"▦":event.category==="Rebook"?"↻":event.category==="Communication"?"✉":event.category==="No Show"?"!":event.category==="Welfare"?"♡":event.category==="Safety"?"◇":"★"}</div>
            <div className="journey-modern-content">
              <div className="journey-modern-title"><strong>{event.title}</strong><span className="journey-category-chip">{event.category}</span></div>
              <p>{event.detail}</p>
              <div className="journey-modern-meta"><span>{event.time??"Time not recorded"}</span><span>{event.staff}{event.site?` · ${event.site}`:""}</span></div>
            </div>
          </article>)}
        </div>
      </section>
    ));
    const rebookCount=countByCategory("Rebook");
    const attendedCount=clientAppointments.filter(item=>item.outcome==="Attended").length;
    const missedCount=clientAppointments.filter(item=>item.outcome==="No Show").length;
    const categorySections=sections.map((category)=>({category,rows:events.filter(event=>event.category===category)}));
    // Printed summary is period-scoped, regardless of the category tab being viewed.
    // A missing response is not treated as a negative feedback rating.
    const withinJourneyPeriod=(date:string)=>!journeyBounds||matchesDate(date,journeyBounds);
    const periodAppointments=clientAppointments.filter(item=>withinJourneyPeriod(item.date));
    const periodWelfare=welfareActivities.filter(item=>item.clientId===selectedClientId&&withinJourneyPeriod(item.date));
    const periodSafety=safetyActivities.filter(item=>item.clientId===selectedClientId&&withinJourneyPeriod(item.date));
    const periodFeedback=[...new Map(feedbackActivities
      .filter(item=>item.clientId===selectedClientId&&withinJourneyPeriod(item.date))
      .map(item=>[item.id,item] as const)).values()];
    const ratings=periodFeedback.filter(item=>typeof item.rating==="number");
    const latestRating=[...ratings].sort((a,b)=>b.date.localeCompare(a.date))[0]?.rating;
    // Reporting status only: an attended appointment after the concern date
    // marks it as followed up. Do not overwrite the operational safety flag.
    const unresolvedSafety=periodSafety.filter(item=>
      item.status!=="Cleared" &&
      !clientAppointments.some(appointment=>appointment.outcome==="Attended" && appointment.date>item.date)
    );
    const currentSafety=unresolvedSafety.length>0;
    const safetySummary=periodSafety.length===0?"No safety concerns noted":currentSafety?"Open safety concern":"Concern closed";
    const summaryValues:{label:string;value:string;category:Exclude<JourneyCategory,"All">;className?:string}[]=[];
    const periodAttended=periodAppointments.filter(item=>item.outcome==="Attended").length;
    const periodMissed=periodAppointments.filter(item=>item.outcome==="No Show").length;
    const periodRebook=allEvents.filter(event=>event.clientId===selectedClientId&&event.category==="Rebook"&&withinJourneyPeriod(event.date)).length;
    summaryValues.push({label:"Attended sessions",value:String(periodAttended),category:"Appointments"});
    summaryValues.push({label:"No shows",value:String(periodMissed),category:"No Show"});
    summaryValues.push({label:"Rebooking events",value:String(periodRebook),category:"Rebook"});
    summaryValues.push({label:"Welfare activity",value:String(periodWelfare.length),category:"Welfare"});
    summaryValues.push({label:"Communication events",value:String(allEvents.filter(event=>event.clientId===selectedClientId&&event.category==="Communication"&&withinJourneyPeriod(event.date)).length),category:"Communication"});
    // Summary is always complete for the selected client and period. PDF category selections affect details only.
    const summaryRows=Array.from({length:Math.ceil(summaryValues.length/2)},(_,index)=>summaryValues.slice(index*2,index*2+2));
    const visualEvents=selectedClient?allEvents.filter(event=>event.clientId===selectedClient.id&&(!journeyBounds||matchesDate(event.date,journeyBounds))):[];
    const visualRatings=periodFeedback.filter(item=>typeof item.rating==="number");
    const positiveRatings=visualRatings.filter(item=>(item.rating??0)>=3).length;
    const visualFeedback={latestRating,responses:visualRatings.length,positive:positiveRatings,sessions:periodAttended};
    const visualPeriod=journeyPeriod==="Custom"?`${journeyStart||"Start unspecified"} to ${journeyEnd||"End unspecified"}`:journeyPeriod;
    const eventRows = events.map((item) => ({
      Date: formatDate(item.date), Time: item.time ?? "—", Event: item.title, Details: item.detail, Staff: item.staff, Site: item.site ?? "—", Category: item.category
    }));
    return (
      <>
        <p className="report-period-note">An individual client engagement history showing appointments, communication, rebooking, welfare activity, safety and feedback over time. Counselling notes, financial information and case plans are excluded.</p>
        <div className="client-search-panel">
          <label htmlFor="report-client-search">Search Client</label>
          <input id="report-client-search" type="search" value={clientQuery} placeholder="Search by name, mobile or email"
            onChange={(event) => { setClientQuery(event.target.value); setSelectedClientId(""); }} />
          {matchingClients.length > 0 && (
            <div className="client-search-results">
              {matchingClients.map((client) => (
                <button type="button" key={client.id} onClick={() => { setSelectedClientId(client.id); setClientQuery(client.name); }}>
                  <strong>{client.name}</strong><span>{client.mobile}{client.email ? ` · ${client.email}` : ""}</span>
                </button>
              ))}
            </div>
          )}
          {!selectedClient && clientQuery.trim() && matchingClients.length === 0 && <p className="report-empty-inline">No matching dummy client found.</p>}
        </div>
        {selectedClient ? (
          <>
            <article className="panel journey-client-summary">
              <div className="panel-heading"><div><p className="eyebrow">CLIENT SUMMARY</p><h3>{selectedClient.name}</h3></div><div className="journey-export"><button type="button" onClick={() => exportCsv("client-journey.csv", eventRows)} disabled={eventRows.length === 0}>Export Client Journey</button>
                <label className="journey-print-choice">Print report
                  <select value={journeyPrintType} onChange={event=>setJourneyPrintType(event.target.value as "register"|"visual")}>
                    <option value="register">Detailed Register (Tables)</option>
                    <option value="visual">Visual Summary (Charts)</option>
                  </select>
                </label>
                <button type="button" onClick={() => printReportPdf(".reporting-page .report-content > .journey-print-only:not(.journey-print-inactive), .reporting-page .report-content > .journey-visual-print-only:not(.journey-print-inactive)")}>Print Selected Report</button></div></div>
              <details className="pdf-section-toggle">
                <summary>PDF sections to include (select multiple)</summary>
                <fieldset className="journey-print-options">
                <legend>PDF sections to include (select multiple)</legend>
                {journeyCategories.map(category=><label key={category}>
                  <input type="checkbox" checked={journeyPrintCategories.includes(category)}
                    onChange={event=>setJourneyPrintCategories(previous=>event.target.checked?[...previous,category]:previous.filter(item=>item!==category))}/>
                  <span>{categoryNames[category]}</span>
                </label>)}
                <p>The executive summary always shows all recorded categories for the selected client and period. These checkboxes only change supporting PDF details and charts; they do not change summary figures or the on-screen timeline filter.</p>
              </fieldset>
              </details>
              <dl>
                <div><dt>Mobile</dt><dd>{selectedClient.mobile}</dd></div><div><dt>Email</dt><dd>{selectedClient.email ?? "—"}</dd></div>
                <div><dt>Site</dt><dd>{bookingSite(selectedClient.id, appointments)}</dd></div><div><dt>Assigned Financial Counsellor</dt><dd>{[...clientAppointments].sort((a, b) => b.date.localeCompare(a.date))[0]?.staff ?? "—"}</dd></div>
                <div><dt>First Engagement Date</dt><dd>{firstDate === "—" ? "—" : formatDate(firstDate)}</dd></div><div><dt>Latest Engagement Date</dt><dd>{latestDate === "—" ? "—" : formatDate(latestDate)}</dd></div>
                <div><dt>Total Sessions</dt><dd>{clientAppointments.filter((item) => item.outcome === "Attended").length}</dd></div>
                <div><dt>Total No Shows</dt><dd>{clientAppointments.filter((item) => item.outcome === "No Show").length}</dd></div>
                <div><dt>Welfare Activity</dt><dd>{welfareCount ? `${welfareCount} action${welfareCount === 1 ? "" : "s"}` : "None recorded"}</dd></div>
                <div><dt>Safety Status</dt><dd>{activeSafety ? "Active operational flag" : "No active flag"}</dd></div>
              </dl>
            </article>
            <div className="journey-controls">
              <label>Timeline period<select value={journeyPeriod} onChange={(event) => setJourneyPeriod(event.target.value as JourneyPeriod)}>{journeyPeriods.map((item) => <option key={item}>{item}</option>)}</select></label>
              {journeyPeriod === "Custom" && <><label>From<input type="date" value={journeyStart} onChange={(event) => setJourneyStart(event.target.value)} /></label><label>To<input type="date" value={journeyEnd} onChange={(event) => setJourneyEnd(event.target.value)} /></label></>}
              <label>Sort order<select value={journeySort} onChange={(event) => setJourneySort(event.target.value as typeof journeySort)}><option>Newest First</option><option>Oldest First</option></select></label>
            </div>
            <div className="journey-category-tabs" role="group" aria-label="Timeline event filters">
              {(["All", "Appointments", "Rebook", "Communication", "No Show", "Welfare", "Safety", "Feedback"] as const).map((category) => (
                <button type="button" key={category} className={journeyCategory === category ? "active" : ""} aria-pressed={journeyCategory === category} onClick={() => setJourneyCategory(category)}>{category}</button>
              ))}
            </div>
            <div className="journey-report-cover">
              <div className="journey-report-cover-head"><span>CLIENT ENGAGEMENT SYSTEM · CLIENT JOURNEY</span><h3>Client engagement history</h3>
                <p>Chronological overview and activity breakdown · {journeyPeriod} · {journeyCategory==="All"?"All event categories":categoryNames[journeyCategory]}</p></div>
              <div className="journey-report-kpis">
                <div><span>Events in view</span><strong>{events.length}</strong></div>
                <div><span>Attended sessions (all time)</span><strong>{attendedCount}</strong></div>
                <div><span>No shows (all time)</span><strong>{missedCount}</strong></div>
                <div><span>Rebooking events in view</span><strong>{rebookCount}</strong></div>
              </div>
              <p className="journey-report-overview">{events.length
                ?`This report contains ${events.length} recorded engagement events across ${categorySections.filter(section=>section.rows.length).length} activity categories. Dates and times show those recorded by the source system; missing timestamps are identified rather than estimated.`
                :"No recorded activity matches the selected client, date range and category."}</p>
              <p className="journey-report-disclaimer">Engagement activity only · Excludes counselling notes, client financial information and case plans · Prototype data</p>
            </div>
            <div className={`journey-print-only ${journeyPrintType==="visual"?"journey-print-inactive":""}`} aria-label="Printable client journey report">
              <header className="journey-print-report-heading">
                <p>CLIENT ENGAGEMENT SYSTEM / CLIENT JOURNEY REPORT</p>
                <h1>Client Engagement History</h1>
                <div className="journey-print-meta">
                  <span><strong>Client:</strong> {selectedClient.name}</span>
                  <span><strong>Site:</strong> {journeyScopeSite}</span><span><strong>Staff:</strong> {journeyScopeStaff}</span>
                  <span><strong>Reporting Period:</strong> {visualPeriod}</span>
                  <span><strong>PDF sections:</strong> {journeyPrintCategories.length===journeyCategories.length?"All activities":journeyPrintCategories.length?journeyPrintCategories.join(", "):"None selected"}</span>
                  <span><strong>Total recorded events:</strong> {visualEvents.length}</span>
                </div>
              </header>
              <section className="journey-print-summary">
                <h2>Executive summary</h2>
                <p className="journey-print-summary-scope">Complete engagement overview for the selected client and reporting period · PDF selections affect supporting details only</p>
                {journeyPrintCategories.length<journeyCategories.length&&<p className="journey-print-summary-scope">Supporting sections excluded: {journeyCategories.filter(category=>!journeyPrintCategories.includes(category)).join(", ")}. Executive figures remain complete.</p>}
                {summaryRows.length>0&&<table>
                  <tbody>
                    {summaryRows.map((pair,index)=><tr key={index}>
                      {pair.map(entry=>{const targetAvailable=printSections.some(section=>section.category===entry.category&&section.rows.length>0);return <Fragment key={entry.category}><th className={`journey-summary-${statusClass(entry.category)} ${entry.className??""}`}>{targetAvailable?<a className="journey-print-summary-link" href={`#journey-print-${statusClass(entry.category)}`} title={`Jump to ${categoryNames[entry.category]}`}>{entry.label} <span aria-hidden="true">↗</span></a>:entry.label}</th><td className={entry.className??""}>{entry.value}</td></Fragment>;})}
                      {pair.length===1&&<><th className="journey-summary-spacer"></th><td className="journey-summary-spacer"></td></>}
                    </tr>)}
                  </tbody>
                </table>}
                {visualEvents.length===0&&<p>No recorded activity in the selected reporting period.</p>}
                {<div className="journey-print-highlights">
                  <h3 className={`journey-print-status-title ${periodSafety.length===0?"journey-highlight-green":currentSafety?"journey-highlight-red":"journey-highlight-orange"}`}>Client feedback and Safety</h3>
                  {<div className="journey-print-highlight">
                    <div className="journey-highlight-line">
                      {periodFeedback.length>0 && printSections.some(section=>section.category==="Feedback"&&section.rows.length>0)
                        ?<a href="#journey-print-feedback" className="journey-highlight-heading">Client feedback ↗</a>
                        :<span className="journey-highlight-heading">Client feedback</span>}
                      <span className="journey-highlight-value">{latestRating===undefined
                        ?"No feedback noted"
                        :`${latestRating}/5 stars — ${latestRating>=3?"Positive":"Below positive threshold"}`}</span>
                    </div>
                  </div>}
                  {<div className="journey-print-highlight">
                    <div className="journey-highlight-line">
                      {periodSafety.length>0 && printSections.some(section=>section.category==="Safety"&&section.rows.length>0)
                        ?<a href="#journey-print-safety" className="journey-highlight-heading">Safety ↗</a>
                        :<span className="journey-highlight-heading">Safety</span>}
                      <span className="journey-highlight-value">{safetySummary}</span>
                    </div>
                  </div>}
                </div>}
              </section>
              <section className="journey-print-register">
                <h2>Activity register by selected category</h2>
                <p>Entries appear once, under their activity category, ordered {journeySort==="Newest First"?"newest to oldest":"oldest to newest"}. Date and time reflect the available record.</p>
                {printSections.filter(section=>section.rows.length>0).map(({category,rows})=>(
                  <section id={`journey-print-${statusClass(category)}`} className="journey-print-category" key={category}>
                    <h3>{categoryNames[category]} <span>({rows.length})</span></h3>
                    <table>
                      <colgroup><col className="jp-col-date"/><col className="jp-col-time"/><col className="jp-col-event"/><col className="jp-col-details"/>{(journeyShowStaff||journeyShowSite)&&<col className="jp-col-staff"/>}</colgroup>
                      <thead><tr><th scope="col">Date</th><th scope="col">Time</th><th scope="col">Activity</th><th scope="col">Details / outcome</th>{(journeyShowStaff||journeyShowSite)&&<th scope="col">{journeyShowStaff&&journeyShowSite?"Staff / site":journeyShowStaff?"Staff":"Site"}</th>}</tr></thead>
                      <tbody>
                        {rows.map(event=><tr key={event.id}>
                          <td>{formatDate(event.date)}</td><td>{event.time??"—"}</td><td>{event.title}</td><td>{event.detail}</td>{(journeyShowStaff||journeyShowSite)&&<td>{journeyShowStaff?event.staff:""}{journeyShowStaff&&journeyShowSite?" / ":""}{journeyShowSite?(event.site??"—"):""}</td>}
                        </tr>)}
                      </tbody>
                    </table>
                  </section>
                ))}
                {!printEvents.length&&<p>No events match the selected client and PDF section filters.</p>}
              </section>
              <footer className="journey-print-footer">Prototype report — fictional client data. Appointment outcomes reflect latest status. Rebooking is shown only when an action is recorded. Counselling case notes and financial records are excluded.</footer>
            </div>
            <div className={`journey-visual-print-only ${journeyPrintType==="register"?"journey-print-inactive":""}`}>
              <ClientJourneyVisualReport clientName={selectedClient.name} periodLabel={visualPeriod} scopeSite={journeyScopeSite} scopeStaff={journeyScopeStaff} includedCategories={journeyPrintCategories}
                events={visualEvents} appointmentCounts={{attended:periodAttended,missed:periodMissed,rebook:periodRebook}} welfareCases={periodWelfare.length} safety={{active:currentSafety,recorded:periodSafety.length}} feedback={visualFeedback}/>
            </div>
            {journeyCategory==="All"&&<article className="panel journey-report-page journey-chronology">
              <div className="journey-page-heading"><span>01 / CHRONOLOGICAL OVERVIEW</span><h3>All activity · dated journey</h3><p>A single chronological account of appointments, contact, rebooking, welfare, safety and feedback.</p></div>
              {events.length?renderDateGroups(events,"all"): <p className="report-empty-inline">No events found for this period.</p>}
            </article>}
            <div className="journey-section-divider"><span>{journeyCategory==="All"?"DETAILED ACTIVITY SECTIONS":"FILTERED ACTIVITY"}</span><p>{journeyCategory==="All"?"The following sections group the same events by purpose. They are not additional events.":"Only the selected category appears below."}</p></div>
            {categorySections.map(({category,rows},index)=>(
              <article className={`panel journey-report-page journey-section-${statusClass(category)}`} key={category}>
                <div className="journey-page-heading"><span>{String(journeyCategory==="All"?index+2:1).padStart(2,"0")} / {category.toUpperCase()}</span><h3>{categoryNames[category]}</h3>
                  <p>{rows.length} recorded {rows.length===1?"event":"events"} · {rows.length?"Grouped by recorded date":"Nothing recorded in the selected period"}</p></div>
                {rows.length?renderDateGroups(rows,category):<div className="journey-section-empty">No {categoryNames[category].toLowerCase()} events recorded for this client in the chosen period.</div>}
              </article>
            ))}
            <p className="journey-methodology"><strong>Reporting note:</strong> Appointment statuses represent the latest known appointment outcome; rebooking entries are shown only where a rebooking action was explicitly recorded. Chronological and category sections display the same underlying events. The communication record remains the source of truth for message details.</p>
          </>
        ) : (
          <article className="panel journey-search-empty"><strong>Select a client to view their engagement timeline.</strong><span>Only local fictional client records are searchable.</span></article>
        )}
      </>
    );
  }

  const reportRenderers: Record<ReportId, () => React.ReactNode> = {
    appointments: appointmentsReport,
    "self-engagement": () => <SelfBookingReports kind="engagement" />,
    "self-slots": () => <SelfBookingReports kind="slots" />,
    "no-shows": noShowReport,
    welfare: welfareReport,
    safety: safetyReport,
    coi: ()=><CoiReport embed periodStart={bounds.start} periodEnd={bounds.end} periodLabel={reportPeriodDescription}/>,
    communication: communicationReport,
    journey: clientJourneyReport
  };
  const activeArea = reportAreas.find((area) => area.id === activeReport);

  return (
    <section className="reporting-page">
      <div className="page-header sms-page-header ces-heading-theme ces-heading--reporting" ref={reportTitleRef} onClick={event=>{
        const target=event.target as HTMLElement;
        if(target.closest(".sms-title-menu,.sms-title-toggle"))return;
        if(target.closest("button,a,input,select,textarea")){setReportTitleOpen(false);return;}
        setReportTitleOpen(open=>!open);
      }}>
        <div className="sms-title-wrap">
          <h2><button type="button" className="sms-title-toggle" aria-expanded={reportTitleOpen} aria-controls="reporting-title-options" onClick={() => setReportTitleOpen(open => !open)}>
            {activeArea?.title ?? "Reporting"} <span className={reportTitleOpen ? "sms-title-chevron open" : "sms-title-chevron"} aria-hidden="true" />
          </button></h2>
          {reportTitleOpen && <nav id="reporting-title-options" className="sms-title-menu" aria-label="Reporting sections">
            <button type="button" onClick={() => { setActiveReport(null); setReportTitleOpen(false); }}>All Reports</button>
            {reportAreas.map(area => <button type="button" key={area.id} onClick={() => { setActiveReport(area.id); setReportTitleOpen(false); }}>{area.title}</button>)}
            <button type="button" onClick={() => { setReportTitleOpen(false); navigate("/settings?section=Reporting%20Controls&from=reporting"); }}>Reporting Settings</button>
          </nav>}
          <p>{activeArea?.description ?? "Appointments, communications, welfare and client journey reports."}</p>
        </div>
        {returnPath && <button type="button" className="report-back-button" onClick={()=>navigate(returnPath)}>Back to {origin==="pending"?"Pending Bookings":origin==="confirmed"?"Confirmed Bookings":origin==="welfare"?"Welfare":origin==="self-booking"?"Self-Booking Portal":"Bookings"}</button>}
        {activeReport && <button type="button" className="report-back-button" onClick={() => {setActiveReport(null);setReportTitleOpen(false);}}>← All reports</button>}
      </div>
      {!activeReport ? (
        <>
          <div className="report-home-summary">
            <SummaryCards items={[
              { label: "Appointments", value: numberLabel(homeAppointments.length), note: "Selected reporting period" },
              { label: "Attendance Rate", value: homeEligible ? `${Math.round(homeAttended / homeEligible * 100)}%` : "—" },
              { label: "No Show Rate", value: homeEligible ? `${Math.round(homeNoShows / homeEligible * 100)}%` : "—" },
              { label: "Welfare Re-engagement", value: monthWelfare.length ? `${Math.round(monthReengaged / monthWelfare.length * 100)}%` : "—" },
              { label: "Feedback Rating", value: averageRating === "—" ? "—" : `${averageRating} ★` }
            ]} movable />
          </div>
          <div className="report-home-filter">
            <label>Summary period<select value={period} onChange={(event) => setPeriod(event.target.value as Period)}>{periods.map((item) => <option key={item}>{item}</option>)}</select></label>
            {period === "Custom" ? <><label>From<input type="date" value={customStart} onChange={event=>setCustomStart(event.target.value)} /></label><label>To<input type="date" value={customEnd} onChange={event=>setCustomEnd(event.target.value)} /></label></> : <label>Choose date<input type="date" value={anchorDate} onChange={event=>setAnchorDate(event.target.value)} /></label>}
            <span>{reportPeriodDescription}</span>
          </div>
          <div className="report-home-summary">
            <h3>Self-Booking Portal</h3>
            <p className="report-period-note">Use the dedicated self-booking reports for accurate released-slot, booking and attendance totals. These are separate measures and must not be added together.</p>
            <div className="report-actions">
              <button type="button" onClick={()=>setActiveReport("self-engagement")}>Client Engagement Report</button>
              <button type="button" onClick={()=>setActiveReport("self-slots")}>Slot Availability &amp; Usage Report</button>
            </div>
          </div>
          <div className="report-area-grid">
            {reportAreas.map((area) => (
              <button className="report-area-card" type="button" key={area.id} onClick={() => setActiveReport(area.id)}>
                <span className="report-area-icon" aria-hidden="true">{area.icon}</span>
                <span className="report-area-copy"><strong>{area.title}</strong><small>{area.description}</small></span>
                <span className="report-area-arrow" aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <nav className="report-selector" aria-label="Reporting areas">
            {reportAreas.map((area) => (
              <button type="button" key={area.id} className={activeReport === area.id ? "active" : ""} aria-current={activeReport === area.id ? "page" : undefined} onClick={() => setActiveReport(area.id)}>{area.title}</button>
            ))}
          </nav>
          <div className="report-content">{reportRenderers[activeReport]()}</div>
        </>
      )}
      <p className="reporting-disclaimer">Prototype reporting uses fictional local data only. No case notes or financial counselling outcomes are included.</p>
    </section>
  );
}
