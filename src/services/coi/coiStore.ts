/** Prototype-only COI data. Production requires authenticated access, encryption and audit storage. */
export type CoiStatus="Active"|"Inactive";
export type CoiEntry={
 id:string;clientName:string;mobile:string;dob:string;address:string;reason:string;
 status:CoiStatus;createdAt:string;updatedAt:string;inactiveReason?:string;
 actionHistory:{date:string;action:string;reason:string;actor:string}[];
};
export type CoiIdentity={name:string;mobile?:string;dob?:string;address?:string};
const key="ces-coi-register-v1";
const eventName="ces-coi-changed";
const clean=(s?:string)=>String(s??"").trim().toLowerCase().replace(/[^a-z0-9]/g,"");
const phone=(s?:string)=>String(s??"").replace(/\D/g,"").replace(/^61(?=4\d{8}$)/,"0");
const words=(s?:string)=>String(s??"").toLowerCase().replace(/[^a-z\s]/g," ").split(/\s+/).filter(Boolean).sort().join(" ");
export function readCoi():CoiEntry[]{
 try{const value=JSON.parse(localStorage.getItem(key)??"[]");return Array.isArray(value)?value:[];}catch{return [];}
}
export function saveCoi(entries:CoiEntry[]){localStorage.setItem(key,JSON.stringify(entries));window.dispatchEvent(new Event(eventName));}
export function subscribeCoi(callback:()=>void){window.addEventListener(eventName,callback);const cross=(event:StorageEvent)=>{if(event.key===key)callback();};window.addEventListener("storage",cross);return()=>{window.removeEventListener(eventName,callback);window.removeEventListener("storage",cross);};}
export function findCoi(identity:CoiIdentity,includeInactive=false):CoiEntry[]{
 const name=words(identity.name),mobile=phone(identity.mobile),dob=clean(identity.dob),address=clean(identity.address);
 return readCoi().filter(entry=>{
  if(!includeInactive&&entry.status!=="Active")return false;
  const sameName=!!name&&words(entry.clientName)===name;
  const sameMobile=!!mobile&&!!phone(entry.mobile)&&phone(entry.mobile)===mobile;
  const sameDob=!!dob&&!!clean(entry.dob)&&clean(entry.dob)===dob;
  const sameAddress=!!address&&!!clean(entry.address)&&clean(entry.address)===address;
  // A mobile number or name with DOB/address is strong; name alone is a review flag.
  return sameMobile||(sameName&&(sameDob||sameAddress||!entry.dob&&!entry.address));
 });
}
export function makeCoi(entry:Omit<CoiEntry,"id"|"status"|"createdAt"|"updatedAt"|"actionHistory">):CoiEntry{
 const date=new Date().toISOString();return {...entry,id:"COI-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),status:"Active",createdAt:date,updatedAt:date,actionHistory:[{date,action:"Registered active COI",reason:entry.reason,actor:"Demo user"}]};
}
export function recordCoiDecision(id:string,action:"Override for booking"|"Override & inactivate"|"Set inactive"|"Reactivate"|"Remove",reason:string){
 const date=new Date().toISOString();
 const entries=readCoi().map(entry=>entry.id===id?{
  ...entry,status:(action==="Set inactive"||action==="Remove"||action==="Override & inactivate"?"Inactive":action==="Reactivate"?"Active":entry.status) as CoiStatus,
  updatedAt:date,inactiveReason:action==="Set inactive"||action==="Remove"||action==="Override & inactivate"?reason:action==="Reactivate"?undefined:entry.inactiveReason,
  actionHistory:[...entry.actionHistory,{date,action,reason,actor:"Demo user"}]
 }:entry);
 saveCoi(entries);
}
