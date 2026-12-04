export const appointmentActionIds = ["Confirm","Attended","Feedback","No Show","Rebook","Welfare","Cancel","Safety"] as const;
export type AppointmentAction = typeof appointmentActionIds[number];
export type AppointmentActionSettings = { order: AppointmentAction[]; hidden: AppointmentAction[]; favourites: AppointmentAction[] };
const key = "ces-dashboard-appointment-actions-v1";
const defaults: AppointmentActionSettings = { order:[...appointmentActionIds], hidden:[], favourites:["Confirm","Attended","Rebook","Welfare"] };
export function readAppointmentActionSettings(): AppointmentActionSettings {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) || "{}") as Partial<AppointmentActionSettings>;
    const valid = (x:unknown): AppointmentAction[] => Array.isArray(x) ? x.filter((v):v is AppointmentAction => appointmentActionIds.some(id=>id===v)) : [];
    return { order:[...new Set([...valid(saved.order),...appointmentActionIds])], hidden:valid(saved.hidden), favourites: saved.favourites ? valid(saved.favourites):defaults.favourites };
  } catch { return {...defaults,order:[...defaults.order],hidden:[],favourites:[...defaults.favourites]}; }
}
export function saveAppointmentActionSettings(settings:AppointmentActionSettings) {
  window.localStorage.setItem(key,JSON.stringify(settings));
  window.dispatchEvent(new Event("ces-dashboard-actions-changed"));
}
export function availableAppointmentActions(status:string):AppointmentAction[] {
  if(status==="Cancelled") return ["Rebook"];
  if(status==="Pending") return ["Confirm","Attended","No Show","Rebook","Welfare","Cancel","Safety"];
  if(status==="Confirmed") return ["Attended","Feedback","No Show","Rebook","Welfare","Cancel","Safety"];
  if(status==="Attended") return ["Feedback","Rebook","Welfare","Safety"];
  return ["Rebook","Welfare","Safety"];
}
