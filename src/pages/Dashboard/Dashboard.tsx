import { demoEnvironment, resetDemoData, enterPracticeMode, exitPracticeMode, readTestClients, demoClientLimit, demoBookingLimit, demoToday } from "../../services/demo/demoEnvironment";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import StatusBadge from "../../components/ui/StatusBadge";
import { useBookings } from "../../hooks/useBookings";
import { applySafetyAction, requestSafetyAction } from "../../services/bookings/safetyAccessStore";
import { useCommunicationRecords } from "../../hooks/useCommunicationRecords";
import { clients } from "../../data/dummyData";
import { readCdsLinks } from "../../services/bookings/cdsLinkStore";
import { updateBooking } from "../../services/bookings/bookingStore";
import { readAppointmentActionSettings, saveAppointmentActionSettings, availableAppointmentActions, type AppointmentAction } from "../../services/dashboard/appointmentActionPreferences";
import { isActiveNoShow } from "../../services/bookings/welfareAutomationStore";
import { updateDashboardPreferences, useDashboardPreferences } from "../../services/dashboard/dashboardPreferencesStore";
import {
  dashboardImagePresets,
  readDashboardBrandingImage,
  saveDashboardBrandingImage,
  type DashboardBrandingImage
} from "../Settings/dashboardBranding";
import AnimalDashboardArt from "../Settings/AnimalDashboardArt";
import DashboardFinancialLinks from "../../components/DashboardFinancialLinks";

const monthNumbers: Record<string, string> = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };

function dateKey(value: string) {
  const isoDate = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoDate) return isoDate[1];
  const displayDate = value.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (!displayDate) return "";
  return `${displayDate[3]}-${monthNumbers[displayDate[2]] ?? "00"}-${displayDate[1].padStart(2, "0")}`;
}

