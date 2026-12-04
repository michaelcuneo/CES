const key="client-engagement-sidebar-order";
export const sidebarDefaults=["/login-access","/about","/self-booking","/","/sms-email","/bookings","/pending","/confirmed","/welfare","/settings","/reporting"];
export function readSidebarOrder():string[] {
  try {
    const raw=JSON.parse(window.localStorage.getItem(key)??"null");
    if(!Array.isArray(raw)) return [...sidebarDefaults];
    const retained = [...new Set(raw.filter((v): v is string => typeof v === "string" && sidebarDefaults.includes(v)))];
    // Existing users get the new About entry directly under Login Access once;
    // afterward it remains freely draggable and its saved position is respected.
    if (!retained.includes("/about")) {
      const loginIndex = retained.indexOf("/login-access");
      retained.splice(loginIndex >= 0 ? loginIndex + 1 : 0, 0, "/about");
    }
    return [...new Set([...retained, ...sidebarDefaults])];
  } catch { return [...sidebarDefaults]; }
}
export function saveSidebarOrder(order:string[]) {
  window.localStorage.setItem(key,JSON.stringify(order));
  window.dispatchEvent(new Event("sidebar-order-changed"));
}
export function resetSidebarOrder() {
  window.localStorage.removeItem(key);
  window.dispatchEvent(new Event("sidebar-order-changed"));
}

const hiddenKey="client-engagement-sidebar-hidden";
export const alwaysVisibleSidebarPaths=["/settings"];
export function readHiddenSidebarTabs():string[] {
  try {
    const raw:unknown=JSON.parse(window.localStorage.getItem(hiddenKey)??"[]");
    return Array.isArray(raw) ? raw.filter((path):path is string=>typeof path==="string"&&sidebarDefaults.includes(path)&&!alwaysVisibleSidebarPaths.includes(path)) : [];
  } catch { return []; }
}
export function saveHiddenSidebarTabs(hidden:string[]) {
  const safe=[...new Set(hidden.filter(path=>sidebarDefaults.includes(path)&&!alwaysVisibleSidebarPaths.includes(path)))];
  window.localStorage.setItem(hiddenKey,JSON.stringify(safe));
  window.dispatchEvent(new Event("sidebar-visibility-changed"));
}
export function setSidebarTabVisible(path:string,visible:boolean) {
  const next=new Set(readHiddenSidebarTabs());
  if (visible) next.delete(path);
  else if (!alwaysVisibleSidebarPaths.includes(path)) next.add(path);
  saveHiddenSidebarTabs([...next]);
}
export function subscribeSidebarVisibility(listener:()=>void) {
  window.addEventListener("sidebar-visibility-changed",listener);
  window.addEventListener("storage",listener);
  return ()=>{window.removeEventListener("sidebar-visibility-changed",listener);window.removeEventListener("storage",listener);};
}
