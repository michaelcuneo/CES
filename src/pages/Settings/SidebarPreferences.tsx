import { useEffect,useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import { readHiddenSidebarTabs,saveHiddenSidebarTabs,readSidebarOrder,resetSidebarOrder,subscribeSidebarVisibility,sidebarDefaults } from "../../services/dashboard/sidebarOrderStore";
import "./SidebarPreferences.css";
import {readPortalSettings,savePortalSettings,subscribePortal} from "../../services/bookings/selfBookingStore";
const titles:Record<string,string>={"/login-access":"Login Access","/":"Dashboard","/sms-email":"SMS","/bookings":"Bookings","/self-booking":"Self-Booking Portal","/pending":"Pending","/confirmed":"Confirmed Bookings","/welfare":"Welfare","/settings":"Settings","/reporting":"Reporting"};
export default function SidebarPreferences({onBack}:{onBack:()=>void}){
  const [hidden,setHidden]=useState(readHiddenSidebarTabs);
  const [portalInSidebar,setPortalInSidebar]=useState(()=>readPortalSettings().showInSidebar);
  const [order,setOrder]=useState(readSidebarOrder);
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    const refresh=()=>{setHidden(readHiddenSidebarTabs());setOrder(readSidebarOrder());};
    const unsubscribe=subscribeSidebarVisibility(refresh);
    const unsubscribePortal=subscribePortal(()=>setPortalInSidebar(readPortalSettings().showInSidebar));
    window.addEventListener("sidebar-order-changed",refresh);
    return ()=>{unsubscribe();unsubscribePortal();window.removeEventListener("sidebar-order-changed",refresh);};
  },[]);
  function update(path:string,visible:boolean){
    if(path==="/settings")return;
    if (path==="/self-booking") {
      const current=readPortalSettings();
      savePortalSettings({...current,showInSidebar:visible});
      setPortalInSidebar(visible);
    }
    const next=new Set(hidden);
    if(visible)next.delete(path);else next.add(path);
    saveHiddenSidebarTabs([...next]);setHidden([...next]);
    setNotice("Sidebar visibility saved in this browser.");
  }
  return <section className="sidebar-preferences-page">
    <PageHeader title="Sidebar Preferences" description="Choose which tabs appear in your sidebar and keep the order you prefer." action={<button type="button" className="secondary-button" onClick={onBack}>← Settings</button>}/>
    <article className="panel">
      <h3>Sidebar tab visibility</h3>
      <p>Tick a tab to show it. Untick to hide it. You can also right-click a visible sidebar tab to hide it, then use the Hidden tabs menu to restore it.</p>
      <div className="sidebar-preference-list">
        {order.filter(path=>sidebarDefaults.includes(path)).map(path=><label key={path} className="sidebar-preference-row"><span>{titles[path]||path}{path==="/settings"&&<small>Always visible</small>}</span><input type="checkbox" checked={!hidden.includes(path)&&(path!=="/self-booking"||portalInSidebar)} disabled={path==="/settings"} onChange={event=>update(path,event.target.checked)}/></label>)}
      </div>
      <div className="sidebar-preference-actions">
        <button type="button" className="secondary-button" onClick={()=>{saveHiddenSidebarTabs([]);setHidden([]);const current=readPortalSettings();savePortalSettings({...current,showInSidebar:true});setPortalInSidebar(true);setNotice("All sidebar tabs are visible.");}}>Show all tabs</button>
        <button type="button" className="secondary-button" onClick={()=>{resetSidebarOrder();setOrder(readSidebarOrder());setNotice("Sidebar order reset.");}}>Reset sidebar order</button>
      </div>
      <p role="status">{notice}</p>
      <p className="sidebar-preference-help">Drag tabs in the sidebar to rearrange them. Hiding a tab does not remove its content or existing records. Settings always stays visible so you can restore tabs.</p>
    </article>
  </section>;
}