function localTodayKey() {
  const today = demoToday();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function shiftDateKey(value: string, days: number) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function swapItems<T>(items: T[], firstIndex: number, secondIndex: number) {
  const reordered = [...items];
  [reordered[firstIndex], reordered[secondIndex]] = [reordered[secondIndex], reordered[firstIndex]];
  return reordered;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const testMode = demoEnvironment();
  const clientCount = readTestClients().length;
  const [dashboardImage, setDashboardImage] = useState<DashboardBrandingImage>(readDashboardBrandingImage);
  const imageStageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const imageClickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastImageClick = useRef(0);
  const [showImageControls, setShowImageControls] = useState(false);
  const [overlayRoot, setOverlayRoot] = useState<HTMLElement | null>(null);
  const pointerAction = useRef<{ kind: "move" | "resize"; pointerId: number; startX: number; startY: number; x: number; y: number; width: number; height: number; moved: boolean } | null>(null);
  const bookings = useBookings();
  const communicationRecords = useCommunicationRecords();
  const preferences = useDashboardPreferences();
  const [appointmentFilter, setAppointmentFilter] = useState<"All" | "Pending" | "Confirmed" | "No Show" | "Welfare">(() => {
    const previous = window.sessionStorage.getItem("ces-dashboard-appointment-filter");
    return previous === "Pending" || previous === "Confirmed" || previous === "No Show" || previous === "Welfare" ? previous : "All";
  });
  useEffect(() => { window.sessionStorage.setItem("ces-dashboard-appointment-filter", appointmentFilter); }, [appointmentFilter]);
  const [appointmentLayout, setAppointmentLayout] = useState<"Table" | "Cards">(() => window.localStorage.getItem("ozzy-dashboard-appointments-layout") === "Cards" ? "Cards" : "Table");
  const [dashboardActionMessage, setDashboardActionMessage] = useState("");
  const [actionSettings,setActionSettings] = useState(readAppointmentActionSettings);
  const [contextAction,setContextAction] = useState<AppointmentAction | null>(null);
  const [contextFilter,setContextFilter] = useState<string | null>(null);
  const [quickMenu,setQuickMenu] = useState<string | null>(null);
  const [hiddenQuick,setHiddenQuick] = useState<string[]>(()=>{try{return JSON.parse(window.localStorage.getItem("ces-dashboard-hidden-quick-v1")||"[]")}catch{return []}});
  const [dragAction,setDragAction] = useState<AppointmentAction|null>(null);
  const [openCardMenu, setOpenCardMenu] = useState<string | null>(null);
  const [dashboardMenuOpen,setDashboardMenuOpen] = useState(false);
  const [dragTarget, setDragTarget] = useState<string | null>(null);
  const today = localTodayKey();
  useEffect(() => {
    const saved = window.sessionStorage.getItem("ces-dashboard-return-scroll");
    if (!saved) return;
    window.sessionStorage.removeItem("ces-dashboard-return-scroll");
    try {
      const position = JSON.parse(saved) as {windowY:number;mainY:number};
      const frame = window.requestAnimationFrame(() => {
        window.scrollTo(0, position.windowY || 0);
        const main = document.querySelector<HTMLElement>(".main-content");
        if (main) main.scrollTop = position.mainY || 0;
      });
      return () => window.cancelAnimationFrame(frame);
    } catch { /* Ignore expired restore state. */ }
  }, []);
  const [periodOffset, setPeriodOffset] = useState(() => {
    const saved = Number(window.sessionStorage.getItem("ces-dashboard-period-offset") ?? "0");
    return Number.isInteger(saved) && Math.abs(saved) < 120 ? saved : 0;
  });
  useEffect(() => { window.sessionStorage.setItem("ces-dashboard-period-offset", String(periodOffset)); }, [periodOffset]);
  const rangeMode = preferences.dateRange === "This Week" || preferences.dateRange === "Week" ? "Week" : preferences.dateRange === "This Month" || preferences.dateRange === "Month" ? "Month" : preferences.dateRange === "All" ? "All" : "Day";
  const selectedPeriodDate = (() => {
    const base = new Date(today + "T12:00:00");
    if (rangeMode === "Month") base.setMonth(base.getMonth() + periodOffset);
    else base.setDate(base.getDate() + periodOffset * (rangeMode === "Week" ? 7 : 1));
    return `${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,"0")}-${String(base.getDate()).padStart(2,"0")}`;
  })();
  const [rangeStart, rangeEnd] = (() => {
    if (rangeMode === "All") return ["0000-01-01", "9999-12-31"];
    if (rangeMode === "Day") return [selectedPeriodDate, selectedPeriodDate];
    const [y,m,d] = selectedPeriodDate.split("-").map(Number);
    if (rangeMode === "Week") {
      const dow = new Date(y,m-1,d).getDay();
      const monday = shiftDateKey(selectedPeriodDate,-((dow+6)%7));
      return [monday,shiftDateKey(monday,6)];
    }
    return [`${y}-${String(m).padStart(2,"0")}-01`,`${y}-${String(m).padStart(2,"0")}-${String(new Date(y,m,0).getDate()).padStart(2,"0")}`];
  })();
  const periodLabel = rangeMode === "All" ? "All booking dates" : new Date((rangeMode === "Day" ? selectedPeriodDate : rangeEnd)+"T12:00:00").toLocaleDateString("en-AU",{day:"numeric",month:"short",year:"numeric"});
  const [excludedStatuses, setExcludedStatuses] = useState<string[]>(() => {
    try { const saved=JSON.parse(window.localStorage.getItem("ozzy-dashboard-hidden-appointment-statuses") || "[]"); return Array.isArray(saved) ? saved.filter(x=>["Pending","Confirmed","No Show","Welfare","Attended"].includes(x)) : []; } catch { return []; }
  });
  const [statusFilterOpen, setStatusFilterOpen] = useState(false);
  const [noActions, setNoActions] = useState(()=>window.localStorage.getItem("ces-dashboard-no-actions-v1")==="true");
  function toggleStatusVisibility(status: string) {
    setExcludedStatuses(current => {
      const next=current.includes(status)?current.filter(x=>x!==status):[...current,status];
      window.localStorage.setItem("ozzy-dashboard-hidden-appointment-statuses",JSON.stringify(next));
      return next;
    });
  }
  function changeRange(mode: "Day" | "Week" | "Month" | "All") {
    updateDashboardPreferences({dateRange:mode==="Day"?"Today":mode==="Week"?"This Week":mode==="Month"?"This Month":"All"});
    setPeriodOffset(0);
  }
  function periodControls() {
    return <div className="oz-period-toolbar" role="group" aria-label="Dashboard appointment period">
      {(["Day","Week","Month","All"] as const).map(mode=><button type="button" key={mode} aria-pressed={rangeMode===mode} onClick={()=>changeRange(mode)}>{mode==="Day"?"Today":mode==="Week"?"This Week":mode==="All"?"View All":"Month"}</button>)}
      {rangeMode !== "All" && <button type="button" className="oz-period-arrow" aria-label="Previous period" onClick={()=>setPeriodOffset(offset=>offset-1)}>‹</button>}
      <span className="oz-period-label">{periodLabel}</span>
      {rangeMode !== "All" && <button type="button" className="oz-period-arrow" aria-label="Next period" onClick={()=>setPeriodOffset(offset=>offset+1)}>›</button>}
      {rangeMode !== "All" && periodOffset!==0 && <button type="button" onClick={()=>setPeriodOffset(0)}>Current</button>}
      {rangeMode === "All" && <span className="oz-period-label">Site/staff filters still apply</span>}
    </div>;
  }
  const isWithinPeriod = (booking: (typeof bookings)[number]) => dateKey(booking.date) >= rangeStart && dateKey(booking.date) <= rangeEnd;
  const matchingBookings = bookings.filter(booking =>
    isWithinPeriod(booking) &&
    (preferences.site === "All available sites" || booking.site === (preferences.site === "My site" ? "Goulburn" : preferences.site)) &&
    (preferences.staff === "All available staff" || booking.staff === (preferences.staff === "Me" ? "Ron Sharma" : preferences.staff)));
  const appointmentRows = matchingBookings.filter(booking => {
    const noShow = isActiveNoShow(booking);
    const welfare = !!booking.welfareFollowUp;
    const status = noShow ? "No Show" : booking.status;
    const qualifies = (status === "Pending" && !excludedStatuses.includes("Pending"))
      || (status === "Confirmed" && !excludedStatuses.includes("Confirmed"))
      || (status === "Attended" && !excludedStatuses.includes("Attended"))
      || (noShow && !excludedStatuses.includes("No Show"))
      || (welfare && !excludedStatuses.includes("Welfare"));
    if (!qualifies) return false;
    if (appointmentFilter === "Welfare") return welfare && !excludedStatuses.includes("Welfare");
    if (appointmentFilter === "No Show") return noShow && !excludedStatuses.includes("No Show");
    if (appointmentFilter === "All") return true;
    return status === appointmentFilter && !excludedStatuses.includes(appointmentFilter);
  }).sort((a,b) => dateKey(a.date).localeCompare(dateKey(b.date)) || a.time.localeCompare(b.time));
  function markDashboardAttended(bookingId: string, clientName: string) {
    if (!window.confirm(`Mark ${clientName}'s appointment as attended?`)) return;
    try {
      const booking = bookings.find(entry => entry.id === bookingId);
      if (!booking || booking.status !== "Confirmed") return;
      updateBooking(bookingId, {status: "Attended", welfareHistory: [...(booking.welfareHistory ?? []), {at: new Date().toISOString(), action: "Attended", details: "Recorded from Dashboard"}]});
      setDashboardActionMessage(`${clientName} marked attended. You can book the next session if needed.`);
    } catch (error) {
      setDashboardActionMessage(error instanceof Error ? error.message : "Unable to record attendance.");
    }
  }
  function rememberDashboardPosition() {
    const mainScroll = document.querySelector<HTMLElement>(".main-content");
    window.sessionStorage.setItem("ces-dashboard-return-scroll", JSON.stringify({windowY:window.scrollY,mainY:mainScroll?.scrollTop ?? 0}));
  }
  function openDashboardSummary(cardId: string) {
    rememberDashboardPosition();
    const params = new URLSearchParams({from:"dashboard",start:rangeStart,end:rangeEnd});
    const path = cardId==="pending" ? "/pending" : cardId==="confirmed" ? "/confirmed" : "/welfare";
    if (cardId==="no-shows") params.set("tab","No Show");
    if (cardId==="welfare") params.set("tab","Welfare Checks");
    navigate(path+"?"+params.toString());
  }
  function openDashboardBooking(booking: (typeof bookings)[number]) {
    rememberDashboardPosition();
    const id = encodeURIComponent(booking.id);
    if (booking.status === "Confirmed" || booking.status === "Attended") {
      navigate("/confirmed?bookingId=" + id + "&from=dashboard");
    } else if (booking.status === "Pending") {
      navigate("/pending?bookingId=" + id + "&from=dashboard");
    } else {
      const params = new URLSearchParams({from:"dashboard",bookingId:booking.id,start:dateKey(booking.date),end:dateKey(booking.date),tab:booking.welfareFollowUp?"Welfare Checks":"No Show"});
      navigate("/welfare?"+params.toString());
    }
  }
  function dashboardRebook(booking: (typeof bookings)[number], nextSession: boolean) {
    const client = clients.find(item => item.id === booking.clientId);
    navigate("/bookings", { state: {
      rebookClient: { id:booking.clientId, name:booking.clientName, mobile:booking.clientMobile ?? client?.mobile ?? "", email:booking.clientEmail ?? client?.email, dob:booking.clientDob ?? client?.dob, address:booking.clientAddress ?? client?.address },
      ...(nextSession ? {nextFcSession:true, nextSessionNumber:Math.max(1,...bookings.filter(item => item.clientId === booking.clientId).map(item => item.sessionNumber ?? 1)) + 1} : {rebookFromBookingId:booking.id})
    }});
  }
  function runDashboardAction(action:AppointmentAction, booking:(typeof bookings)[number]) {
    try {
      if(action==="Rebook") { dashboardRebook(booking,false); return; }
      if(action==="Feedback") { openDashboardBooking(booking); return; }
      if(action==="No Show") {
        if(!window.confirm("Mark "+booking.clientName+" as No Show?")) return;
        updateBooking(booking.id,{status:"No Show",welfareHistory:[...(booking.welfareHistory??[]),{at:new Date().toISOString(),action:"No Show",details:"Recorded from Dashboard"}]});
      } else if(action==="Cancel") {
        if(!window.confirm("Cancel "+booking.clientName+"'s booking?")) return;
        updateBooking(booking.id,{status:"Cancelled",cancellationSource:"staff"});
      } else if(action==="Confirm") updateBooking(booking.id,{status:"Confirmed"});
      else if(action==="Attended") {markDashboardAttended(booking.id,booking.clientName);return;}
      else if(action==="Welfare") updateBooking(booking.id,{welfareFollowUp:true,welfareHistory:[...(booking.welfareHistory??[]),{at:new Date().toISOString(),action:"Welfare started"}]});
      else if(action==="Safety") {
        const choice=requestSafetyAction(booking.clientName);
        if(!choice)return;
        applySafetyAction(booking,choice);
        setDashboardActionMessage(choice==="restrict"?"Safety flagged; further online booking restricted.":choice==="flag"?"Safety flagged for staff only.":"Safety cleared; safety-based online restriction lifted.");
        return;
      }
      setDashboardActionMessage(action+" recorded for "+booking.clientName+".");
    } catch(error){setDashboardActionMessage(error instanceof Error?error.message:"Action could not be saved.");}
  }
  function dashboardBookingActions(booking: (typeof bookings)[number]) {
    const eligible=availableAppointmentActions(booking.status);
    const shown=noActions ? [] : actionSettings.order.filter(action=>eligible.includes(action)&&!actionSettings.hidden.includes(action));
    return <div className="oz-dashboard-row-actions">
      {shown.map(action=><button key={action} type="button" draggable onDragStart={event=>{event.dataTransfer.setData("text/plain",action);setDragAction(action);}} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();const from=event.dataTransfer.getData("text/plain") as AppointmentAction;const order=[...actionSettings.order];if(!order.includes(from)||from===action)return;order.splice(order.indexOf(from),1);order.splice(order.indexOf(action),0,from);modifyActions({...actionSettings,order});}} onContextMenu={event=>{event.preventDefault();setContextAction(action);}} className={actionSettings.favourites.includes(action)?"oz-action-favourite":""} onClick={()=>runDashboardAction(action,booking)} title={`${action} — right-click to hide, drag to reorder`}>{action}</button>)}
    </div>;
  }
  function modifyActions(update:ReturnType<typeof readAppointmentActionSettings>) {
    setActionSettings(update);saveAppointmentActionSettings(update);
  }
  const rowsPerTable = Number(preferences.rowsPerTable) || 5;
  const pending = matchingBookings.filter(b => b.status === "Pending").length;
  const confirmed = matchingBookings.filter(b => b.status === "Confirmed").length;
  const noShows = matchingBookings.filter(isActiveNoShow).length;
  const openWelfareActivities = matchingBookings.filter(booking => booking.welfareFollowUp).map(booking => ({ id: booking.id, clientId:booking.clientId, outcome:"Waiting for response", date:booking.date }));
  const cardValues: Record<string, { label: string; value: number; className: string }> = {
    pending: { label: "Pending", value: pending, className: "dashboard-stat-pending" },
    confirmed: { label: "Confirmed", value: confirmed, className: "dashboard-stat-confirmed" },
    "no-shows": { label: "No Shows", value: noShows, className: "dashboard-stat-no-shows" },
    welfare: { label: "Welfare", value: openWelfareActivities.length, className: "dashboard-stat-welfare" }
  };
  const visibleCards = preferences.cards.filter((card) => card.visible && cardValues[card.id]);
  const hiddenCards = preferences.cards.filter((card) => !card.visible && cardValues[card.id]);
  const visiblePanels = preferences.tables.filter((panel) => panel.visible && ["appointments","alerts"].includes(panel.id));
  const hiddenPanels = preferences.tables.filter((panel) => !panel.visible && ["appointments","alerts"].includes(panel.id));
  const selectedImage = dashboardImagePresets.find((preset) => preset.id === dashboardImage.selectedImage);
  const imageVisible = dashboardImage.showDashboardImage && (dashboardImage.selectedImage === "custom" || (selectedImage !== undefined && selectedImage.id !== "none"));

  useEffect(() => {
    setOverlayRoot(document.querySelector<HTMLElement>(".main-content"));
  }, []);

  function updateDashboardImage(change: Partial<DashboardBrandingImage>) {
    setDashboardImage((current) => {
      const next = { ...current, ...change };
      saveDashboardBrandingImage(next);
      return next;
    });
  }

  function beginPointerAction(event: ReactPointerEvent<HTMLButtonElement>, kind: "move" | "resize") {
    const stage = imageStageRef.current;
    if (!stage) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerAction.current = {
      kind,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: dashboardImage.x,
      y: dashboardImage.y,
      width: dashboardImage.width,
      height: dashboardImage.height,
      moved: false
    };
  }

  function moveOrResizeImage(event: ReactPointerEvent<HTMLButtonElement>) {
    const action = pointerAction.current;
    const stage = imageStageRef.current;
    if (!action || action.kind !== "resize" || action.pointerId !== event.pointerId || !stage) return;
    const bounds = stage.getBoundingClientRect();
    const deltaX = event.clientX - action.startX;
    const deltaY = event.clientY - action.startY;
    updateDashboardImage({
      width: Math.max(70, Math.min(bounds.width - (bounds.width * action.x / 100), action.width + deltaX)),
      height: Math.max(70, Math.min(bounds.height - (bounds.height * action.y / 100), action.height + deltaY))
    });
  }

  function finishPointerAction(event: ReactPointerEvent<HTMLButtonElement>) {
    if (pointerAction.current?.pointerId !== event.pointerId) return;
    pointerAction.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function runImageAction() {
    const paths: Record<string, string> = {
      Bookings: "/bookings",
      Welfare: "/welfare",
      Reporting: "/reporting"
    };
    const path = paths[dashboardImage.imageAction];
    if (path) navigate(path);
  }

  function dismissImage() {
    if (imageClickTimer.current) clearTimeout(imageClickTimer.current);
    updateDashboardImage({ showDashboardImage: false });
  }

  function moveCard(cardId: string, direction: -1 | 1) {
    const visibleItems = preferences.cards.filter((card) => card.visible && cardValues[card.id]);
    const visibleIndex = visibleItems.findIndex((card) => card.id === cardId);
    const targetItem = visibleItems[visibleIndex + direction];
    if (visibleIndex < 0 || !targetItem) return;
    const sourceIndex = preferences.cards.findIndex((card) => card.id === cardId);
    const targetIndex = preferences.cards.findIndex((card) => card.id === targetItem.id);
    updateDashboardPreferences({ cards: swapItems(preferences.cards, sourceIndex, targetIndex) });
    setOpenCardMenu(null);
  }

  function swapCards(sourceId: string, targetId: string) {
    const sourceIndex = preferences.cards.findIndex((card) => card.id === sourceId);
    const targetIndex = preferences.cards.findIndex((card) => card.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;
    updateDashboardPreferences({ cards: swapItems(preferences.cards, sourceIndex, targetIndex) });
  }

  function hidePanel(panelId: string) {
    updateDashboardPreferences({ tables: preferences.tables.map(panel => panel.id === panelId ? { ...panel, visible: false } : panel) });
  }

  const unreadSms = communicationRecords
    .filter(record => record.channel==="SMS" && record.direction==="Received" && record.status==="Unread")
    .sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp));
  const pendingWelfare = bookings.filter(booking=>!!booking.welfareFollowUp && booking.status!=="Cancelled");
  const safetyClientIds = new Set(bookings.filter(booking=>!!booking.safetyConcern).map(booking=>booking.clientId));

  function updatePanel(panelId: string) {
    const commonProps = { className: "panel", key: panelId };
    if (panelId === "alerts") {
      const smsEnabled=preferences.showUnreadSms;
      const welfareEnabled=preferences.showWelfareAlerts;
      const safetyEnabled=preferences.showSafetyAlerts;
      const noneEnabled=!smsEnabled&&!welfareEnabled&&!safetyEnabled;
      return <article {...commonProps} className="panel dashboard-alert-panel">
        <div className="panel-heading">
          <div><h3>SMS &amp; Alerts</h3><p>Unread client messages and engagement activity requiring staff attention.</p></div>
          <button type="button" className="secondary-button" onClick={()=>hidePanel("alerts")} title="Hide; restore under Dashboard Preferences">Hide Section</button>
        </div>
        <div className="dashboard-alert-sections">
          {smsEnabled && <section className="dashboard-alert-section">
            <div className="dashboard-alert-section-head"><strong>Unread SMS <span className="dashboard-alert-count">{unreadSms.length}</span></strong><button type="button" onClick={()=>navigate("/sms-email")}>Open SMS</button></div>
            {unreadSms.length ? <ul>{unreadSms.slice(0,rowsPerTable).map(item=><li key={item.id}>
              <button type="button" className="dashboard-alert-entry" onClick={()=>navigate("/sms-email?"+new URLSearchParams({clientId:item.clientId??"",name:item.recipientName,mobile:item.recipientNumber}).toString())}>
                <strong>{item.recipientName}</strong><span>{item.message?.trim() ? item.message.trim().slice(0,90)+(item.message.trim().length>90?"…":"") : "Unread SMS received"}</span>
              </button>
            </li>)}</ul> : <p className="dashboard-alert-empty">No unread SMS.</p>}
          </section>}
          {welfareEnabled && <section className="dashboard-alert-section">
            <div className="dashboard-alert-section-head"><strong>Welfare alerts <span className="dashboard-alert-count">{pendingWelfare.length}</span></strong><button type="button" onClick={()=>navigate("/welfare?tab=Welfare%20Checks")}>Open Welfare</button></div>
            {pendingWelfare.length ? <ul>{pendingWelfare.slice(0,rowsPerTable).map(booking=><li key={booking.id}><button type="button" className="dashboard-alert-entry" onClick={()=>navigate("/welfare?tab=Welfare%20Checks&bookingId="+encodeURIComponent(booking.id))}><strong>{booking.clientName}</strong><span>Welfare follow-up recorded · {booking.date}</span></button></li>)}</ul> : <p className="dashboard-alert-empty">No welfare follow-ups flagged.</p>}
          </section>}
          {safetyEnabled && <section className="dashboard-alert-section">
            <div className="dashboard-alert-section-head"><strong>Safety alerts <span className="dashboard-alert-count">{safetyClientIds.size}</span></strong><button type="button" onClick={()=>navigate("/welfare?tab=Safety")}>Open Safety</button></div>
            <p className="dashboard-alert-empty">{safetyClientIds.size ? "Safety concerns are recorded. Open the restricted Safety view for details." : "No recorded safety concerns."}</p>
          </section>}
          {noneEnabled && <p className="dashboard-alert-empty">All alert types are hidden. Choose which alerts to show under Dashboard Preferences.</p>}
        </div>
      </article>;
    }
    if (panelId === "appointments") {
      return (
        <article {...commonProps} className="panel oz-appointments-panel">
          <div className="panel-heading dashboard-appointments-heading">
            <div><h3>Appointments</h3><p>Bookings and follow-ups in the selected period.</p></div>
          </div>
          <div className="oz-appointment-controls">
            <div className="oz-appointment-filters" role="group" aria-label="Appointment quick filters">
              {(["All","Pending","Confirmed","No Show","Welfare"] as const).filter(status=>status==="All"||!excludedStatuses.includes(status)).map(status =>
                <button type="button" key={status} onContextMenu={event=>{event.preventDefault();setContextFilter(status);}} aria-pressed={appointmentFilter===status} onClick={()=>setAppointmentFilter(status)} title="Right-click to hide this filter">{status}</button>)}
              {contextFilter && <div className="oz-inline-context-menu" role="menu"><button type="button" onClick={()=>{if(contextFilter!=="All")toggleStatusVisibility(contextFilter);setContextFilter(null);setAppointmentFilter("All");}}>Hide {contextFilter}</button><button type="button" onClick={()=>setContextFilter(null)}>Close</button></div>}
            </div>
            <div className="oz-appointment-filter-menu" style={{position:"relative"}}><button type="button" className="secondary-button" aria-expanded={statusFilterOpen} onClick={()=>setStatusFilterOpen(open=>!open)}>Filter ▾</button>
              {statusFilterOpen && <div className="oz-appointment-filter-list">
                <label title="Hide quick-action buttons on this Dashboard only."><input type="checkbox" checked={noActions} onChange={event=>{setNoActions(event.target.checked);window.localStorage.setItem("ces-dashboard-no-actions-v1",String(event.target.checked));}}/>Hide quick actions</label>
                {["Pending","Confirmed","No Show","Welfare","Attended"].map(status=><label key={status}><input type="checkbox" checked={!excludedStatuses.includes(status)} onChange={()=>toggleStatusVisibility(status)}/>{status}</label>)}
              </div>}
            </div>
            {preferences.showAppointmentActions && <div className="oz-action-customise-inline">
              {contextAction && <div className="oz-inline-context-menu" role="menu"><button type="button" onClick={()=>{modifyActions({...actionSettings,hidden:[...new Set([...actionSettings.hidden,contextAction])]});setContextAction(null);}}>Hide {contextAction}</button><button type="button" onClick={()=>setContextAction(null)}>Close</button></div>}
              {actionSettings.hidden.length>0 && <details className="oz-hidden-actions"><summary>Hidden actions ({actionSettings.hidden.length})</summary>{actionSettings.hidden.map(action=><button type="button" key={action} onClick={()=>modifyActions({...actionSettings,hidden:actionSettings.hidden.filter(x=>x!==action)})}>Show {action}</button>)}</details>}
            </div>}
            <div className="oz-appointment-layout-toggle" role="group" aria-label="Appointment presentation">
              {(["Table","Cards"] as const).map(layout=><button key={layout} type="button" aria-pressed={appointmentLayout===layout} onClick={()=>{setAppointmentLayout(layout);window.localStorage.setItem("ozzy-dashboard-appointments-layout",layout);}}>{layout}</button>)}
            </div>

          </div>
          {preferences.showAppointmentActions && dashboardActionMessage && <p role="status" className="oz-dashboard-action-message">{dashboardActionMessage}</p>}
          {appointmentLayout === "Cards" ? (
            <div className="oz-appointment-card-grid">
              {appointmentRows.slice(0,rowsPerTable).map(booking => <article key={booking.id} className="oz-appointment-client-card" tabIndex={0} onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();openDashboardBooking(booking);}}} onClick={event=>{if(!(event.target as HTMLElement).closest("button,a"))openDashboardBooking(booking);}}>
                <div className="oz-appointment-card-heading"><strong>{booking.clientName}</strong><StatusBadge status={booking.status}/></div>
                <p>{booking.date} · {booking.time} · {booking.staff}</p>
                {preferences.showAppointmentActions && dashboardBookingActions(booking)}
              </article>)}
              {appointmentRows.length===0 && <p>No appointments match this filter.</p>}
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th style={{width:"27%"}}>Client</th><th style={{width:"15%"}}>Date</th><th>Time</th><th>Status</th>{preferences.showAppointmentActions && !noActions && <th>Quick actions</th>}</tr></thead>
                <tbody>
                  {appointmentRows.slice(0,rowsPerTable).map(booking => {
                    const client = clients.find(entry => entry.id===booking.clientId);
                    const telephone = booking.clientMobile?.trim() || client?.mobile?.trim();
                    const email = booking.clientEmail?.trim() || client?.email?.trim();
                    const showContact = preferences.clientContactDisplay !== "Client Name Only";
                    return <tr key={booking.id}>
                      <td><div className={`dashboard-client-details ${preferences.clientContactDisplay==="Telephone Beside Name"?"is-inline":""}`}>
                        <span className="dashboard-client-identity">
                          {preferences.clientLabel !== "None" && <span className="dashboard-client-label">{preferences.clientLabel}</span>}
                          <button type="button" className="dashboard-client-open" title={`Open ${booking.clientName} appointment on ${booking.date} at ${booking.time}`} onClick={()=>openDashboardBooking(booking)}>{booking.clientName}</button>{readCdsLinks()[booking.clientId] && <a href={readCdsLinks()[booking.clientId]} target="_blank" rel="noopener noreferrer" className="dashboard-client-cds">CDS</a>}
                        </span>
                        {showContact && <span className="dashboard-client-contact">
                          {preferences.showClientTelephoneNumbers && telephone && <small>{telephone}</small>}
                          {preferences.showClientEmail && email && <small>{email}</small>}
                        </span>}
                      </div></td>
                      <td>{booking.date}</td><td>{booking.time}</td><td><StatusBadge status={booking.status}/></td>
                      {preferences.showAppointmentActions && !noActions && <td>{dashboardBookingActions(booking)}</td>}
                    </tr>;
                  })}
                  {appointmentRows.length===0 && <tr><td colSpan={preferences.showAppointmentActions && !noActions?5:4}>No appointments match this filter.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
          {appointmentRows.length > rowsPerTable && <p className="oz-appointment-count">Showing {rowsPerTable} of {appointmentRows.length} appointments. Adjust rows in Dashboard Preferences.</p>}
        </article>
      );
    }
    return null;
  }

  useEffect(() => {
    if (!openCardMenu) return;
    function dismissMenu(event: PointerEvent) {
      if (!(event.target as HTMLElement | null)?.closest(".dashboard-card-slot")) setOpenCardMenu(null);
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenCardMenu(null);
    }
    document.addEventListener("pointerdown", dismissMenu);
    window.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissMenu);
      window.removeEventListener("keydown", dismissOnEscape);
    };
  }, [openCardMenu]);

  useEffect(() => {
    if (!imageVisible) return;

    function pointerDown(event: PointerEvent) {
      if ((event.target as HTMLElement | null)?.closest(".dashboard-image-control")) return;
      const imageBounds = imageRef.current?.getBoundingClientRect();
      if (!imageBounds || event.clientX < imageBounds.left || event.clientX > imageBounds.right || event.clientY < imageBounds.top || event.clientY > imageBounds.bottom) return;
      const stageBounds = imageStageRef.current?.getBoundingClientRect();
      if (!stageBounds) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      pointerAction.current = {
        kind: "move",
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        x: dashboardImage.x,
        y: dashboardImage.y,
        width: dashboardImage.width,
        height: dashboardImage.height,
        moved: false
      };
    }

    function pointerMove(event: PointerEvent) {
      const bounds = imageRef.current?.getBoundingClientRect();
      setShowImageControls(!!bounds && event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom);
      const action = pointerAction.current;
      const stage = imageStageRef.current;
      if (!action || action.kind !== "move" || action.pointerId !== event.pointerId || !stage) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const stageBounds = stage.getBoundingClientRect();
      const deltaX = event.clientX - action.startX;
      const deltaY = event.clientY - action.startY;
      if (Math.hypot(deltaX, deltaY) > 3) action.moved = true;
      const maxX = Math.max(0, 100 - dashboardImage.width / Math.max(1, stageBounds.width) * 100);
      const maxY = Math.max(0, 100 - dashboardImage.height / Math.max(1, stageBounds.height) * 100);
      updateDashboardImage({
        x: Math.max(0, Math.min(maxX, action.x + deltaX / Math.max(1, stageBounds.width) * 100)),
        y: Math.max(0, Math.min(maxY, action.y + deltaY / Math.max(1, stageBounds.height) * 100))
      });
    }

    function pointerUp(event: PointerEvent) {
      const action = pointerAction.current;
      if (!action || action.kind !== "move" || action.pointerId !== event.pointerId) return;
      pointerAction.current = null;
      event.stopImmediatePropagation();
      if (action.moved) return;
      const now = Date.now();
      if (now - lastImageClick.current < 350) {
        lastImageClick.current = 0;
        dismissImage();
        return;
      }
      lastImageClick.current = now;
      if (dashboardImage.imageAction !== "No action") {
        imageClickTimer.current = setTimeout(runImageAction, 350);
      }
    }

    window.addEventListener("pointerdown", pointerDown, true);
    window.addEventListener("pointermove", pointerMove, true);
    window.addEventListener("pointerup", pointerUp, true);
    window.addEventListener("pointercancel", pointerUp, true);
    return () => {
      window.removeEventListener("pointerdown", pointerDown, true);
      window.removeEventListener("pointermove", pointerMove, true);
      window.removeEventListener("pointerup", pointerUp, true);
      window.removeEventListener("pointercancel", pointerUp, true);
      if (imageClickTimer.current) clearTimeout(imageClickTimer.current);
    };
  }, [dashboardImage, imageVisible]);

  return (
    <section className="dashboard-page">
      {imageVisible && overlayRoot && createPortal(
        <>
        <div className="dashboard-image-stage" ref={imageStageRef} aria-label="Dashboard image layer">
          <div
            ref={imageRef}
            className={`dashboard-animal-image style-${dashboardImage.imageStyle.toLowerCase().replaceAll(" ", "-")} emphasis-${dashboardImage.imageEmphasis.toLowerCase()}`}
            style={{
              left: `${dashboardImage.x}%`,
              top: `${dashboardImage.y}%`,
              width: `${dashboardImage.width}px`,
              height: `${dashboardImage.height}px`,
              background: "transparent"
            }}
          >
            {dashboardImage.selectedImage === "custom"
              ? <img className="dashboard-image-artwork" src={dashboardImage.customImageFile} alt="" onError={dismissImage} />
              : <AnimalDashboardArt animal={selectedImage?.animal ?? "koala"} />}
          </div>
        </div>
        <div className={`dashboard-image-controls-layer ${showImageControls ? "is-active" : ""}`}>
          <div className="dashboard-image-controls" style={{ left: `${dashboardImage.x}%`, top: `${dashboardImage.y}%`, width: `${dashboardImage.width}px`, height: `${dashboardImage.height}px` }}>
            <button type="button" className="dashboard-image-control dashboard-image-close" aria-label="Hide Dashboard image" title="Hide image" onClick={dismissImage}>×</button>
            <button
              type="button"
              className="dashboard-image-control dashboard-image-resize-handle"
              aria-label="Resize Dashboard image"
              title="Drag to resize image"
              onPointerDown={(event) => beginPointerAction(event, "resize")}
              onPointerMove={moveOrResizeImage}
              onPointerUp={finishPointerAction}
              onPointerCancel={finishPointerAction}
            />
          </div>
        </div>
        </>,
        overlayRoot
      )}

      <div className="dashboard-content-layer">
      <div className="dashboard-pressable-heading" onContextMenu={event=>{event.preventDefault();setDashboardMenuOpen(true);}} onClick={event=>{if(!(event.target as HTMLElement).closest("button,a,input,label,summary,details,.dashboard-heading-menu"))navigate("/settings?section=Dashboard%20Preferences&tab=Dashboard%20Tables&from=dashboard");}}>
      <PageHeader
        title="Dashboard"
        description={<div className="dashboard-heading-details">
          <div className="dashboard-inline-quick-actions dashboard-heading-quick-actions">{([["book","Book Now","/bookings"],["sms","Create SMS","/sms-email"]] as const).filter(([id])=>!hiddenQuick.includes(id)).map(([id,label,path])=><button key={id} type="button" className={`dashboard-action-pill dashboard-action-pill--${id}`} onContextMenu={event=>{event.preventDefault();setQuickMenu(id);}} onClick={()=>navigate(path)} title="Right-click to hide" aria-label={label}><span className="dashboard-action-pill-icon" aria-hidden="true">{id==="book" ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 15h3"/></svg> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 9.2 9.2 0 0 1-4.2-1L3 21l1.8-5.2A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 11.5h8"/></svg>}</span><span>{label}</span></button>)}{quickMenu && <span className="oz-inline-context-menu"><button type="button" onClick={()=>{const next=[...hiddenQuick,quickMenu];setHiddenQuick(next);window.localStorage.setItem("ces-dashboard-hidden-quick-v1",JSON.stringify(next));setQuickMenu(null);}}>Hide {quickMenu==="book"?"Book now":"Create SMS"}</button><button type="button" onClick={()=>setQuickMenu(null)}>Close</button></span>}{hiddenQuick.length>0 && <details className="oz-hidden-actions"><summary>Hidden shortcuts ({hiddenQuick.length})</summary>{hiddenQuick.map(id=><button type="button" key={id} onClick={()=>{const next=hiddenQuick.filter(x=>x!==id);setHiddenQuick(next);window.localStorage.setItem("ces-dashboard-hidden-quick-v1",JSON.stringify(next));}}>Show {id==="book"?"Book now":"Create SMS"}</button>)}</details>}</div>
        </div>}
        action={<div className="dashboard-header-actions">
          {hiddenCards.length > 0 && <button type="button" className="dashboard-restore-button" onClick={() => updateDashboardPreferences({ cards: preferences.cards.map((card) => ({ ...card, visible: true })) })}>Restore hidden cards ({hiddenCards.length})</button>}
          {hiddenPanels.length > 0 && <button type="button" className="dashboard-restore-button" onClick={() => updateDashboardPreferences({ tables: preferences.tables.map(panel => ({ ...panel, visible: true })) })}>Restore hidden sections ({hiddenPanels.length})</button>}
          <button type="button" className="secondary-button" onClick={() => { if(window.confirm("Reset all fictional booking, client, message, welfare and related test records in this environment? Settings and appearance are preserved. This cannot be undone.")) resetDemoData(); }}>Reset Demo Data</button>
          {testMode === "practice"
            ? <button type="button" className="primary-button" onClick={() => { if(window.confirm("Exit Practice Mode and restore your main demonstration data? Practice changes will be discarded.")) exitPracticeMode(); }}>Exit Practice Mode</button>
            : <button type="button" className="secondary-button" onClick={enterPracticeMode}>Practice Mode</button>}

        </div>}
      />
      {dashboardMenuOpen && <div className="dashboard-heading-menu" role="menu" aria-label="Dashboard display options">
        <div className="dashboard-heading-menu-head"><strong>Dashboard display</strong><button type="button" onClick={()=>setDashboardMenuOpen(false)} aria-label="Close Dashboard options">×</button></div>
        <span className="dashboard-menu-group-title">Summary cards</span>
        {preferences.cards.map(card=><label key={card.id}><input type="checkbox" checked={card.visible} onChange={event=>updateDashboardPreferences({cards:preferences.cards.map(item=>item.id===card.id?{...item,visible:event.target.checked}:item)})}/>{card.label}</label>)}
        <span className="dashboard-menu-group-title">Sections</span>
        {preferences.tables.filter(item=>["appointments","alerts"].includes(item.id)).map(panel=><label key={panel.id}><input type="checkbox" checked={panel.visible} onChange={event=>updateDashboardPreferences({tables:preferences.tables.map(item=>item.id===panel.id?{...item,visible:event.target.checked}:item)})}/>{panel.label}</label>)}
        <span className="dashboard-menu-group-title">Shortcuts</span>
        {([["book","Book now"],["sms","Create SMS"]] as const).map(([id,label])=><label key={id}><input type="checkbox" checked={!hiddenQuick.includes(id)} onChange={event=>{const next=event.target.checked?hiddenQuick.filter(x=>x!==id):[...new Set([...hiddenQuick,id])];setHiddenQuick(next);window.localStorage.setItem("ces-dashboard-hidden-quick-v1",JSON.stringify(next));}}/>{label}</label>)}
        <span className="dashboard-menu-group-title">Appointment actions</span>
        <label><input type="checkbox" checked={preferences.showAppointmentActions && !noActions} onChange={event=>{updateDashboardPreferences({showAppointmentActions:event.target.checked});setNoActions(!event.target.checked);window.localStorage.setItem("ces-dashboard-no-actions-v1",String(!event.target.checked));}}/>Show quick actions</label>
        <button type="button" className="dashboard-heading-preferences" onClick={()=>navigate("/settings?section=Dashboard%20Preferences&tab=Dashboard%20Tables&from=dashboard")}>Open Dashboard Preferences</button>
      </div>}
      </div>
      <div className="dashboard-quick-links-row" aria-label="Dashboard quick links">
        <span className="dashboard-quick-links-caption">Quick Links</span>
        <DashboardFinancialLinks />
      </div>
      {testMode !== "samples" && <p className="dashboard-test-status" role="status">{testMode === "practice" ? `Practice Mode · Oct–Dec 2026 · ${bookings.length} of ${demoBookingLimit} bookings. Reset Demo Data to begin again.` : `Workflow test: ${clientCount} of ${demoClientLimit} fictional clients created.`}</p>}
      {periodControls()}
       <div className="stats-grid dashboard-stats">
        {visibleCards.map((card, index) => {
          const stat = cardValues[card.id];
          const isMenuOpen = openCardMenu === card.id;
          return (
            <div
              className={`dashboard-card-slot ${dragTarget === card.id ? "is-drop-target" : ""}`}
              key={card.id}
              draggable
              onDragStart={(event) => {
                if ((event.target as HTMLElement).closest(".dashboard-card-options, .dashboard-card-menu button")) { event.preventDefault(); return; }
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", card.id);
                setDragTarget(card.id);
              }}
              onContextMenu={(event) => { event.preventDefault(); setOpenCardMenu(card.id); }}
              onDragOver={(event) => { event.preventDefault(); setDragTarget(card.id); }}
              onDragLeave={() => setDragTarget((current) => current === card.id ? null : current)}
              onDrop={(event) => { event.preventDefault(); swapCards(event.dataTransfer.getData("text/plain"), card.id); setDragTarget(null); }}
              onDragEnd={() => setDragTarget(null)}
            >
              <StatCard className={stat.className} label={stat.label} value={preferences.showCounts ? stat.value : "—"}>
                <button
                  type="button"
                  className="dashboard-card-navigation"
                  aria-label={`Open ${stat.label} appointments for ${rangeMode === "All" ? "all dates" : rangeStart + " to " + rangeEnd}` }
                  onClick={() => openDashboardSummary(card.id)}
                />
                <div className="dashboard-card-actions">
                  <button
                    type="button"
                    className="dashboard-card-options"
                    aria-label={`Options for ${stat.label}`}
                    aria-haspopup="menu"
                    aria-expanded={isMenuOpen}
                    onClick={() => setOpenCardMenu((current) => current === card.id ? null : card.id)}
                  >⋯</button>
                </div>
                {isMenuOpen && (
                  <div className="dashboard-card-menu" role="menu" aria-label="Card Options" onClick={(event) => event.stopPropagation()}>
                    <strong>Card Options</strong>
                    <button type="button" role="menuitem" disabled={index === 0} onClick={() => moveCard(card.id, -1)}>Move Earlier</button>
                    <button type="button" role="menuitem" disabled={index === visibleCards.length - 1} onClick={() => moveCard(card.id, 1)}>Move Later</button>
                    <button type="button" role="menuitem" onClick={() => { updateDashboardPreferences({ cards: preferences.cards.map((item) => item.id === card.id ? { ...item, visible: false } : item) }); setOpenCardMenu(null); }}>Hide Card</button>
                    <button type="button" role="menuitem" onClick={() => { setOpenCardMenu(null); navigate("/settings?section=Dashboard%20Preferences&tab=Dashboard%20Tables&from=dashboard"); }}>Dashboard Preferences</button>
                  </div>
                )}
              </StatCard>
            </div>
          );
        })}
      </div>

      {visiblePanels.length > 0 && <div className={`content-grid dashboard-panels ${visiblePanels.length === 1 ? "is-single" : ""}`}>
        {visiblePanels.map((panel) => updatePanel(panel.id))}
      </div>}
      </div>
    </section>
  );
}
