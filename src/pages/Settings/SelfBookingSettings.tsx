import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import { useBookings } from "../../hooks/useBookings";
import { readPortalSettings, savePortalSettings, subscribePortal, readSelfBookingAccess, saveSelfBookingAccess, type SelfBookingAccess, type PortalSettings } from "../../services/bookings/selfBookingStore";
import { resetSidebarOrder } from "../../services/dashboard/sidebarOrderStore";
import "./SelfBookingSettings.css";

const weekDays = [
  {id:1,name:"Monday"},{id:2,name:"Tuesday"},{id:3,name:"Wednesday"},{id:4,name:"Thursday"},{id:5,name:"Friday"}
];

export default function SelfBookingSettings({onBack}:{onBack:()=>void}) {
  const [settings,setSettings]=useState<PortalSettings>(readPortalSettings);
  const bookings=useBookings();
  const selfBookedClients=Array.from(new Map(bookings.filter(item=>item.bookingSource==="Client Self-Booking").map(item=>[item.clientId,item])).values());
  const [notice,setNotice]=useState("");
  const [access,setAccess]=useState<SelfBookingAccess>(readSelfBookingAccess);
  const [newBlock,setNewBlock]=useState({name:"",mobile:"",dob:"",reason:""});
  const [accessMessage,setAccessMessage]=useState("");
  function persistAccess(next:SelfBookingAccess){saveSelfBookingAccess(next);setAccess(next);setAccessMessage("Self-booking access settings saved in this browser.");}
  function addBlock(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    const name=newBlock.name.trim(),mobile=newBlock.mobile.trim();
    if(!name||!mobile||mobile.replace(/\D/g,"").length<9){setAccessMessage("Enter the client’s full name and a valid mobile number.");return;}
    const id=`BLOCK-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
    persistAccess({...access,restrictions:[...access.restrictions,{id,name,mobile,dob:newBlock.dob,reason:newBlock.reason.trim(),blockedAt:new Date().toISOString()}]});
    setNewBlock({name:"",mobile:"",dob:"",reason:""});
  }
  useEffect(()=>subscribePortal(()=>setSettings(readPortalSettings())),[]);
  function update(next:PortalSettings) { savePortalSettings(next);setSettings(next);setNotice("Self-Booking preferences saved in this browser."); }
  function toggleDay(day:number,checked:boolean) {
    update({...settings,availableWeekdays:weekDays.filter(item=>item.id===day?checked:settings.availableWeekdays.includes(item.id)).map(item=>item.id)});
  }
  return <section className="self-booking-settings-page">
    <PageHeader title="Self-Booking Settings" description="Choose which days clients may book and control whether the portal appears in staff navigation." action={<button type="button" className="secondary-button" onClick={onBack}>← Settings</button>}/>
    <div className="self-booking-settings-grid">
      <article className="panel">
        <h3>When can clients self-book?</h3>
        <p>Which days would you like self-booking available?</p>
        <div className="self-setting-days">{weekDays.map(day=><label key={day.id}><span>{day.name}</span><input type="checkbox" checked={settings.availableWeekdays.includes(day.id)} onChange={event=>toggleDay(day.id,event.target.checked)}/></label>)}</div>
        <p className="self-setting-note">Appointment starts are between 9 AM and 3 PM, with a fixed 90-minute duration. Select specific free slots on the calendar itself.</p>
        <div className="self-setting-field">
          <label htmlFor="self-notice">Minimum booking notice</label>
          <select id="self-notice" value={settings.minimumNoticeDays} onChange={event=>update({...settings,minimumNoticeDays:Number(event.target.value)})}>{Array.from({length:14},(_,index)=>index+1).map(day=><option key={day} value={day}>{day} {day===1?"day":"days"}</option>)}</select>
          <p>How much advance notice clients must give. For example, three days means an appointment cannot be booked less than three calendar days ahead.</p>
        </div>
        <div className="self-setting-field">
          <label htmlFor="self-daily-limit">Maximum active appointments per day</label>
          <select id="self-daily-limit" value={settings.maxDailySelfBookings} onChange={event=>update({...settings,maxDailySelfBookings:Number(event.target.value) as 2|3|4})}>
            <option value="2">2 per day (recommended)</option>
            <option value="3">3 per day</option>
            <option value="4">4 per day</option>
          </select>
          <p>Staff-created and client self-booked appointments both count. Pending, confirmed and attended appointments use the daily capacity; cancelled or no-show appointments do not. Once full, no further bookings can be made for that day.</p>
          {settings.maxDailySelfBookings>2 && <p className="self-setting-note" role="status">Higher daily limits may increase workload. Two appointments per day is the recommended default; review local staffing and service capacity.</p>}
        </div>
        <div className="self-setting-field">
          <label htmlFor="self-window">Booking window</label>
          <div className="self-window-control">
            <input id="self-window" type="number" min="1" max="14" step="1" value={settings.bookingWindowDays} onChange={event=>{const days=Number(event.target.value);if(Number.isInteger(days)&&days>=1&&days<=14)update({...settings,bookingWindowDays:days});}} aria-describedby="self-window-help"/>
            <span>days ahead</span>
            <button type="button" className="secondary-button" aria-pressed={settings.bookingWindowDays===7} onClick={()=>update({...settings,bookingWindowDays:7})}>1 week</button>
            <button type="button" className="secondary-button" aria-pressed={settings.bookingWindowDays===14} onClick={()=>update({...settings,bookingWindowDays:14})}>2 weeks</button>
          </div>
          <p id="self-window-help">Enter 1–14 calendar days ahead (e.g. 3 or 4), or use the quick choices. Only deliberately released slots within this window and the minimum notice are offered to clients.</p>
          {settings.bookingWindowDays<settings.minimumNoticeDays&&<p className="self-setting-note" role="status">The window is shorter than your {settings.minimumNoticeDays}-day minimum notice, so no dates can currently be offered.</p>}
        </div>
      </article>
      <article className="panel">
        <h3>Portal and navigation</h3>
        <label className="self-setting-switch"><span>Enable client self-booking</span><input type="checkbox" checked={settings.enabled} onChange={event=>update({...settings,enabled:event.target.checked})}/></label>
        <p>Pausing prevents new demo bookings without cancelling existing appointments.</p>
    <div className="self-access-settings" id="self-access-management">
      <h3>Block client access</h3>
      <p className="self-setting-note">Safety concerns are separate: staff can select <strong>Flag only</strong> or <strong>Flag and restrict further self-booking</strong> when recording a Safety action in Pending, Confirmed, Welfare or Dashboard. Restricted clients receive a neutral instruction to contact staff; internal safety reasons are never shown.</p>
      <p>Clients may have only one Pending or Confirmed self-booking at a time. Once staff record Attended, No Show or Cancelled, they can self-book again unless an access restriction applies.</p>
      <div className="self-access-contact">
        <label>Landline / booking phone<input type="tel" placeholder="Enter the service phone number" value={access.phone} onChange={event=>setAccess({...access,phone:event.target.value})}/></label>
        <label>Booking email<input type="email" placeholder="Enter the service email" value={access.email} onChange={event=>setAccess({...access,email:event.target.value})}/></label>
        <button type="button" className="secondary-button" onClick={()=>persistAccess(access)}>Save contact details</button>
      </div>
      {(!access.phone||!access.email)&&<p className="self-setting-note">Enter both contact details so clients who cannot self-book can reach your team. No contact details are assumed.</p>}
      <h4>Restrict a client</h4>
      <p>Staff may restrict repeated misuse without removing access to financial counselling. Match full name and mobile, with DOB as an additional check when recorded. Review possible shared-phone or matching-name cases before blocking.</p>
      {selfBookedClients.length>0&&<label className="self-access-client-picker">Find an existing self-booked client
        <select value="" onChange={event=>{const selected=selfBookedClients.find(item=>item.id===event.target.value);if(selected)setNewBlock({name:selected.clientName,mobile:selected.clientMobile??"",dob:selected.clientDob??"",reason:""});}}>
          <option value="">Select a client to fill their details…</option>
          {selfBookedClients.map(item=><option value={item.id} key={item.id}>{item.clientName} · {item.clientMobile||"No mobile recorded"}</option>)}
        </select>
      </label>}
      <form className="self-access-block-form" onSubmit={addBlock}>
        <label>Client full name<input required value={newBlock.name} onChange={event=>setNewBlock({...newBlock,name:event.target.value})}/></label>
        <label>Mobile number<input required type="tel" value={newBlock.mobile} onChange={event=>setNewBlock({...newBlock,mobile:event.target.value})}/></label>
        <label>Date of birth (optional)<input type="date" value={newBlock.dob} onChange={event=>setNewBlock({...newBlock,dob:event.target.value})}/></label>
        <label>Internal reason (optional)<input value={newBlock.reason} onChange={event=>setNewBlock({...newBlock,reason:event.target.value})}/></label>
        <button type="submit" className="secondary-button">Block self-booking access</button>
      </form>
      <h4>Restricted clients ({access.restrictions.length})</h4>
      {access.restrictions.length?<div className="self-access-restricted-list">{access.restrictions.map(item=><div className="self-access-restricted-row" key={item.id}>
        <div><strong>{item.name}</strong><small>{item.mobile}{item.dob?` · DOB ${item.dob}`:""}{item.reason?` · ${item.reason}`:""}</small></div>
        <button type="button" className="secondary-button" onClick={()=>persistAccess({...access,restrictions:access.restrictions.filter(record=>record.id!==item.id)})}>Restore access</button>
      </div>)}</div>:<p className="self-setting-note">No clients currently restricted.</p>}
      <p className="self-setting-note">Prototype only: restrictions and client details are stored in this browser, not protected by a server-side identity check. IT must enforce and audit these rules before public deployment.</p>
    </div>

        <label className="self-setting-switch"><span>Show Self-Booking Portal in sidebar</span><input type="checkbox" checked={settings.showInSidebar} onChange={event=>update({...settings,showInSidebar:event.target.checked})}/></label>
        <p>Untick to hide the navigation tab. You can still open this Settings page to show it again.</p>
        <h3>Reminder preferences</h3>
        <label className="self-setting-switch"><span>Request automatic reminders</span><input type="checkbox" checked={settings.reminderEnabled} onChange={event=>update({...settings,reminderEnabled:event.target.checked})}/></label>
        <div className="self-setting-field"><label htmlFor="self-reminder">Reminder timing</label><select id="self-reminder" disabled={!settings.reminderEnabled} value={settings.reminderTiming} onChange={event=>update({...settings,reminderTiming:event.target.value})}><option>1 day before</option><option>2 days before</option><option>1 week before</option></select></div>
        <p className="self-setting-note">Reminders are intentions only in this demo. No SMS is automatically sent and no live Outlook availability is connected.</p>
        <div className="self-setting-divider"/>
        <h3>Sidebar organisation</h3>
        <p>Drag the navigation items directly in the sidebar to rearrange them. Your order is remembered in this browser.</p>
        <button type="button" className="secondary-button" onClick={()=>{resetSidebarOrder();setNotice("Sidebar order restored.");}}>Reset sidebar order</button>
        <div className="self-setting-links"><Link to="/self-booking">Open staff calendar →</Link></div>
      </article>
    </div>
    {accessMessage&&<p role="status" className="self-setting-note">{accessMessage}</p>}
    {notice&&<p role="status" className="self-setting-note">{notice}</p>}
  </section>;
}
