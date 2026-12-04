import { demoEnvironment, exitPracticeMode } from "./services/demo/demoEnvironment";
import { useEffect, useState } from "react";
import { NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Dashboard from "./pages/Dashboard/Dashboard";
import LoginAccess, { CreateDemoAccount } from "./pages/LoginAccess/LoginAccess";
import SmsEmail from "./pages/SmsEmail/SmsEmail";
import Bookings from "./pages/Bookings/Bookings";
import CoiRegister from "./pages/Bookings/CoiRegister";
import SelfBookingPortal from "./pages/SelfBookingPortal/SelfBookingPortal";
import PendingBookings from "./pages/PendingBookings/PendingBookings";
import ConfirmedBookings from "./pages/ConfirmedBookings/ConfirmedBookings";
import Welfare from "./pages/Welfare/Welfare";
import Settings from "./pages/Settings/Settings";
import Reporting from "./pages/Reporting/Reporting";
import About from "./pages/About/About";
import ITNotes from "./components/ui/ITNotes";
import type { ITNotesPageKey } from "./data/itNotes";
import { useDashboardPreferences } from "./services/dashboard/dashboardPreferencesStore";
import { applyDashboardAppearance } from "./pages/Settings/DashboardPreferences";
import { readPortalSettings, savePortalSettings, subscribePortal } from "./services/bookings/selfBookingStore";
import { applyWelfareAutomationRules } from "./services/bookings/welfareAutomationStore";
import { readSidebarOrder, saveSidebarOrder, readHiddenSidebarTabs, setSidebarTabVisible, subscribeSidebarVisibility } from "./services/dashboard/sidebarOrderStore";
import "./SidebarOrganiser.css";

export type DemoAuthMethod = "Direct Login" | "Microsoft 365 Demo";
export type DemoSession = {
  name: string;
  authMethod: DemoAuthMethod;
};

const navItems = [
  ["Login Access", "/login-access"],
  ["About Ozzy Mate", "/about"],
  ["Dashboard", "/"],
  ["SMS", "/sms-email"],
  ["Bookings", "/bookings"],
  ["Self-Booking Portal", "/self-booking"],
  ["Pending", "/pending"],
  ["Confirmed Bookings", "/confirmed"],
  ["Welfare", "/welfare"],
  ["Settings", "/settings"],
  ["Reporting", "/reporting"]
] as const;

const notePageMap: Record<string, ITNotesPageKey> = {
  "/": "dashboard",
  "/login-access": "login-access",
  "/create-demo-account": "login-access",
  "/sms-email": "sms-email",
  "/bookings": "bookings",
  "/coi-register": "bookings",
  "/self-booking": "self-booking",
  "/self-booking/book": "self-booking",
  "/pending": "pending-bookings",
  "/confirmed": "confirmed-bookings",
  "/welfare": "welfare",
  "/settings": "settings",
  "/reporting": "reporting"
};

export default function App() {
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [sidebarOrder,setSidebarOrder] = useState(readSidebarOrder);
  const [selfBookingVisible,setSelfBookingVisible] = useState(()=>readPortalSettings().showInSidebar);
  const [dragNav,setDragNav] = useState<string|null>(null);
  const [hiddenTabs,setHiddenTabs] = useState(readHiddenSidebarTabs);
  const [contextTab,setContextTab] = useState<string|null>(null);
  const [hiddenMenuOpen,setHiddenMenuOpen] = useState(false);
  const [demoSession, setDemoSession] = useState<DemoSession | null>(null);
  const [sidebarView, setSidebarView] = useState<"classic" | "saas">(() => {
    try { return window.localStorage.getItem("ces-sidebar-view-v1") === "saas" ? "saas" : "classic"; }
    catch { return "classic"; }
  });
  function changeSidebarView(view: "classic" | "saas") {
    setSidebarView(view);
    try { window.localStorage.setItem("ces-sidebar-view-v1", view); } catch { /* session-only preference */ }
  }
  const location = useLocation();
  const navigate = useNavigate();
  const dashboardPreferences = useDashboardPreferences();
  const pageKey = notePageMap[location.pathname] ?? "dashboard";

  useEffect(() => { applyWelfareAutomationRules(); }, []);

  useEffect(() => {
    applyDashboardAppearance(dashboardPreferences);
  }, [dashboardPreferences]);
  useEffect(()=>{
    const updateOrder=()=>setSidebarOrder(readSidebarOrder());
    window.addEventListener("sidebar-order-changed",updateOrder);
    const unsubscribe=subscribePortal(()=>setSelfBookingVisible(readPortalSettings().showInSidebar));
    const unsubscribeVisibility=subscribeSidebarVisibility(()=>setHiddenTabs(readHiddenSidebarTabs()));
    return ()=>{window.removeEventListener("sidebar-order-changed",updateOrder);unsubscribe();unsubscribeVisibility();};
  },[]);
  function reorderNavigation(source:string,target:string) {
    if(source===target) return;
    const next=[...sidebarOrder];
    const old=next.indexOf(source),newIndex=next.indexOf(target);
    if(old<0||newIndex<0)return;
    next.splice(old,1);next.splice(newIndex,0,source);
    setSidebarOrder(next);saveSidebarOrder(next);
  }

  function hideTab(path:string){setSidebarTabVisible(path,false);setContextTab(null);}
  function showTab(path:string){if(path==="/self-booking"){const current=readPortalSettings();savePortalSettings({...current,showInSidebar:true});}setSidebarTabVisible(path,true);setHiddenMenuOpen(false);}

  function handleSessionStart(name: string, authMethod: DemoAuthMethod) {
    setDemoSession({ name, authMethod });
    navigate("/");
  }

  function handleLogout() {
    setDemoSession(null);
    navigate("/login-access");
  }

  if (location.pathname === "/self-booking/book") return <><SelfBookingPortal publicView />{demoEnvironment() === "practice" && <div style={{position:"fixed",right:16,bottom:16,zIndex:9999,padding:12,background:"#fff3ce",border:"2px solid #dcad4d",borderRadius:12}}><strong>PRACTICE MODE</strong> <button type="button" onClick={() => {if(window.confirm("Exit Practice Mode and restore your main demo data?")) exitPracticeMode();}}>Exit Practice</button></div>}</>;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarView === "saas" ? "sidebar--saas" : ""}`}>
        <div className="brand">
          <div className="brand-mark">CE</div>
          <div className="brand-copy">
            <strong>Client Engagement</strong>
            <span>Financial Counselling Pilot</span>
          </div>
        </div>
        <div className="sidebar-view-picker">
          <label htmlFor="sidebar-view-select">Menu view</label>
          <select id="sidebar-view-select" value={sidebarView} onChange={event => changeSidebarView(event.target.value as "classic" | "saas")} aria-label="Sidebar menu appearance">
            <option value="classic">Classic view</option>
            <option value="saas">Sass View</option>
          </select>
        </div>

        <nav>
          {sidebarOrder.map(to=>navItems.find(item=>item[1]===to)).filter((item):item is typeof navItems[number]=>Boolean(item)&& !hiddenTabs.includes(item![1]) && (item![1]!=="/self-booking"||selfBookingVisible)).map(([label, to]) => (
            <div key={to} data-sidebar-path={to} className="sidebar-draggable-item" onContextMenu={(event)=>{event.preventDefault();setContextTab(contextTab===to?null:to);setHiddenMenuOpen(false);}} draggable onDragStart={(event)=>{event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",to);setDragNav(to);}} onDragOver={event=>{event.preventDefault();event.dataTransfer.dropEffect="move";}} onDrop={event=>{event.preventDefault();reorderNavigation(event.dataTransfer.getData("text/plain")||dragNav||"",to);setDragNav(null);}} onDragEnd={()=>setDragNav(null)}>
              <NavLink
                to={to}
                end={to === "/"}
                className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
              >
                <span className="sidebar-drag-handle" aria-hidden="true" title="Drag to reorder">⋮⋮</span>
                <span className="nav-icon" aria-hidden="true">
                  {label === "Login Access" ? "⌑" : label === "About Ozzy Mate" ? "✳" : label === "Dashboard" ? "⌂" : to === "/pending" ? "▦" : label === "Welfare" ? "♙" : label === "Reporting" ? "▥" : label === "Settings" ? "⚙" : "▣"}
                </span>
                {label}
              </NavLink>
              {contextTab===to && <div className="sidebar-context-menu" role="menu">
                {to==="/settings" ? <span className="sidebar-menu-muted">Settings stays visible</span> : <button type="button" role="menuitem" onClick={()=>hideTab(to)}>Hide {label}</button>}
                <button type="button" role="menuitem" onClick={()=>{setContextTab(null);navigate("/settings?section=Sidebar%20Preferences");}}>Manage sidebar tabs</button>
              </div>}
            </div>
          ))}
        </nav>
        {(hiddenTabs.length>0||!selfBookingVisible)&&(
        <div className="sidebar-hidden-menu-wrap">
          <button type="button" className="sidebar-hidden-trigger" aria-expanded={hiddenMenuOpen} onClick={()=>{setHiddenMenuOpen(!hiddenMenuOpen);setContextTab(null);}}>Hidden tabs ({new Set([...hiddenTabs,...(selfBookingVisible?[]:["/self-booking"])]).size}) ▾</button>
          {hiddenMenuOpen&&<div className="sidebar-hidden-menu">
            {navItems.filter(([,to])=>hiddenTabs.includes(to)||(to==="/self-booking"&&!selfBookingVisible)).map(([label,to])=><div key={to} className="sidebar-hidden-row" title="Right-click to restore this tab" onContextMenu={(event)=>{event.preventDefault();showTab(to);}}><span>{label}</span><button type="button" onClick={()=>showTab(to)}>Show</button></div>)}
            {hiddenTabs.length===0&&selfBookingVisible&&<span className="sidebar-menu-muted">No hidden tabs</span>}
            <button type="button" className="sidebar-manage" onClick={()=>{setHiddenMenuOpen(false);navigate("/settings?section=Sidebar%20Preferences");}}>Manage sidebar visibility</button>
          </div>}
        </div>
        )}

        <div className="sidebar-note">
          <strong>Prototype</strong>
          <span>Dummy data only</span>
          <span>Microsoft 365 ready structure</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">CLIENT ENGAGEMENT SYSTEM</p>
            <h1>FC</h1>
          </div>

          {demoEnvironment() === "practice" && <div role="status" style={{ display:"flex",alignItems:"center",gap:10,padding:"7px 12px",background:"#fff3ce",border:"1px solid #dcad4d",borderRadius:10,fontWeight:700 }}>
            PRACTICE MODE <button type="button" onClick={() => {if(window.confirm("Exit Practice Mode? Practice records will be discarded and main demo data restored.")) exitPracticeMode();}}>Exit Practice</button>
          </div>}
          <div className="user-chip">
            {demoSession ? (
              <>
                <span>{demoSession.name} · Goulburn</span>
                <span className="user-chip-detail">{demoSession.authMethod}</span>
                <button type="button" className="logout-button" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <span>Demo mode</span>
            )}
          </div>
        </header>

        {location.pathname !== "/about" && <ITNotes pageKey={pageKey} />}

        <Routes>
          <Route path="/login-access" element={<LoginAccess onSessionStart={handleSessionStart} />} />
          <Route path="/create-demo-account" element={<CreateDemoAccount />} />
          <Route path="/" element={<Dashboard />} />
          <Route path="/sms-email" element={<SmsEmail />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/coi-register" element={<CoiRegister />} />
          <Route path="/self-booking" element={<SelfBookingPortal />} />
          <Route path="/self-booking/book" element={<SelfBookingPortal publicView />} />
          <Route path="/pending" element={<PendingBookings />} />
          <Route path="/confirmed" element={<ConfirmedBookings />} />
          <Route path="/welfare" element={<Welfare />} />
          <Route path="/settings" element={<Settings twoFactorEnabled={twoFactorEnabled} onTwoFactorChange={setTwoFactorEnabled} />} />
          <Route path="/reporting" element={<Reporting />} />
          <Route path="/about" element={<About />} />
        </Routes>
      </main>
    </div>
  );
}
